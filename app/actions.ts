'use server';

import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { v4 as uuid } from 'uuid';
import { db } from '@/lib/db';
import { applications, attachments, messages, notifications, projects, reviews, timeEntries, user, type Project } from '@/lib/schema';
import { isAdminEmail, paymentsEnabled } from '@/lib/config';
import { ESCROW_TYPES, getEngagementPayments, releaseEscrow, stopSubscriptionBilling } from '@/lib/payments';
import { getCurrentUser } from '@/lib/session';
import { canUseThread, todayISO } from '@/lib/data';
import { displayName, money, rateLabel } from '@/lib/format';
import { notify, notifyAdmins } from '@/lib/notify';
import {
  APPEARANCE_MODES,
  ENGAGEMENT,
  HEARING_TYPES,
  PRACTICE_AREAS,
  TASK_TYPES,
  TIME_ZONES,
  US_STATES,
  isEngagementType,
} from '@/lib/constants';

export type ActionState = { error?: string; ok?: boolean; message?: string } | null;

// ─── helpers ─────────────────────────────────────────────────────────────────
async function me() {
  const u = await getCurrentUser();
  if (!u) redirect('/sign-in');
  return u;
}

function str(fd: FormData, key: string, max = 5000) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function num(fd: FormData, key: string): number | null {
  const raw = str(fd, key, 32).replace(/[$,\s]/g, '');
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}

const STATE_CODES = new Set<string>(US_STATES.map(([c]) => c));
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isTime = (s: string) => /^\d{2}:\d{2}$/.test(s);

class Invalid extends Error {}
function check(cond: unknown, message: string): asserts cond {
  if (!cond) throw new Invalid(message);
}

const engagementHref = (id: string) => `/opportunities/${id}`;
const threadHref = (projectId: string, attorneyId: string) => `/messages/${projectId}/${attorneyId}`;
const threadKey = (projectId: string, attorneyId: string) => `thread:${projectId}:${attorneyId}`;

/** Applicants whose pending proposals were just closed out. */
async function notifyClosedProposals(p: Project, applicantIds: string[], reason: 'filled' | 'cancelled') {
  await notify(
    applicantIds.map((userId) => ({
      userId,
      type: reason === 'filled' ? ('proposal_closed' as const) : ('posting_cancelled' as const),
      title: reason === 'filled' ? `“${p.title}” was filled` : `“${p.title}” was cancelled`,
      body:
        reason === 'filled'
          ? 'The poster hired another attorney. Thanks for sending a proposal.'
          : 'The poster cancelled this posting.',
      href: '/work?tab=proposals',
      projectId: p.id,
    })),
  );
}

async function loadProject(id: string): Promise<Project | null> {
  if (!id) return null;
  const [p] = await db.select().from(projects).where(eq(projects.id, id));
  return p ?? null;
}

