import { and, asc, desc, eq, gte, ilike, inArray, isNull, ne, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from './db';
import { applications, messages, projects, reviews, timeEntries, user, type Project } from './schema';
import type { EngagementType } from './constants';

// ─── helpers ─────────────────────────────────────────────────────────────────
const hiredUser = alias(user, 'hired_user');

function personCols<T extends typeof user | typeof hiredUser>(u: T) {
  return {
    id: u.id as T['id'],
    name: u.name as T['name'],
    firstName: u.firstName as T['firstName'],
    lastName: u.lastName as T['lastName'],
    firmName: u.firmName as T['firmName'],
    headline: u.headline as T['headline'],
    barState: u.barState as T['barState'],
    city: u.city as T['city'],
    image: u.image as T['image'],
    verified: u.verified as T['verified'],
    yearsExperience: u.yearsExperience as T['yearsExperience'],
  };
}

export type Person = {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  firmName: string | null;
  headline: string | null;
  barState: string | null;
  city: string | null;
  image: string | null;
  verified: number | null;
  yearsExperience: number | null;
};

export function todayISO(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

const ACTIVE = ['in_progress', 'matched', 'delivered'];

/** Open listings exclude hearings whose date has passed. */
const notStale = () =>
  or(ne(projects.engagementType, 'hearing'), isNull(projects.hearingDate), gte(projects.hearingDate, todayISO()))!;

// ─── reputation ──────────────────────────────────────────────────────────────
export type Reputation = { rating: number | null; reviews: number; completed: number };

export async function getReputation(ids: string[]): Promise<Map<string, Reputation>> {
  const out = new Map<string, Reputation>();
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return out;
  const [ratings, done] = await Promise.all([
    db
      .select({
        id: reviews.revieweeId,
        avg: sql<number>`avg(${reviews.rating})`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(reviews)
      .where(inArray(reviews.revieweeId, unique))
      .groupBy(reviews.revieweeId),
    db
      .select({ id: projects.hiredId, count: sql<number>`count(*)`.mapWith(Number) })
      .from(projects)
      .where(and(inArray(projects.hiredId, unique), eq(projects.status, 'completed')))
      .groupBy(projects.hiredId),
  ]);
  for (const id of unique) out.set(id, { rating: null, reviews: 0, completed: 0 });
  for (const r of ratings) out.set(r.id, { ...out.get(r.id)!, rating: r.avg, reviews: r.count });
  for (const d of done) if (d.id) out.set(d.id, { ...out.get(d.id)!, completed: d.count });
  return out;
}

// ─── opportunities (marketplace) ─────────────────────────────────────────────
export type OpportunityFilters = {
  type?: EngagementType;
  state?: string;
  area?: string;
  mode?: string;
  q?: string;
  sort?: 'newest' | 'soonest' | 'pay';
  /** Recommendation mode: match any of these states or practice areas. */
  states?: string[];
  areas?: string[];
  notAppliedOnly?: boolean;
};

export async function listOpportunities(me: string, f: OpportunityFilters = {}, limit = 60) {
  const myApp = alias(applications, 'my_app');
  const conds: SQL[] = [eq(projects.status, 'open'), notStale(), ne(projects.clientId, me)];
  if (f.type) conds.push(eq(projects.engagementType, f.type));
  if (f.state) conds.push(eq(projects.state, f.state));
  if (f.area) conds.push(eq(projects.practiceArea, f.area));
  if (f.mode) conds.push(eq(projects.appearanceMode, f.mode));
  if (f.q) {
    const like = `%${escapeLike(f.q)}%`;
    conds.push(
      or(
        ilike(projects.title, like),
        ilike(projects.description, like),
        ilike(projects.courtName, like),
        ilike(projects.county, like),
        ilike(projects.projectType, like),
      )!,
    );
  }
  const match: SQL[] = [];
  if (f.states?.length) match.push(inArray(projects.state, f.states));
  if (f.areas?.length) match.push(inArray(projects.practiceArea, f.areas));
  if (match.length) conds.push(or(...match)!);
  if (f.notAppliedOnly) conds.push(isNull(myApp.id));

  const order =
    f.sort === 'pay'
      ? [sql`${projects.budget} desc nulls last`, desc(projects.createdAt)]
      : f.sort === 'soonest'
        ? [sql`coalesce(${projects.hearingDate}, ${projects.deadline}, ${projects.startDate}) asc nulls last`, desc(projects.createdAt)]
        : [desc(projects.createdAt)];

  return db
    .select({
      p: projects,
      poster: personCols(user),
      myStatus: myApp.status,
      pending: sql<number>`(select count(*) from lb_applications a where a.project_id = ${projects.id} and a.status = 'pending')`.mapWith(Number),
    })
    .from(projects)
    .innerJoin(user, eq(user.id, projects.clientId))
    .leftJoin(myApp, and(eq(myApp.projectId, projects.id), eq(myApp.freelancerId, me)))
    .where(and(...conds))
    .orderBy(...order)
    .limit(limit);
}
export type OpportunityRow = Awaited<ReturnType<typeof listOpportunities>>[number];

export async function countOpenByType(me: string) {
  const rows = await db
    .select({ type: projects.engagementType, count: sql<number>`count(*)`.mapWith(Number) })
    .from(projects)
    .where(and(eq(projects.status, 'open'), notStale(), ne(projects.clientId, me)))
    .groupBy(projects.engagementType);
  const out: Record<string, number> = { all: 0 };
  for (const r of rows) {
    out[r.type] = r.count;
    out.all += r.count;
  }
  return out;
}

export async function getOpportunity(id: string) {
  const [row] = await db
    .select({ p: projects, poster: personCols(user), hired: personCols(hiredUser) })
    .from(projects)
    .innerJoin(user, eq(user.id, projects.clientId))
    .leftJoin(hiredUser, eq(hiredUser.id, projects.hiredId))
    .where(eq(projects.id, id));
  // A left-joined row comes back null when no one is hired.
  return row ? { ...row, hired: row.hired as Person | null } : null;
}

export async function listProposals(projectId: string) {
  return db
    .select({
      a: applications,
      attorney: {
        ...personCols(user),
        practiceAreas: user.practiceAreas,
        lawSchool: user.lawSchool,
        hourlyRate: user.hourlyRate,
        barAdmissions: user.barAdmissions,
      },
    })
    .from(applications)
    .innerJoin(user, eq(user.id, applications.freelancerId))
    .where(and(eq(applications.projectId, projectId), ne(applications.status, 'withdrawn')))
    .orderBy(asc(applications.createdAt));
}

export async function getMyProposal(projectId: string, me: string) {
  const [row] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.projectId, projectId), eq(applications.freelancerId, me)));
  return row ?? null;
}

// ─── hiring side ─────────────────────────────────────────────────────────────
export type PostingFilter = 'open' | 'active' | 'closed' | 'all';

export async function listMyPostings(me: string, filter: PostingFilter = 'all') {
  const conds: SQL[] = [eq(projects.clientId, me)];
  if (filter === 'open') conds.push(eq(projects.status, 'open'));
  if (filter === 'active') conds.push(inArray(projects.status, ACTIVE));
  if (filter === 'closed') conds.push(inArray(projects.status, ['completed', 'cancelled']));
  const rows = await db
    .select({
      p: projects,
      hired: personCols(hiredUser),
      pending: sql<number>`(select count(*) from lb_applications a where a.project_id = ${projects.id} and a.status = 'pending')`.mapWith(Number),
      timeToReview: sql<number>`(select count(*) from lb_time_entries t where t.project_id = ${projects.id} and t.status = 'submitted')`.mapWith(Number),
    })
    .from(projects)
    .leftJoin(hiredUser, eq(hiredUser.id, projects.hiredId))
    .where(and(...conds))
    .orderBy(desc(projects.updatedAt));
  return rows.map((r) => ({ ...r, hired: r.hired as Person | null }));
}
export type PostingRow = Awaited<ReturnType<typeof listMyPostings>>[number];

// ─── working side ────────────────────────────────────────────────────────────
export async function listMyEngagements(me: string) {
  return db
    .select({
      p: projects,
      poster: personCols(user),
      hoursLogged: sql<number>`(select coalesce(sum(t.hours), 0) from lb_time_entries t where t.project_id = ${projects.id})`.mapWith(Number),
    })
    .from(projects)
    .innerJoin(user, eq(user.id, projects.clientId))
    .where(eq(projects.hiredId, me))
    .orderBy(desc(projects.updatedAt));
}
export type EngagementRow = Awaited<ReturnType<typeof listMyEngagements>>[number];

export async function listMyProposals(me: string) {
  return db
    .select({ a: applications, p: projects, poster: personCols(user) })
    .from(applications)
    .innerJoin(projects, eq(projects.id, applications.projectId))
    .innerJoin(user, eq(user.id, projects.clientId))
    .where(eq(applications.freelancerId, me))
    .orderBy(desc(applications.createdAt));
}
export type ProposalRow = Awaited<ReturnType<typeof listMyProposals>>[number];

// ─── messages ────────────────────────────────────────────────────────────────
export type ThreadSummary = {
  projectId: string;
  attorneyId: string;
  projectTitle: string;
  engagementType: string;
  counterpart: Person | null;
  lastBody: string;
  lastAt: Date;
  lastFromMe: boolean;
  unread: number;
};

export async function listThreads(me: string): Promise<ThreadSummary[]> {
  const rows = await db
    .select({
      m: messages,
      title: projects.title,
      engagementType: projects.engagementType,
      clientId: projects.clientId,
    })
    .from(messages)
    .innerJoin(projects, eq(projects.id, messages.projectId))
    .where(or(eq(messages.attorneyId, me), eq(projects.clientId, me)))
    .orderBy(desc(messages.createdAt))
    .limit(1000);

  const threads = new Map<string, ThreadSummary & { counterpartId: string }>();
  for (const r of rows) {
    const key = `${r.m.projectId}:${r.m.attorneyId}`;
    let t = threads.get(key);
    if (!t) {
      t = {
        projectId: r.m.projectId,
        attorneyId: r.m.attorneyId,
        projectTitle: r.title,
        engagementType: r.engagementType,
        counterpartId: r.clientId === me ? r.m.attorneyId : r.clientId,
        counterpart: null,
        lastBody: r.m.body || 'Sent a file',
        lastAt: r.m.createdAt,
        lastFromMe: r.m.senderId === me,
        unread: 0,
      };
      threads.set(key, t);
    }
    if (r.m.senderId !== me && !r.m.readAt) t.unread += 1;
  }
  const ids = [...new Set([...threads.values()].map((t) => t.counterpartId))];
  const people = ids.length ? await db.select(personCols(user)).from(user).where(inArray(user.id, ids)) : [];
  const byId = new Map(people.map((p) => [p.id, p]));
  return [...threads.values()].map(({ counterpartId, ...t }) => ({ ...t, counterpart: byId.get(counterpartId) ?? null }));
}

export async function countUnread(me: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(messages)
    .innerJoin(projects, eq(projects.id, messages.projectId))
    .where(
      and(
        or(eq(messages.attorneyId, me), eq(projects.clientId, me)),
        ne(messages.senderId, me),
        isNull(messages.readAt),
      ),
    );
  return row?.n ?? 0;
}

/** Who may write in the thread (projectId, attorneyId)? */
export async function canUseThread(p: Project, attorneyId: string, meId: string) {
  if (attorneyId === p.clientId) return false;
  if (p.hiredId === attorneyId && (meId === attorneyId || meId === p.clientId)) return true;
  const [app] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.projectId, p.id), eq(applications.freelancerId, attorneyId)));
  if (meId === attorneyId) return Boolean(app) || p.status === 'open';
  if (meId === p.clientId) {
    if (app) return true;
    const [msg] = await db
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.projectId, p.id), eq(messages.attorneyId, attorneyId)))
      .limit(1);
    return Boolean(msg);
  }
  return false;
}

