import { and, eq, inArray, isNotNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { projects } from '@/lib/schema';
import { deliverEmails, notify } from '@/lib/notify';
import { formatDay, formatTime } from '@/lib/format';
import { todayISO } from '@/lib/data';

export const maxDuration = 60;

// Run daily by Vercel Cron (see vercel.json), or by any scheduler that sends
// "Authorization: Bearer $CRON_SECRET".
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Hearings tomorrow: remind the covering attorney and the attorney of record.
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const day = todayISO(tomorrow);
  const hearings = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.engagementType, 'hearing'),
        eq(projects.hearingDate, day),
        inArray(projects.status, ['in_progress', 'matched']),
        isNotNull(projects.hiredId),
      ),
    );
  for (const p of hearings) {
    const when = `${formatDay(p.hearingDate, 'long')}${p.hearingTime ? ` at ${formatTime(p.hearingTime, p.timeZone)}` : ''}`;
    const where = [p.courtName, p.county, p.state].filter(Boolean).join(', ');
    const common = {
      type: 'hearing_reminder' as const,
      href: `/opportunities/${p.id}`,
      projectId: p.id,
      groupKey: `reminder:${p.id}:${day}`,
      once: true,
    };
    await notify([
      {
        ...common,
        userId: p.hiredId!,
        title: `Tomorrow: ${p.title}`,
        body: `You’re covering this appearance ${when}${where ? ` (${where})` : ''}. The case details are on the engagement page.`,
      },
      {
        ...common,
        userId: p.clientId,
        title: `Your hearing is covered tomorrow: ${p.title}`,
        body: `${when}${where ? ` · ${where}` : ''}. You’ll get the appearance report here when it’s submitted.`,
      },
    ]);
  }

  const emails = await deliverEmails();
  return Response.json({ reminders: hearings.length, emails });
}