// ─── posting ─────────────────────────────────────────────────────────────────
export async function createOpportunity(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  let id: string;
  try {
    const type = str(fd, 'engagementType');
    check(isEngagementType(type), 'Choose what kind of help you need.');

    const title = str(fd, 'title', 160);
    const description = str(fd, 'description', 10000);
    const practiceArea = str(fd, 'practiceArea');
    const projectType = str(fd, 'projectType', 80);
    const state = str(fd, 'state', 2).toUpperCase();
    const county = str(fd, 'county', 120);
    check(title.length >= 5, 'Give it a title of at least 5 characters.');
    check(description.length >= 20, 'Add a description of at least 20 characters so attorneys know what is involved.');
    check((PRACTICE_AREAS as readonly string[]).includes(practiceArea), 'Choose a practice area.');
    const kinds = (type === 'hearing' ? HEARING_TYPES : TASK_TYPES) as readonly string[];
    check(kinds.includes(projectType), type === 'hearing' ? 'Choose the type of hearing.' : 'Choose the type of work.');
    check(!state || STATE_CODES.has(state), 'Choose a valid state.');

    const budget = num(fd, 'budget');
    check(budget === null || (budget > 0 && budget < 1_000_000), 'Enter a valid amount.');

    const values: typeof projects.$inferInsert = {
      id: uuid(),
      clientId: u.id,
      engagementType: type,
      title,
      description,
      practiceArea,
      projectType,
      state: state || null,
      county: county || null,
      budget: budget === null ? null : String(budget),
      budgetType: ENGAGEMENT[type].rateType,
      confidentialDetails: str(fd, 'confidentialDetails', 10000) || null,
      notes: str(fd, 'notes', 5000) || null,
      verifiedOnly: fd.get('verifiedOnly') === 'on',
      status: 'open',
    };

    if (type === 'hearing') {
      const hearingDate = str(fd, 'hearingDate', 10);
      const hearingTime = str(fd, 'hearingTime', 5);
      const timeZone = str(fd, 'timeZone', 4);
      const mode = str(fd, 'appearanceMode', 12);
      check(state, 'Choose the state where the hearing is.');
      check(isDay(hearingDate), 'Enter the hearing date.');
      check(hearingDate >= todayISO(), 'The hearing date is in the past.');
      check(isTime(hearingTime), 'Enter the hearing time.');
      check((TIME_ZONES as readonly string[]).includes(timeZone), 'Choose a time zone.');
      check(mode in APPEARANCE_MODES, 'Choose how the appearance happens.');
      check(budget !== null, 'Set the fee you will pay for this appearance.');
      Object.assign(values, {
        hearingDate,
        hearingTime,
        timeZone,
        appearanceMode: mode,
        courtName: str(fd, 'courtName', 200) || null,
        instantBook: fd.get('instantBook') === 'on' || fd.get('instantBook') === 'true',
        deadline: hearingDate,
      });
    } else if (type === 'project') {
      const deadline = str(fd, 'deadline', 10);
      check(!deadline || isDay(deadline), 'Enter a valid due date.');
      values.deadline = deadline || null;
    } else if (type === 'hourly') {
      const est = num(fd, 'estimatedHours');
      check(est === null || (Number.isInteger(est) && est > 0 && est <= 2000), 'Estimated hours must be a whole number.');
      const deadline = str(fd, 'deadline', 10);
      check(!deadline || isDay(deadline), 'Enter a valid target date.');
      values.estimatedHours = est;
      values.deadline = deadline || null;
    } else {
      const hours = num(fd, 'hoursPerMonth');
      const term = num(fd, 'termMonths');
      const startDate = str(fd, 'startDate', 10);
      check(budget !== null, 'Set the monthly fee.');
      check(hours !== null && Number.isInteger(hours) && hours > 0 && hours <= 400, 'Set how many hours per month are included.');
      check(term === null || (Number.isInteger(term) && term > 0 && term <= 60), 'Term must be a whole number of months.');
      check(!startDate || isDay(startDate), 'Enter a valid start date.');
      Object.assign(values, { hoursPerMonth: hours, termMonths: term, startDate: startDate || null });
    }

    await db.insert(projects).values(values);
    id = values.id;
  } catch (e) {
    if (e instanceof Invalid) return { error: e.message };
    console.error('createOpportunity failed', e);
    return { error: 'Something went wrong saving your posting. Please try again.' };
  }
  redirect(`/opportunities/${id}?posted=1`);
}

export async function cancelOpportunity(fd: FormData) {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id || p.status !== 'open') return;
  const cancelled = await db
    .update(projects)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(and(eq(projects.id, p.id), eq(projects.status, 'open')))
    .returning({ id: projects.id });
  if (!cancelled.length) return;
  const closed = await db
    .update(applications)
    .set({ status: 'rejected', updatedAt: new Date() })
    .where(and(eq(applications.projectId, p.id), eq(applications.status, 'pending')))
    .returning({ userId: applications.freelancerId });
  await notifyClosedProposals(p, closed.map((c) => c.userId), 'cancelled');
  refresh();
}

