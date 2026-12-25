import Link from 'next/link';
import { CircleCheck, Clock, Hourglass, Landmark, Repeat } from 'lucide-react';
import { retryRelease } from '@/app/actions';
import { SubmitButton } from '@/components/forms';
import { Card, cn } from '@/components/ui';
import type { Person } from '@/lib/data';
import { displayName, money } from '@/lib/format';
import type { EngagementPayments } from '@/lib/payments';
import type { Project } from '@/lib/schema';
import { PayButton } from './forms';

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn('flex justify-between text-sm', strong ? 'font-semibold text-slate-900' : 'text-slate-600')}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function Breakdown({ amount, feePercent, label, per }: { amount: number; feePercent: number; label: string; per?: string }) {
  const fee = Math.round(amount * feePercent) / 100;
  if (fee <= 0) return null;
  return (
    <div className="space-y-1 rounded-lg bg-slate-50 px-3 py-2.5">
      <Line label={label} value={money(amount, { cents: true })} />
      <Line label={`Service fee (${feePercent}%)`} value={money(fee, { cents: true })} />
      <Line label={`Total${per ? ` ${per}` : ''}`} value={money(amount + fee, { cents: true })} strong />
    </div>
  );
}

function State({ icon: Icon, tone, title, children }: { icon: typeof Clock; tone: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', tone)} aria-hidden />
      <div>
        <div className="text-sm font-semibold text-slate-900">{title}</div>
        {children && <div className="mt-0.5 text-sm text-slate-600">{children}</div>}
      </div>
    </div>
  );
}

