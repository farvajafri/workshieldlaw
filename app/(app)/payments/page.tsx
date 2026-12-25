import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CircleDollarSign, Landmark } from 'lucide-react';
import { Alert } from '@/components/forms';
import { Card, CardHeader, EmptyState, PageHeader, Stat, TypeBadge, cn } from '@/components/ui';
import { paymentsEnabled, platformFeePercent } from '@/lib/config';
import { formatDay, money } from '@/lib/format';
import { listUserPayments, syncAccount } from '@/lib/payments';
import { requireUser } from '@/lib/session';
import { todayISO } from '@/lib/data';
import { PayoutButton } from './payout-buttons';

export const metadata: Metadata = { title: 'Payments' };

const STATUS: Record<string, { label: string; tone: string }> = {
  held: { label: 'Held in escrow', tone: 'bg-amber-50 text-amber-700 ring-amber-200' },
  releasing: { label: 'Releasing', tone: 'bg-amber-50 text-amber-700 ring-amber-200' },
  released: { label: 'Paid out', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  paid: { label: 'Paid', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  refunded: { label: 'Refunded', tone: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  let u = await requireUser();
  if (!paymentsEnabled()) notFound();
  const { payouts } = await searchParams;

  // Coming back from Stripe onboarding: refresh the account's status now
  // rather than waiting for the webhook.
  if (payouts === 'return' && u.stripeAccountId) {
    await syncAccount(u.stripeAccountId).catch((e) => console.error('account sync failed', e));
    u = await requireUser();
  }

  const rows = await listUserPayments(u.id);
  const received = rows.filter((r) => r.pay.payeeId === u.id && ['released', 'paid'].includes(r.pay.status));
  const held = rows.filter((r) => r.pay.kind === 'escrow' && ['held', 'releasing'].includes(r.pay.status));
  const paid = rows.filter((r) => r.pay.payerId === u.id);
  const sum = (list: typeof rows, withFee = false) =>
    list.reduce((t, r) => t + Number(r.pay.amount) + (withFee ? Number(r.pay.fee) : 0), 0);
  const fee = platformFeePercent();
  const payoutState = u.payoutsEnabled ? 'ready' : u.stripeAccountId ? 'incomplete' : 'none';

  return (
    <>
      <PageHeader title="Payments" subtitle="Money you’ve paid for work, and money you’ve earned." />

      {payouts === 'error' && (
        <Alert tone="error" className="mb-5">We couldn’t open Stripe just now. Please try again.</Alert>
      )}

      <Card className="mb-6">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
              payoutState === 'ready' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500',
            )}
          >
            <Landmark className="h-5 w-5" aria-hidden />
          </span>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-slate-900">
              {payoutState === 'ready' ? 'Payouts are on' : payoutState === 'incomplete' ? 'Finish setting up payouts' : 'Get paid for work you take'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {payoutState === 'ready'
                ? 'Earnings go to your bank through Stripe. Manage your bank account and payout schedule in the Stripe dashboard.'
                : payoutState === 'incomplete'
                  ? 'Stripe still needs a few details before it can send you money. It takes a few minutes.'
                  : 'Connect a bank account through Stripe to apply for work and receive payment. Stripe verifies your identity; LexBridge never sees your bank details.'}
            </p>
          </div>
          <PayoutButton mode={payoutState === 'ready' ? 'dashboard' : payoutState === 'incomplete' ? 'continue' : 'start'} />
        </div>
      </Card>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Earned" value={money(sum(received), { cents: true }) || '$0'} />
        <Stat label="Held in escrow" value={money(sum(held), { cents: true }) || '$0'} />
        <Stat label="You paid" value={money(sum(paid, true), { cents: true }) || '$0'} />
      </div>

      <Card>
        <CardHeader
          title="History"
          sub={fee > 0 ? `Posters pay a ${fee}% service fee on top of the attorney’s rate.` : 'Attorneys receive the full rate.'}
        />
        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={CircleDollarSign}
              title="No payments yet"
              body="When you fund an engagement or get paid for one, it shows up here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-5 py-2.5">Engagement</th>
                  <th className="px-5 py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ pay, title, engagementType }) => {
                  const incoming = pay.payeeId === u.id;
                  const status =
                    pay.kind === 'subscription' && (pay.status === 'held' || pay.status === 'releasing')
                      ? { label: 'Awaiting payout', tone: 'bg-amber-50 text-amber-700 ring-amber-200' }
                      : (STATUS[pay.status] ?? { label: pay.status, tone: 'bg-slate-100 text-slate-600 ring-slate-200' });
                  const total = Number(pay.amount) + (incoming ? 0 : Number(pay.fee));
                  return (
                    <tr key={pay.id}>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                        {formatDay(todayISO(pay.paidAt ?? pay.createdAt))}
                      </td>
                      <td className="px-5 py-3">
                        <Link href={`/opportunities/${pay.projectId}`} className="font-medium text-slate-900 hover:text-indigo-700">
                          {title}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <TypeBadge type={engagementType} />
                          {pay.description}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', status.tone)}>{status.label}</span>
                      </td>
                      <td className={cn('whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums', incoming ? 'text-emerald-700' : 'text-slate-900')}>
                        {incoming ? '+' : '−'}
                        {money(total, { cents: true })}
                        {!incoming && Number(pay.fee) > 0 && (
                          <div className="text-xs font-normal text-slate-400">incl. {money(pay.fee, { cents: true })} fee</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