// ─── proposals ───────────────────────────────────────────────────────────────
export async function submitProposal(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  try {
    const p = await loadProject(str(fd, 'projectId'));
    check(p, 'This opportunity no longer exists.');
    check(p.clientId !== u.id, 'You cannot apply to your own posting.');
    check(p.status === 'open', 'This opportunity is no longer accepting proposals.');

    const claim = fd.get('claim') === '1';
    const coverLetter = str(fd, 'coverLetter', 5000);
    const rate = claim ? Number(p.budget) : num(fd, 'proposedRate');
    const est = num(fd, 'estimatedHours');
    check(rate !== null && !Number.isNaN(rate) && rate > 0 && rate < 1_000_000, 'Enter your rate.');
    check(est === null || (Number.isInteger(est) && est > 0 && est <= 2000), 'Estimated hours must be a whole number.');
    check(claim || coverLetter.length >= 20, 'Add a short note (20+ characters) about why you are a good fit.');
    if (claim) check(p.engagementType === 'hearing' && p.instantBook && p.budget, 'This appearance cannot be claimed instantly.');
    check(!p.verifiedOnly || u.verified === 1, 'This posting is open to bar-verified attorneys only. Verify your bar admission from your profile first.');
    check(!paymentsEnabled() || u.payoutsEnabled, 'Set up payouts under Payments first, so you can be paid when you’re hired.');

    const existing = await db
      .select()
      .from(applications)
      .where(and(eq(applications.projectId, p.id), eq(applications.freelancerId, u.id)));
    const prior = existing[0];
    check(!prior || prior.status === 'withdrawn', 'You already sent a proposal for this.');

    const rateType = ENGAGEMENT[isEngagementType(p.engagementType) ? p.engagementType : 'project'].rateType;

    if (claim) {
      // Atomic: only one attorney can flip an open posting to hired.
      const won = await db
        .update(projects)
        .set({ status: 'in_progress', hiredId: u.id, hiredAt: new Date(), agreedRate: p.budget, updatedAt: new Date() })
        .where(and(eq(projects.id, p.id), eq(projects.status, 'open')))
        .returning({ id: projects.id });
      check(won.length === 1, 'Another attorney just claimed this appearance.');
    }

    const status = claim ? 'accepted' : 'pending';
    const fields = {
      coverLetter: coverLetter || null,
      proposedRate: String(rate),
      rateType,
      estimatedHours: est,
      status,
      updatedAt: new Date(),
    };
    if (prior) {
      await db.update(applications).set(fields).where(eq(applications.id, prior.id));
    } else {
      await db.insert(applications).values({ id: uuid(), projectId: p.id, freelancerId: u.id, ...fields });
    }
    await db
      .update(projects)
      .set({ applicantCount: sql`coalesce(${projects.applicantCount}, 0) + 1` })
      .where(eq(projects.id, p.id));
    const who = displayName(u);
    if (claim) {
      const closed = await db
        .update(applications)
        .set({ status: 'rejected', updatedAt: new Date() })
        .where(and(eq(applications.projectId, p.id), eq(applications.status, 'pending')))
        .returning({ userId: applications.freelancerId });
      await notifyClosedProposals(p, closed.map((c) => c.userId), 'filled');
      await notify({
        userId: p.clientId,
        type: 'claimed',
        title: `${who} claimed your appearance`,
        body: `${who} will cover “${p.title}” for ${money(p.budget)}. The confidential case details are now visible to them.${
          paymentsEnabled() ? '\n\nFund the appearance fee from the engagement page so it’s ready to release after the hearing.' : ''
        }`,
        href: engagementHref(p.id),
        projectId: p.id,
      });
    } else {
      await notify({
        userId: p.clientId,
        type: 'proposal_received',
        title: `New proposal from ${who}`,
        body: `${rateLabel(rate, rateType)} for “${p.title}”.\n\n${coverLetter.slice(0, 400)}`,
        href: engagementHref(p.id),
        projectId: p.id,
      });
    }
  } catch (e) {
    if (e instanceof Invalid) return { error: e.message };
    console.error('submitProposal failed', e);
    return { error: 'Something went wrong sending your proposal. Please try again.' };
  }
  refresh();
  return { ok: true };
}

export async function withdrawProposal(fd: FormData) {
  const u = await me();
  const id = str(fd, 'applicationId');
  const [a] = await db.select().from(applications).where(eq(applications.id, id));
  if (!a || a.freelancerId !== u.id || a.status !== 'pending') return;
  await db.update(applications).set({ status: 'withdrawn', updatedAt: new Date() }).where(eq(applications.id, a.id));
  await db
    .update(projects)
    .set({ applicantCount: sql`greatest(coalesce(${projects.applicantCount}, 0) - 1, 0)` })
    .where(eq(projects.id, a.projectId));
  refresh();
}

async function ownedProposal(applicationId: string, ownerId: string) {
  const [row] = await db
    .select({ a: applications, p: projects })
    .from(applications)
    .innerJoin(projects, eq(projects.id, applications.projectId))
    .where(eq(applications.id, applicationId));
  if (!row || row.p.clientId !== ownerId) return null;
  return row;
}

