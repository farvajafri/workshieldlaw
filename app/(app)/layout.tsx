import { AppShell } from '@/components/app-shell';
import { countUnread } from '@/lib/data';
import { requireUser } from '@/lib/session';
import { displayName } from '@/lib/format';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const unread = await countUnread(u.id);
  return (
    <AppShell
      user={{ id: u.id, name: displayName(u), firstName: u.firstName, lastName: u.lastName, firmName: u.firmName, headline: u.headline }}
      unread={unread}
    >
      {children}
    </AppShell>
  );
}