export async function getThreadMessages(projectId: string, attorneyId: string) {
  return db
    .select()
    .from(messages)
    .where(and(eq(messages.projectId, projectId), eq(messages.attorneyId, attorneyId)))
    .orderBy(asc(messages.createdAt));
}

export async function markThreadRead(projectId: string, attorneyId: string, me: string) {
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messages.projectId, projectId),
        eq(messages.attorneyId, attorneyId),
        ne(messages.senderId, me),
        isNull(messages.readAt),
      ),
    );
}

export async function getPerson(id: string): Promise<Person | null> {
  const [row] = await db.select(personCols(user)).from(user).where(eq(user.id, id));
  return row ?? null;
}

// ─── time & reviews ──────────────────────────────────────────────────────────
export async function listTimeEntries(projectId: string) {
  return db
    .select()
    .from(timeEntries)
    .where(eq(timeEntries.projectId, projectId))
    .orderBy(desc(timeEntries.workDate), desc(timeEntries.createdAt));
}

export async function listReviewsFor(userId: string) {
  return db
    .select({ r: reviews, reviewer: personCols(user), projectTitle: projects.title, engagementType: projects.engagementType })
    .from(reviews)
    .innerJoin(user, eq(user.id, reviews.reviewerId))
    .innerJoin(projects, eq(projects.id, reviews.projectId))
    .where(eq(reviews.revieweeId, userId))
    .orderBy(desc(reviews.createdAt));
}

