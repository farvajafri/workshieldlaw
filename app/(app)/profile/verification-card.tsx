'use client';

import { BadgeCheck, Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { requestVerification } from '@/app/actions';
import { FormMessage, SubmitButton, useFormAction } from '@/components/forms';
import { cn } from '@/components/ui';
import { stateName } from '@/lib/constants';

export type VerificationStatus = 'none' | 'pending' | 'verified' | 'rejected';

export function VerificationCard({
  status,
  barState,
  barNumber,
  note,
  verifiedAt,
}: {
  status: VerificationStatus;
  barState: string | null;
  barNumber: string | null;
  note: string | null;
  verifiedAt: string | null;
}) {
  const { state, pending, onSubmit } = useFormAction(requestVerification);
  const ready = Boolean(barState && barNumber);
  const record = ready ? `${stateName(barState!)} bar #${barNumber}` : null;

  const view = {
    verified: {
      icon: BadgeCheck,
      tone: 'border-indigo-200 bg-indigo-50/60',
      iconTone: 'text-indigo-600',
      title: 'Bar verified',
      body: `${record}${verifiedAt ? `, verified ${verifiedAt}` : ''}. Your profile and proposals show the badge.`,
    },
    pending: {
      icon: Clock,
      tone: 'border-amber-200 bg-amber-50/60',
      iconTone: 'text-amber-600',
      title: 'Verification in review',
      body: `We’re checking ${record ?? 'your bar record'} against the state bar. You’ll get a notification when it’s done.`,
    },
    rejected: {
      icon: ShieldAlert,
      tone: 'border-red-200 bg-red-50/60',
      iconTone: 'text-red-600',
      title: 'We couldn’t verify your bar admission',
      body: `${note || 'The details didn’t match a bar record.'} Correct your bar state or number below, save, and submit again.`,
    },
    none: {
      icon: ShieldCheck,
      tone: 'border-slate-200 bg-white',
      iconTone: 'text-slate-400',
      title: 'Get bar verified',
      body: ready
        ? `We’ll confirm ${record} with the state bar. Verified attorneys get a badge and can apply to verified-only postings.`
        : 'Add your primary bar state and bar number below and save, then submit them for verification.',
    },
  }[status];

  const canSubmit = (status === 'none' || status === 'rejected') && ready;

  return (
    <section id="verification" className={cn('mb-6 scroll-mt-6 rounded-xl border px-6 py-5 shadow-xs', view.tone)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <view.icon className={cn('h-6 w-6 shrink-0', view.iconTone)} aria-hidden />
        <div className="flex-1">
          <h2 className="text-sm font-semibold text-slate-900">{view.title}</h2>
          <p className="mt-0.5 text-sm text-slate-600">{view.body}</p>
        </div>
        {canSubmit && (
          <form onSubmit={onSubmit}>
            <SubmitButton pending={pending} pendingText="Submitting…" size="sm">
              {status === 'rejected' ? 'Submit again' : 'Submit for verification'}
            </SubmitButton>
          </form>
        )}
      </div>
      {state && (
        <div className="mt-3">
          <FormMessage state={state} />
        </div>
      )}
    </section>
  );
}