export async function hireAttorney(fd: FormData) {
  const u = await me();
  const row = await ownedProposal(str(fd, 'applicationId'), u.id);
  if (!row || row.a.status !== 'pending' || row.p.status !== 'open') return;
  const won = await db
    .update(projects)
    .set({
      status: 'in_progress',
      hiredId: row.a.freelancerId,
      hiredAt: new Date(),
      agreedRate: row.a.proposedRate ?? row.p.budget,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, row.p.id), eq(projects.status, 'open')))
    .returning({ id: projects.id });
  if (!won.length) return;
  await db.update(applications).set({ status: 'accepted', updatedAt: new Date() }).where(eq(applications.id, row.a.id));
  const closed = await db
    .update(applications)
    .set({ status: 'rejected', updatedAt: new Date() })
    .where(and(eq(applications.projectId, row.p.id), eq(applications.status, 'pending')))
    .returning({ userId: applications.freelancerId });
  await notifyClosedProposals(row.p, closed.map((c) => c.userId), 'filled');
  await notify({
    userId: row.a.freelancerId,
    type: 'hired',
    title: `You’re hired: ${row.p.title}`,
    body: `${displayName(u)} hired you at ${rateLabel(row.a.proposedRate ?? row.p.budget, row.a.rateType)}. The confidential case details are now on the engagement page.`,
    href: engagementHref(row.p.id),
    projectId: row.p.id,
  });
  await db.insert(messages).values({
    id: uuid(),
    projectId: row.p.id,
    attorneyId: row.a.freelancerId,
    senderId: u.id,
    body: `You’re hired for “${row.p.title}.” The confidential case details are now visible on the engagement page.`,
  });
  refresh();
}

export async function declineProposal(fd: FormData) {
  const u = await me();
  const row = await ownedProposal(str(fd, 'applicationId'), u.id);
  if (!row || row.a.status !== 'pending') return;
  await db.update(applications).set({ status: 'rejected', updatedAt: new Date() }).where(eq(applications.id, row.a.id));
  await notify({
    userId: row.a.freelancerId,
    type: 'proposal_closed',
    title: `Your proposal for “${row.p.title}” was declined`,
    body: 'The poster went another way. Keep an eye on Find work for similar opportunities.',
    href: '/work?tab=proposals',
    projectId: row.p.id,
  });
  refresh();
}

// ─── messaging ───────────────────────────────────────────────────────────────
export async function sendMessage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const body = str(fd, 'body', 5000);
  const fileIds = [...new Set(fd.getAll('attachmentIds').map(String))].slice(0, 20);
  if (!body && !fileIds.length) return { error: 'Write a message first.' };
  const p = await loadProject(str(fd, 'projectId'));
  const attorneyId = str(fd, 'attorneyId');
  if (!p || !(await canUseThread(p, attorneyId, u.id))) return { error: 'You cannot message in this thread.' };
  const messageId = uuid();
  await db.insert(messages).values({ id: messageId, projectId: p.id, attorneyId, senderId: u.id, body });
  const linked = fileIds.length
    ? await db
        .update(attachments)
        .set({ messageId })
        .where(
          and(
            inArray(attachments.id, fileIds),
            eq(attachments.uploaderId, u.id),
            eq(attachments.projectId, p.id),
            eq(attachments.attorneyId, attorneyId),
            eq(attachments.kind, 'message'),
            eq(attachments.status, 'ready'),
            isNull(attachments.messageId),
          ),
        )
        .returning({ name: attachments.name })
    : [];
  const names = linked.map((f) => f.name).join(', ');
  const content = body ? `${body.slice(0, 600)}${names ? `\n\nAttached: ${names}` : ''}` : `Sent ${names}.`;
  await notify({
    userId: u.id === p.clientId ? attorneyId : p.clientId,
    type: 'message',
    title: `New message from ${displayName(u)}`,
    body: `About “${p.title}”:\n\n${content}`,
    href: threadHref(p.id, attorneyId),
    projectId: p.id,
    groupKey: threadKey(p.id, attorneyId),
  });
  refresh();
  return { ok: true };
}