export async function listProjectReviews(projectId: string) {
  return db.select().from(reviews).where(eq(reviews.projectId, projectId));
}

// ─── attorney directory ──────────────────────────────────────────────────────
export type LawyerFilters = { state?: string; area?: string; hearings?: boolean; verified?: boolean; q?: string };

export async function listLawyers(f: LawyerFilters = {}) {
  const conds: SQL[] = [or(eq(user.role, 'freelance'), eq(user.coversHearings, true))!];
  if (f.state) {
    const quoted = `%"${f.state}"%`;
    conds.push(
      or(eq(user.barState, f.state), ilike(user.barAdmissions, quoted), ilike(user.hearingStates, quoted))!,
    );
  }
  if (f.area) conds.push(ilike(user.practiceAreas, `%"${escapeLike(f.area)}"%`));
  if (f.hearings) conds.push(eq(user.coversHearings, true));
  if (f.verified) conds.push(eq(user.verified, 1));
  if (f.q) {
    const like = `%${escapeLike(f.q)}%`;
    conds.push(
      or(ilike(user.name, like), ilike(user.headline, like), ilike(user.bio, like), ilike(user.lawSchool, like), ilike(user.city, like))!,
    );
  }
  return db
    .select({
      ...personCols(user),
      practiceAreas: user.practiceAreas,
      hourlyRate: user.hourlyRate,
      coversHearings: user.coversHearings,
      hearingStates: user.hearingStates,
      barAdmissions: user.barAdmissions,
    })
    .from(user)
    .where(and(...conds))
    .orderBy(desc(user.verified), desc(user.updatedAt))
    .limit(100);
}

export async function getLawyer(id: string) {
  const [row] = await db.select().from(user).where(eq(user.id, id));
  return row ?? null;
}

// ─── bar verification (admin) ────────────────────────────────────────────────
export async function listVerificationQueue() {
  const cols = {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    firmName: user.firmName,
    headline: user.headline,
    city: user.city,
    image: user.image,
    barState: user.barState,
    barNumber: user.barNumber,
    barAdmissions: user.barAdmissions,
    verificationStatus: user.verificationStatus,
    verificationNote: user.verificationNote,
    verificationRequestedAt: user.verificationRequestedAt,
    verifiedAt: user.verifiedAt,
    createdAt: user.createdAt,
  };
  const [pending, decided] = await Promise.all([
    db.select(cols).from(user).where(eq(user.verificationStatus, 'pending')).orderBy(asc(user.verificationRequestedAt)),
    db
      .select(cols)
      .from(user)
      .where(inArray(user.verificationStatus, ['verified', 'rejected']))
      .orderBy(desc(user.updatedAt))
      .limit(25),
  ]);
  return { pending, decided };
}
