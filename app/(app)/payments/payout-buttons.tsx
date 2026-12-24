'use client';

import { ExternalLink } from 'lucide-react';
import { openPayoutDashboard, startPayouts } from '@/app/payment-actions';
import { FormMessage, SubmitButton, useFormAction } from '@/components/forms';

export function PayoutButton({ mode }: { mode: 'start' | 'continue' | 'dashboard' }) {
  const { state, pending, onSubmit } = useFormAction(mode === 'dashboard' ? openPayoutDashboard : startPayouts);
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <SubmitButton pending={pending} pendingText="Opening Stripe…" variant={mode === 'dashboard' ? 'secondary' : 'primary'} size="sm">
        {mode === 'start' ? 'Set up payouts' : mode === 'continue' ? 'Finish setting up payouts' : 'Open Stripe dashboard'}
        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
      </SubmitButton>
      {state?.error && <FormMessage state={state} />}
    </form>
  );
}