// ─── delivery & completion ───────────────────────────────────────────────────
export async function submitDelivery(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.hiredId !== u.id || !['in_progress', 'matched'].includes(p.status ?? '')) {
    return { error: 'This engagement is not open for delivery.' };
  }
  const report = str(fd, 'report', 10000);
  const nextDate = str(fd, 'nextDate', 10);
  if (report.length < 10) {
    return { error: p.engagementType === 'hearing' ? 'Describe what happened at the hearing.' : 'Describe what you are delivering.' };
  }
  if (nextDate && !isDay(nextDate)) return { error: 'Enter a valid next date.' };
  await db
    .update(projects)
    .set({ status: 'delivered', report, nextDate: nextDate || null, deliveredAt: new Date(), updatedAt: new Date() })
    .where(eq(projects.id, p.id));
  await db.insert(messages).values({
    id: uuid(),
    projectId: p.id,
    attorneyId: u.id,
    senderId: u.id,
    body: `${p.engagementType === 'hearing' ? 'Appearance report submitted' : 'Work delivered'}:\n\n${report}`,
  });
  await notify({
    userId: p.clientId,
    type: 'delivered',
    title: p.engagementType === 'hearing' ? `Appearance report: ${p.title}` : `${displayName(u)} delivered “${p.title}”`,
    body: `${report.slice(0, 800)}${nextDate ? `\n\nNext date: ${nextDate}` : ''}\n\nReview it and approve, or ask for a revision.`,
    href: engagementHref(p.id),
    projectId: p.id,
  });
  refresh();
  return { ok: true };
}

export async function requestRevision(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id || p.status !== 'delivered' || !p.hiredId) return { error: 'Nothing to revise.' };
  const note = str(fd, 'note', 5000);
  if (note.length < 5) return { error: 'Tell the attorney what needs to change.' };
  await db.update(projects).set({ status: 'in_progress', updatedAt: new Date() }).where(eq(projects.id, p.id));
  await db.insert(messages).values({
    id: uuid(),
    projectId: p.id,
    attorneyId: p.hiredId,
    senderId: u.id,
    body: `Revision requested:\n\n${note}`,
  });
  await notify({
    userId: p.hiredId,
    type: 'revision_requested',
    title: `Revision requested on “${p.title}”`,
    body: note.slice(0, 800),
    href: engagementHref(p.id),
    projectId: p.id,
  });
  refresh();
  return { ok: true };
}

export async function completeEngagement(fd: FormData) {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id || !['in_progress', 'matched', 'delivered'].includes(p.status ?? '')) return;
  if (paymentsEnabled()) {
    // The UI explains these; the server just refuses.
    const pay = await getEngagementPayments(p);
    if (ESCROW_TYPES.includes(p.engagementType) && !['held', 'releasing', 'released'].includes(pay.escrow?.status ?? '')) return;
    if (p.engagementType === 'hourly' && pay.unpaidApprovedHours > 0) return;
  }
  const done = await db
    .update(projects)
    .set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(projects.id, p.id), eq(projects.status, p.status!)))
    .returning({ id: projects.id });
  if (!done.length) return;
  if (paymentsEnabled()) {
    try {
      if (ESCROW_TYPES.includes(p.engagementType)) await releaseEscrow(p.id);
      if (p.engagementType === 'subscription') await stopSubscriptionBilling(p);
    } catch (e) {
      // The escrow stays held and is shown on the page; it can be released again.
      console.error('payment step after completion failed', p.id, e);
    }
  }
  if (p.hiredId) {
    await notify({
      userId: p.hiredId,
      type: 'completed',
      title: p.engagementType === 'subscription' ? `“${p.title}” has ended` : `“${p.title}” is complete`,
      body: `${displayName(u)} marked the engagement complete. Leave a review while it’s fresh.`,
      href: engagementHref(p.id),
      projectId: p.id,
    });
  }
  refresh();
}

// ─── time tracking (hourly & subscription) ───────────────────────────────────
export async function logTime(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.hiredId !== u.id || !['hourly', 'subscription'].includes(p.engagementType)) {
    return { error: 'You cannot log time on this engagement.' };
  }
  if (!['in_progress', 'matched'].includes(p.status ?? '')) return { error: 'This engagement is closed.' };
  const workDate = str(fd, 'workDate', 10);
  const hours = num(fd, 'hours');
  const description = str(fd, 'description', 2000);
  if (!isDay(workDate)) return { error: 'Enter the date you did the work.' };
  if (hours === null || Number.isNaN(hours) || hours <= 0 || hours > 24) return { error: 'Hours must be between 0.1 and 24.' };
  if (description.length < 3) return { error: 'Describe the work.' };
  await db.insert(timeEntries).values({
    id: uuid(),
    projectId: p.id,
    attorneyId: u.id,
    workDate,
    hours: String(Math.round(hours * 100) / 100),
    description,
    status: 'submitted',
  });
  await notify({
    userId: p.clientId,
    type: 'time_logged',
    title: `${displayName(u)} logged ${Math.round(hours * 100) / 100} h on “${p.title}”`,
    body: description.slice(0, 300),
    href: engagementHref(p.id),
    projectId: p.id,
    groupKey: `time:${p.id}`,
  });
  refresh();
  return { ok: true };
}