export function PaymentPanel({
  p,
  pay,
  isOwner,
  attorney,
  attorneyCanBePaid,
}: {
  p: Project;
  pay: EngagementPayments;
  isOwner: boolean;
  attorney: Person | null;
  attorneyCanBePaid: boolean;
}) {
  const name = attorney ? displayName(attorney) : 'the attorney';
  const first = attorney?.firstName ?? 'the attorney';
  const rate = Number(p.agreedRate ?? p.budget ?? 0);
  const completed = p.status === 'completed';
  let body: React.ReactNode = null;

  if (p.engagementType === 'hearing' || p.engagementType === 'project') {
    const e = pay.escrow;
    const amount = money(e?.amount ?? rate, { cents: true });
    if (e?.status === 'released') {
      body = (
        <State icon={CircleCheck} tone="text-emerald-600" title={isOwner ? `Paid ${amount} to ${first}` : `${amount} paid to you`}>
          Released from escrow when the work was completed.
        </State>
      );
    } else if (e?.status === 'held' || e?.status === 'releasing') {
      body = completed ? (
        <div className="space-y-3">
          <State icon={Hourglass} tone="text-amber-600" title={isOwner ? `Releasing ${amount}` : `${amount} on its way`}>
            {attorneyCanBePaid
              ? 'The transfer didn’t go through yet.'
              : isOwner
                ? `It’s released as soon as ${first} finishes setting up payouts.`
                : 'Finish setting up payouts to receive it.'}
          </State>
          {isOwner && attorneyCanBePaid && (
            <form action={retryRelease}>
              <input type="hidden" name="projectId" value={p.id} />
              <SubmitButton size="sm" variant="secondary" className="w-full" pendingText="Releasing…">
                Release payment
              </SubmitButton>
            </form>
          )}
          {!isOwner && !attorneyCanBePaid && (
            <Link href="/payments" className="text-sm font-medium text-indigo-600 hover:underline">
              Set up payouts →
            </Link>
          )}
        </div>
      ) : (
        <State icon={Landmark} tone="text-emerald-600" title={`Funded · ${amount} in escrow`}>
          {isOwner
            ? `Released to ${first} when you mark the work complete.`
            : 'LexBridge holds it and releases it to you when the poster marks the work complete.'}
        </State>
      );
    } else if (isOwner) {
      body = (
        <div className="space-y-3">
          <State icon={Clock} tone="text-amber-600" title="Fund this engagement">
            Pay now and LexBridge holds the {amount} fee, then releases it to {name} when you mark the work complete.
          </State>
          <Breakdown amount={rate} feePercent={pay.feePercent} label={p.engagementType === 'hearing' ? 'Appearance fee' : 'Project fee'} />
          <PayButton projectId={p.id} kind="fund">
            {e?.status === 'pending' ? 'Continue to payment' : `Fund ${money(rate + Math.round(rate * pay.feePercent) / 100, { cents: true })}`}
          </PayButton>
        </div>
      );
    } else {
      body = (
        <State icon={Clock} tone="text-amber-600" title="Waiting for funding">
          The poster hasn’t funded this yet. You’ll get a notification as soon as {amount} is in escrow.
        </State>
      );
    }
  } else if (p.engagementType === 'hourly') {
    const paid = pay.hourly.filter((x) => x.status === 'paid').reduce((t, x) => t + Number(x.amount), 0);
    const due = Math.round(pay.unpaidApprovedHours * rate * 100) / 100;
    const pending = pay.hourly.find((x) => x.status === 'pending');
    body = (
      <div className="space-y-3">
        <div className="space-y-1">
          <Line label="Paid to date" value={money(paid, { cents: true })} />
          <Line label="Approved, unpaid" value={money(due, { cents: true })} strong={due > 0} />
        </div>
        {isOwner && (due > 0 || pending) ? (
          attorneyCanBePaid ? (
            <>
              {due > 0 && (
                <Breakdown amount={due} feePercent={pay.feePercent} label={`${pay.unpaidApprovedHours} h at ${money(rate)}/hr`} />
              )}
              <PayButton projectId={p.id} kind="time">
                {pending && due === 0 ? 'Continue to payment' : `Pay ${money(due + Math.round(due * pay.feePercent) / 100, { cents: true })}`}
              </PayButton>
            </>
          ) : (
            <p className="text-sm text-slate-500">You can pay once {first} finishes setting up payouts.</p>
          )
        ) : (
          <p className="text-sm text-slate-500">
            {isOwner ? 'Approve time entries, then pay for them here.' : 'Approved time is paid straight to your bank through Stripe.'}
          </p>
        )}
      </div>
    );
  } else if (p.engagementType === 'subscription') {
    const sent = pay.subscription.filter((x) => x.status === 'paid');
    const waiting = pay.subscription.filter((x) => x.status === 'held' || x.status === 'releasing');
    const total = sent.reduce((t, x) => t + Number(x.amount), 0);
    body = p.stripeSubscriptionId ? (
      <State icon={Repeat} tone="text-emerald-600" title={completed ? 'Billing ended' : 'Monthly billing is on'}>
        {sent.length} payment{sent.length === 1 ? '' : 's'} · {money(total, { cents: true })} {isOwner ? `paid to ${first}` : 'paid to you'}
        {completed ? '.' : '. Charged automatically each month.'}
        {waiting.length > 0 &&
          (isOwner
            ? ` ${waiting.length} month${waiting.length === 1 ? '' : 's'} waiting on ${first}’s payout setup.`
            : ` ${money(waiting.reduce((t, x) => t + Number(x.amount), 0), { cents: true })} is waiting for you to finish payout setup.`)}
      </State>
    ) : isOwner && !completed ? (
      attorneyCanBePaid ? (
        <div className="space-y-3">
          <State icon={Clock} tone="text-amber-600" title="Start monthly billing">
            {money(rate)} a month, charged automatically{p.termMonths ? ` for ${p.termMonths} months` : ' until you end it'}, paid to {name}.
          </State>
          <Breakdown amount={rate} feePercent={pay.feePercent} label="Monthly retainer" per="per month" />
          <PayButton projectId={p.id} kind="subscription">
            Start billing
          </PayButton>
        </div>
      ) : (
        <p className="text-sm text-slate-500">You can start billing once {first} finishes setting up payouts.</p>
      )
    ) : (
      <State icon={Clock} tone="text-amber-600" title={completed ? 'No payments' : 'Waiting for billing to start'}>
        {completed ? 'This subscription ended without billing.' : 'The poster starts monthly billing from this page.'}
      </State>
    );
  }

  if (!body) return null;
  return (
    <Card className="p-5">
      <div className="mb-3 text-xs font-medium text-slate-500">Payment</div>
      {body}
      <p className="mt-4 text-[11px] leading-relaxed text-slate-400">Payments are processed by Stripe.</p>
    </Card>
  );
}
