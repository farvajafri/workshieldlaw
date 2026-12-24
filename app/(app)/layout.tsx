import { AppShell } from '@/components/app-shell';
import { countUnread } from '@/lib/data';
import { countUnreadNotifications } from '@/lib/notify';
import { requireUser } from '@/lib/session';
import { displayName } from '@/lib/format';
import { isAdminEmail, paymentsEnabled } from '@/lib/config';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const [messages, notifications] = await Promise.all([countUnread(u.id), countUnreadNotifications(u.id)]);
  return (
    <AppShell
      user={{ id: u.id, name: displayName(u), firstName: u.firstName, lastName: u.lastName, firmName: u.firmName, headline: u.headline }}
      counts={{ messages, notifications }}
      flags={{ admin: isAdminEmail(u.email), payments: paymentsEnabled() }}
    >
      {children}
    </AppShell>
  );
}
