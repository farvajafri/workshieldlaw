import { countUnread } from '@/lib/data';
import { countUnreadNotifications } from '@/lib/notify';
import { getSession } from '@/lib/session';

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const [messages, notifications] = await Promise.all([
    countUnread(session.user.id),
    countUnreadNotifications(session.user.id),
  ]);
  return Response.json({ messages, notifications }, { headers: { 'Cache-Control': 'no-store' } });
}
