import 'server-only';
import { and, desc, eq, inArray, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { after } from 'next/server';
import { v4 as uuid } from 'uuid';
import { db } from './db';
import { notifications, user } from './schema';
import { emailEnabled, isAdminEmail } from './config';
import { sendEmail } from './email';

export type NotificationType =
  | 'proposal_received'
  | 'claimed'
  | 'hired'
  | 'proposal_closed'
  | 'posting_cancelled'
  | 'message'
  | 'delivered'
  | 'revision_requested'
  | 'completed'
  | 'time_logged'
  | 'time_approved'
  | 'review_received'
  | 'verification_requested'
  | 'verification_approved'
  | 'verification_rejected'
  | 'payment_funded'
  | 'payment_released'
  | 'payment_received'
  | 'payment_failed'
  | 'hearing_reminder';

// Which notifications also go out by email. The rest are in-app only.
const EMAIL: Record<NotificationType, boolean> = {
  proposal_received: true,
  claimed: true,
  hired: true,
  proposal_closed: false,
  posting_cancelled: false,
  message: true,
  delivered: true,
  revision_requested: true,
  completed: true,
  time_logged: false,
  time_approved: false,
  review_received: true,
  verification_requested: true,
  verification_approved: true,
  verification_rejected: true,
  payment_funded: true,
  payment_released: true,
  payment_received: true,
  payment_failed: true,
  hearing_reminder: true,
};

export type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  href: string;
  projectId?: string | null;
  /**
   * Notifications that share a key collapse: while one is unread, a new one
   * replaces its text instead of adding a row or sending another email.
   */
  groupKey?: string;
  /** Skip if this user already has a notification with this key, read or not. */
  once?: boolean;
};

/**
 * Records notifications and sends their emails after the response. The rows are
 * written before this returns, so an email that does not go out now is retried
 * by /api/cron.
 */
export async function notify(input: NotifyInput | NotifyInput[]) {
  const items = (Array.isArray(input) ? input : [input]).filter((n) => n.userId);
  if (!items.length) return;
  const prefs = new Map(
    (
      await db
        .select({ id: user.id, email: user.emailNotifications })
        .from(user)
        .where(inArray(user.id, [...new Set(items.map((n) => n.userId))]))
    ).map((r) => [r.id, r.email !== false]),
  );
  const toEmail: string[] = [];

  for (const n of items) {
    try {
      if (n.groupKey) {
        const [existing] = await db
          .select({ id: notifications.id, readAt: notifications.readAt })
          .from(notifications)
          .where(and(eq(notifications.userId, n.userId), eq(notifications.groupKey, n.groupKey)))
          .orderBy(desc(notifications.createdAt))
          .limit(1);
        if (existing && n.once) continue;
        if (existing && !existing.readAt) {
          await db
            .update(notifications)
            .set({ title: n.title, body: n.body ?? null, href: n.href, createdAt: new Date() })
            .where(eq(notifications.id, existing.id));
          continue;
        }
      }
      const wantsEmail = EMAIL[n.type] && emailEnabled() && prefs.get(n.userId) !== false;
      const id = uuid();
      await db.insert(notifications).values({
        id,
        userId: n.userId,
        type: n.type,
        title: n.title,
        body: n.body ?? null,
        href: n.href,
        projectId: n.projectId ?? null,
        groupKey: n.groupKey ?? null,
        emailStatus: wantsEmail ? 'pending' : 'skipped',
      });
      if (wantsEmail) toEmail.push(id);
    } catch (e) {
      // A notification must never break the action that triggered it.
      console.error('notify failed', n.type, e);
    }
  }

  if (toEmail.length) {
    try {
      after(() => deliverEmails(toEmail));
    } catch {
      // Outside a request (scripts, cron): send inline.
      await deliverEmails(toEmail);
    }
  }
}

export async function notifyAdmins(n: Omit<NotifyInput, 'userId'>) {
  const emails = (process.env.ADMIN_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!emails.length) return;
  const admins = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(inArray(sql`lower(${user.email})`, emails));
  await notify(admins.filter((a) => isAdminEmail(a.email)).map((a) => ({ ...n, userId: a.id })));
}

const MAX_ATTEMPTS = 5;

/**
 * Sends pending emails. With ids, sends just those; without, sweeps every
 * pending email plus any stuck mid-send (used by the cron route).
 */
export async function deliverEmails(ids?: string[]) {
  if (!emailEnabled()) return { sent: 0, failed: 0 };
  const staleSending = new Date(Date.now() - 10 * 60_000);
  const where = ids?.length
    ? and(inArray(notifications.id, ids), eq(notifications.emailStatus, 'pending'))
    : and(
        lt(notifications.emailAttempts, MAX_ATTEMPTS),
        or(
          eq(notifications.emailStatus, 'pending'),
          eq(notifications.emailStatus, 'failed'),
          and(eq(notifications.emailStatus, 'sending'), lt(notifications.createdAt, staleSending)),
        ),
      );
  const rows = await db
    .select({ n: notifications, email: user.email, wants: user.emailNotifications })
    .from(notifications)
    .innerJoin(user, eq(user.id, notifications.userId))
    .where(where)
    .limit(200);

  let sent = 0;
  let failed = 0;
  for (const { n, email, wants } of rows) {
    // Claim the row so a concurrent sweep does not send it twice.
    const claimed = await db
      .update(notifications)
      .set({ emailStatus: 'sending', emailAttempts: sql`${notifications.emailAttempts} + 1` })
      .where(and(eq(notifications.id, n.id), eq(notifications.emailStatus, n.emailStatus)))
      .returning({ id: notifications.id });
    if (!claimed.length) continue;
    if (wants === false || n.readAt) {
      await db.update(notifications).set({ emailStatus: 'skipped' }).where(eq(notifications.id, n.id));
      continue;
    }
    try {
      await sendEmail(email, { subject: n.title, heading: n.title, body: n.body, href: n.href, cta: ctaFor(n.type) }, n.id);
      await db.update(notifications).set({ emailStatus: 'sent', emailedAt: new Date() }).where(eq(notifications.id, n.id));
      sent++;
    } catch (e) {
      console.error('email failed', n.id, e);
      await db.update(notifications).set({ emailStatus: 'failed' }).where(eq(notifications.id, n.id));
      failed++;
    }
  }
  return { sent, failed };
}

function ctaFor(type: string) {
  if (type === 'message') return 'Reply';
  if (type === 'proposal_received') return 'Review proposal';
  if (type === 'verification_requested') return 'Review';
  if (type.startsWith('verification')) return 'View profile';
  if (type.startsWith('payment')) return 'View payment';
  return 'View engagement';
}

// ─── reading ────────────────────────────────────────────────────────────────
export async function countUnreadNotifications(userId: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return r?.n ?? 0;
}

export async function listNotifications(userId: string, limit = 100) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

/** Marks notifications read once the user opens the page they point to. */
export async function markNotificationsRead(userId: string, by: { projectId?: string; groupKey?: string }) {
  const conds = [eq(notifications.userId, userId), isNull(notifications.readAt)];
  if (by.groupKey) conds.push(eq(notifications.groupKey, by.groupKey));
  // Message notifications clear only when their thread is opened.
  else if (by.projectId) conds.push(eq(notifications.projectId, by.projectId), ne(notifications.type, 'message'));
  else return;
  await db.update(notifications).set({ readAt: new Date() }).where(and(...conds));
}