export async function approveTime(fd: FormData) {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id) return;
  const entryId = str(fd, 'entryId');
  const approved = await db
    .update(timeEntries)
    .set({ status: 'approved' })
    .where(
      and(
        eq(timeEntries.projectId, p.id),
        eq(timeEntries.status, 'submitted'),
        ...(entryId ? [eq(timeEntries.id, entryId)] : []),
      ),
    )
    .returning({ hours: timeEntries.hours, attorneyId: timeEntries.attorneyId });
  if (approved.length && p.hiredId) {
    const hours = approved.reduce((t, e) => t + Number(e.hours), 0);
    await notify({
      userId: p.hiredId,
      type: 'time_approved',
      title: `${Math.round(hours * 100) / 100} h approved on “${p.title}”`,
      href: engagementHref(p.id),
      projectId: p.id,
    });
  }
  refresh();
}

export async function deleteTimeEntry(fd: FormData) {
  const u = await me();
  const id = str(fd, 'entryId');
  await db
    .delete(timeEntries)
    .where(and(eq(timeEntries.id, id), eq(timeEntries.attorneyId, u.id), eq(timeEntries.status, 'submitted')));
  refresh();
}

// ─── reviews ─────────────────────────────────────────────────────────────────
export async function leaveReview(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.status !== 'completed' || !p.hiredId) return { error: 'You can review once the work is completed.' };
  const reviewee = u.id === p.clientId ? p.hiredId : u.id === p.hiredId ? p.clientId : null;
  if (!reviewee) return { error: 'You were not part of this engagement.' };
  const rating = num(fd, 'rating');
  if (!rating || !Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'Choose a rating from 1 to 5 stars.' };
  const [already] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(and(eq(reviews.projectId, p.id), eq(reviews.reviewerId, u.id)));
  if (already) return { error: 'You already reviewed this engagement.' };
  await db.insert(reviews).values({
    id: uuid(),
    projectId: p.id,
    reviewerId: u.id,
    revieweeId: reviewee,
    rating,
    comment: str(fd, 'comment', 3000) || null,
  });
  await notify({
    userId: reviewee,
    type: 'review_received',
    title: `${displayName(u)} left you a ${rating}-star review`,
    body: `For “${p.title}”.${str(fd, 'comment', 3000) ? `\n\n“${str(fd, 'comment', 600)}”` : ''}`,
    href: `/lawyers/${reviewee}`,
    projectId: p.id,
  });
  refresh();
  return { ok: true };
}

// ─── profile ─────────────────────────────────────────────────────────────────
export async function updateProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const firstName = str(fd, 'firstName', 80);
  const lastName = str(fd, 'lastName', 80);
  if (!firstName || !lastName) return { error: 'First and last name are required.' };
  const barState = str(fd, 'barState', 2).toUpperCase();
  if (barState && !STATE_CODES.has(barState)) return { error: 'Choose a valid bar state.' };
  const listOf = (key: string, allowed: Set<string>) =>
    JSON.stringify([...new Set(fd.getAll(key).map(String).filter((v) => allowed.has(v)))]);
  const years = num(fd, 'yearsExperience');
  if (years !== null && (Number.isNaN(years) || years < 0 || years > 70)) return { error: 'Years of experience looks off.' };
  const rate = num(fd, 'hourlyRate');
  if (rate !== null && (Number.isNaN(rate) || rate <= 0 || rate > 5000)) return { error: 'Enter a valid hourly rate.' };
  const role = str(fd, 'role') === 'freelance' ? 'freelance' : 'hiring';
  const barNumber = str(fd, 'barNumber', 40);
  // Verification vouches for one bar state and number; changing either starts over.
  const barChanged = (barState || null) !== (u.barState || null) || (barNumber || null) !== (u.barNumber || null);
  const resetVerification =
    barChanged && u.verificationStatus !== 'none'
      ? { verified: 0, verificationStatus: 'none', verificationNote: null, verifiedAt: null, verificationRequestedAt: null }
      : {};

  await db
    .update(user)
    .set({
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
      role,
      headline: str(fd, 'headline', 140) || null,
      firmName: str(fd, 'firmName', 160) || null,
      city: str(fd, 'city', 120) || null,
      phone: str(fd, 'phone', 40) || null,
      barState: barState || null,
      barNumber: barNumber || null,
      barAdmissions: listOf('barAdmissions', STATE_CODES),
      practiceAreas: listOf('practiceAreas', new Set(PRACTICE_AREAS)),
      yearsExperience: years === null ? null : Math.round(years),
      lawSchool: str(fd, 'lawSchool', 160) || null,
      hourlyRate: rate === null ? null : String(rate),
      bio: str(fd, 'bio', 5000) || null,
      coversHearings: fd.get('coversHearings') === 'on',
      hearingStates: listOf('hearingStates', STATE_CODES),
      onboardingComplete: 1,
      emailNotifications: fd.get('emailNotifications') === 'on',
      ...resetVerification,
      updatedAt: new Date(),
    })
    .where(eq(user.id, u.id));
  refresh();
  return {
    ok: true,
    message:
      'verificationStatus' in resetVerification
        ? 'Profile saved. Your bar details changed, so submit them for verification again.'
        : 'Profile saved.',
  };
}

