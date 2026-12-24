import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BadgeCheck,
  Bell,
  CircleCheck,
  CircleDollarSign,
  Clock,
  FileCheck2,
  Gavel,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Star,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { markAllNotificationsRead, openNotification } from '@/app/actions';
import { SubmitButton } from '@/components/forms';
import { Card, EmptyState, PageHeader, cn } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { listNotifications } from '@/lib/notify';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Notifications' };

const ICONS: Record<string, { icon: typeof Bell; tone: string }> = {
  proposal_received: { icon: Send, tone: 'bg-indigo-50 text-indigo-600' },
  claimed: { icon: Gavel, tone: 'bg-amber-50 text-amber-600' },
  hired: { icon: UserCheck, tone: 'bg-emerald-50 text-emerald-600' },
  proposal_closed: { icon: XCircle, tone: 'bg-slate-100 text-slate-500' },
  posting_cancelled: { icon: XCircle, tone: 'bg-slate-100 text-slate-500' },
  message: { icon: MessageSquare, tone: 'bg-sky-50 text-sky-600' },
  delivered: { icon: FileCheck2, tone: 'bg-indigo-50 text-indigo-600' },
  revision_requested: { icon: RotateCcw, tone: 'bg-amber-50 text-amber-600' },
  completed: { icon: CircleCheck, tone: 'bg-emerald-50 text-emerald-600' },
  time_logged: { icon: Clock, tone: 'bg-emerald-50 text-emerald-600' },
  time_approved: { icon: Clock, tone: 'bg-emerald-50 text-emerald-600' },
  review_received: { icon: Star, tone: 'bg-amber-50 text-amber-500' },
  verification_requested: { icon: BadgeCheck, tone: 'bg-indigo-50 text-indigo-600' },
  verification_approved: { icon: BadgeCheck, tone: 'bg-indigo-50 text-indigo-600' },
  verification_rejected: { icon: ShieldAlert, tone: 'bg-red-50 text-red-600' },
  payment_funded: { icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-600' },
  payment_released: { icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-600' },
  payment_received: { icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-600' },
  payment_failed: { icon: ShieldAlert, tone: 'bg-red-50 text-red-600' },
  hearing_reminder: { icon: Gavel, tone: 'bg-amber-50 text-amber-600' },
};

export default async function NotificationsPage() {
  const u = await requireUser();
  const items = await listNotifications(u.id);
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'You’re all caught up.'}
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsRead}>
              <SubmitButton variant="secondary" size="sm">
                Mark all as read
              </SubmitButton>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Nothing yet"
          body="Proposals, hires, messages, deliveries and payments will show up here."
        />
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {items.map((n) => {
            const { icon: Icon, tone } = ICONS[n.type] ?? { icon: Bell, tone: 'bg-slate-100 text-slate-500' };
            return (
              <form key={n.id} action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <button
                  type="submit"
                  className={cn(
                    'flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50',
                    !n.readAt && 'bg-indigo-50/40',
                  )}
                >
                  <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', tone)}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm', n.readAt ? 'text-slate-700' : 'font-semibold text-slate-900')}>{n.title}</span>
                    {n.body && <span className="mt-0.5 line-clamp-2 block whitespace-pre-line text-sm text-slate-500">{n.body}</span>}
                    <span className="mt-1 block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-600" aria-label="Unread" />}
                </button>
              </form>
            );
          })}
        </Card>
      )}
      <p className="mt-4 text-xs text-slate-400">
        Choose which updates reach your inbox in{' '}
        <Link href="/profile#notifications" className="font-medium text-indigo-600 hover:underline">
          your profile
        </Link>
        .
      </p>
    </>
  );
}
