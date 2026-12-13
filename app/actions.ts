'use server';

import { and, eq, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { v4 as uuid } from 'uuid';
import { db } from '@/lib/db';
import { applications, messages, projects, reviews, timeEntries, user, type Project } from '@/lib/schema';
import { getCurrentUser } from '@/lib/session';
import { canUseThread, todayISO } from '@/lib/data';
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
  await db
    .update(projects)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(and(eq(projects.id, p.id), eq(projects.status, 'open')));
  await db
    .update(applications)
    .set({ status: 'rejected', updatedAt: new Date() })
    .where(and(eq(applications.projectId, p.id), eq(applications.status, 'pending')));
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
    if (claim) {
      await db
        .update(applications)
        .set({ status: 'rejected', updatedAt: new Date() })
        .where(and(eq(applications.projectId, p.id), eq(applications.status, 'pending')));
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
  await db
    .update(applications)
    .set({ status: 'rejected', updatedAt: new Date() })
    .where(and(eq(applications.projectId, row.p.id), eq(applications.status, 'pending')));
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
  refresh();
}

// ─── messaging ───────────────────────────────────────────────────────────────
export async function sendMessage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await me();
  const body = str(fd, 'body', 5000);
  if (!body) return { error: 'Write a message first.' };
  const p = await loadProject(str(fd, 'projectId'));
  const attorneyId = str(fd, 'attorneyId');
  if (!p || !(await canUseThread(p, attorneyId, u.id))) return { error: 'You cannot message in this thread.' };
  await db.insert(messages).values({ id: uuid(), projectId: p.id, attorneyId, senderId: u.id, body });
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
  refresh();
  return { ok: true };
}

export async function completeEngagement(fd: FormData) {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id || !['in_progress', 'matched', 'delivered'].includes(p.status ?? '')) return;
  await db
    .update(projects)
    .set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() })
    .where(eq(projects.id, p.id));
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
  refresh();
  return { ok: true };
}

export async function approveTime(fd: FormData) {
  const u = await me();
  const p = await loadProject(str(fd, 'projectId'));
  if (!p || p.clientId !== u.id) return;
  const entryId = str(fd, 'entryId');
  await db
    .update(timeEntries)
    .set({ status: 'approved' })
    .where(
      and(
        eq(timeEntries.projectId, p.id),
        eq(timeEntries.status, 'submitted'),
        ...(entryId ? [eq(timeEntries.id, entryId)] : []),
      ),
    );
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
      barNumber: str(fd, 'barNumber', 40) || null,
      barAdmissions: listOf('barAdmissions', STATE_CODES),
      practiceAreas: listOf('practiceAreas', new Set(PRACTICE_AREAS)),
      yearsExperience: years === null ? null : Math.round(years),
      lawSchool: str(fd, 'lawSchool', 160) || null,
      hourlyRate: rate === null ? null : String(rate),
      bio: str(fd, 'bio', 5000) || null,
      coversHearings: fd.get('coversHearings') === 'on',
      hearingStates: listOf('hearingStates', STATE_CODES),
      onboardingComplete: 1,
      updatedAt: new Date(),
    })
    .where(eq(user.id, u.id));
  refresh();
  return { ok: true, message: 'Profile saved.' };
}