// ─── bar verification ────────────────────────────────────────────────────────
export async function requestVerification(): Promise<ActionState> {
  const u = await me();
  if (u.verificationStatus === 'verified' || u.verificationStatus === 'pending') return { ok: true };
  if (!u.barState || !u.barNumber) return { error: 'Add your bar state and bar number to your profile, then save it.' };
  if (!u.firstName || !u.lastName) return { error: 'Add your full name as it appears on your bar record.' };
  await db
    .update(user)
    .set({ verificationStatus: 'pending', verificationNote: null, verificationRequestedAt: new Date(), updatedAt: new Date() })
    .where(eq(user.id, u.id));
  await notifyAdmins({
    type: 'verification_requested',
    title: `Verify ${displayName(u)} (${u.barState} #${u.barNumber})`,
    body: `${displayName(u)} asked for bar verification.`,
    href: '/admin',
  });
  refresh();
  return { ok: true, message: 'Submitted. We’ll check your bar record and let you know.' };
}

export async function reviewVerification(fd: FormData) {
  const admin = await me();
  if (!isAdminEmail(admin.email)) return;
  const id = str(fd, 'userId');
  const approve = str(fd, 'decision') === 'approve';
  const note = str(fd, 'note', 500);
  const [target] = await db.select().from(user).where(eq(user.id, id));
  if (!target || target.verificationStatus !== 'pending') return;
  await db
    .update(user)
    .set(
      approve
        ? { verified: 1, verificationStatus: 'verified', verifiedAt: new Date(), verificationNote: null, updatedAt: new Date() }
        : { verified: 0, verificationStatus: 'rejected', verificationNote: note || null, updatedAt: new Date() },
    )
    .where(and(eq(user.id, id), eq(user.verificationStatus, 'pending')));
  await notify({
    userId: id,
    type: approve ? 'verification_approved' : 'verification_rejected',
    title: approve ? 'Your bar admission is verified' : 'We could not verify your bar admission',
    body: approve
      ? 'Your profile and proposals now show the Bar verified badge, and you can apply to verified-only postings.'
      : `${note || 'The details did not match a bar record.'}\n\nUpdate your bar state or number in your profile and submit again.`,
    href: '/profile#verification',
  });
  refresh();
}

// ─── notifications ───────────────────────────────────────────────────────────
export async function openNotification(fd: FormData) {
  const u = await me();
  const [n] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, str(fd, 'id')), eq(notifications.userId, u.id)))
    .returning({ href: notifications.href });
  // Only follow in-app paths.
  redirect(n && n.href.startsWith('/') && !n.href.startsWith('//') ? n.href : '/notifications');
}

export async function markAllNotificationsRead() {
  const u = await me();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, u.id), isNull(notifications.readAt)));
  refresh();
}

/** Retries an escrow release that failed or was waiting on the attorney's payouts. */
export async function retryRelease(fd: FormData) {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id || p.status !== 'completed' || !paymentsEnabled()) return;
  await releaseEscrow(p.id).catch((e) => console.error('retry release failed', p.id, e));
  refresh();
}
