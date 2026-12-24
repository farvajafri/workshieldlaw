'use client';

import { useState } from 'react';
import { Lock, Star, Zap } from 'lucide-react';
import {
  leaveReview,
  logTime,
  requestRevision,
  submitDelivery,
  submitProposal,
} from '@/app/actions';
import { fundEngagement, payApprovedTime, startMonthlyBilling } from '@/app/payment-actions';
import { Alert, FormMessage, SubmitButton, useFormAction } from '@/components/forms';
import { btn, cn } from '@/components/ui';
import { money } from '@/lib/format';

type ApplyProps = {
  projectId: string;
  type: 'hearing' | 'project' | 'hourly' | 'subscription';
  budget: string | null;
  instantBook: boolean;
  estimatedHours: number | null;
};

function MoneyInput({ name, defaultValue, suffix, id }: { name: string; defaultValue?: string; suffix?: string; id: string }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
      <input id={id} name={name} inputMode="decimal" required defaultValue={defaultValue} className={cn('input pl-7', suffix && 'pr-12')} />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{suffix}</span>}
    </div>
  );
}

export function ApplyPanel({ projectId, type, budget, instantBook, estimatedHours }: ApplyProps) {
  const { state, pending, onSubmit } = useFormAction(submitProposal);
  const [mode, setMode] = useState<'claim' | 'propose'>(type === 'hearing' && instantBook && budget ? 'claim' : 'propose');
  const canClaim = type === 'hearing' && instantBook && Boolean(budget);
  const defaultRate = budget ? String(Number(budget)) : '';

  if (state?.ok) {
    return (
      <Alert tone="success">
        {mode === 'claim'
          ? 'Appearance claimed. You’re hired, and the case details are unlocked below.'
          : 'Proposal sent. You’ll get a message here when the poster responds.'}
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {canClaim && (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          {(['claim', 'propose'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn('rounded-md px-2 py-1.5 transition', mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800')}
            >
              {m === 'claim' ? 'Claim at posted fee' : 'Propose different fee'}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="projectId" value={projectId} />
        <FormMessage state={state} />

        {mode === 'claim' ? (
          <>
            <input type="hidden" name="claim" value="1" />
            <p className="text-sm text-slate-600">
              Instant booking is on. Claim it now and you&rsquo;re hired at <strong className="text-slate-900">{money(budget)}</strong>, no
              waiting on a response.
            </p>
            <div>
              <label htmlFor="coverLetter" className="label">
                Note to the poster <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea id="coverLetter" name="coverLetter" rows={3} className="input" placeholder="I appear in this court regularly…" />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-600">
              <input type="checkbox" required className="mt-0.5 rounded border-slate-300" />
              I&rsquo;m licensed in this jurisdiction, have no conflicts, and can appear at the date and time listed.
            </label>
            <SubmitButton className="w-full" pending={pending} pendingText="Claiming…">
              <Zap className="h-4 w-4 fill-current" aria-hidden /> Claim this appearance
            </SubmitButton>
          </>
        ) : (
          <>
            <div className={cn('grid gap-3', type === 'hourly' && 'grid-cols-2')}>
              <div>
                <label htmlFor="proposedRate" className="label">
                  {type === 'hearing' ? 'Your fee' : type === 'project' ? 'Your flat fee' : type === 'hourly' ? 'Hourly rate' : 'Monthly fee'}
                </label>
                <MoneyInput
                  id="proposedRate"
                  name="proposedRate"
                  defaultValue={defaultRate}
                  suffix={type === 'hourly' ? '/hr' : type === 'subscription' ? '/mo' : undefined}
                />
              </div>
              {type === 'hourly' && (
                <div>
                  <label htmlFor="estimatedHours" className="label">Your estimate</label>
                  <div className="relative">
                    <input id="estimatedHours" name="estimatedHours" inputMode="numeric" defaultValue={estimatedHours ?? ''} className="input pr-12" />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">hrs</span>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label htmlFor="coverLetter" className="label">Why you&rsquo;re a fit</label>
              <textarea
                id="coverLetter"
                name="coverLetter"
                rows={5}
                required
                minLength={20}
                className="input"
                placeholder={
                  type === 'hearing'
                    ? 'Your experience with this court or hearing type, and confirmation you can make the date…'
                    : 'Relevant experience, how you’d approach it, and when you can deliver…'
                }
              />
            </div>
            <SubmitButton className="w-full" pending={pending} pendingText="Sending…">
              Send proposal
            </SubmitButton>
          </>
        )}
      </form>
    </div>
  );
}

export function DeliveryForm({ projectId, isHearing }: { projectId: string; isHearing: boolean }) {
  const { state, pending, onSubmit } = useFormAction(submitDelivery);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="projectId" value={projectId} />
      <FormMessage state={state} />
      <div>
        <label htmlFor="report" className="label">{isHearing ? 'What happened at the hearing?' : 'Delivery note'}</label>
        <textarea
          id="report"
          name="report"
          rows={5}
          required
          className="input"
          placeholder={
            isHearing
              ? 'Outcome, rulings, anything the judge ordered, and follow-ups for the attorney of record…'
              : 'What you’re delivering, where the files are, and anything the attorney should review…'
          }
        />
        {!isHearing && <p className="hint">Share files by link (Drive, Dropbox, your DMS). File uploads aren&rsquo;t built in yet.</p>}
      </div>
      {isHearing && (
        <div className="max-w-xs">
          <label htmlFor="nextDate" className="label">
            Next court date <span className="font-normal text-slate-400">(if set)</span>
          </label>
          <input id="nextDate" name="nextDate" type="date" className="input" />
        </div>
      )}
      <SubmitButton pending={pending} pendingText="Submitting…">{isHearing ? 'Submit appearance report' : 'Deliver work'}</SubmitButton>
    </form>
  );
}

export function RevisionForm({ projectId }: { projectId: string }) {
  const { state, pending, onSubmit } = useFormAction(requestRevision);
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={btn('secondary')}>
        Request changes
      </button>
    );
  return (
    <form onSubmit={onSubmit} className="w-full space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      <FormMessage state={state} />
      <textarea name="note" rows={3} required className="input" placeholder="What needs to change?" aria-label="What needs to change" />
      <div className="flex gap-2">
        <SubmitButton variant="secondary" pending={pending} pendingText="Sending…">Send revision request</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className={btn('ghost')}>Cancel</button>
      </div>
    </form>
  );
}

export function TimeLogForm({ projectId, today }: { projectId: string; today: string }) {
  const { state, pending, onSubmit, ref } = useFormAction(logTime, { resetOnSuccess: true });
  return (
    <form ref={ref} onSubmit={onSubmit} className="grid gap-2 sm:grid-cols-[150px_90px_minmax(0,1fr)_auto] sm:items-end">
      <input type="hidden" name="projectId" value={projectId} />
      <div>
        <label htmlFor="workDate" className="label">Date</label>
        <input id="workDate" name="workDate" type="date" defaultValue={today} required className="input" />
      </div>
      <div>
        <label htmlFor="hours" className="label">Hours</label>
        <input id="hours" name="hours" inputMode="decimal" required placeholder="1.5" className="input" />
      </div>
      <div>
        <label htmlFor="description" className="label">Work performed</label>
        <input id="description" name="description" required placeholder="Drafted opposition to motion to dismiss" className="input" />
      </div>
      <SubmitButton pending={pending} pendingText="Saving…">Log time</SubmitButton>
      {state?.error && <div className="sm:col-span-4"><Alert tone="error">{state.error}</Alert></div>}
    </form>
  );
}

export function ReviewForm({ projectId, revieweeName }: { projectId: string; revieweeName: string }) {
  const { state, pending, onSubmit } = useFormAction(leaveReview);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="rating" value={rating || ''} />
      <FormMessage state={state} />
      <div>
        <span className="label">How was working with {revieweeName}?</span>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i} star${i > 1 ? 's' : ''}`}
              aria-pressed={rating === i}
              onClick={() => setRating(i)}
              onMouseEnter={() => setHover(i)}
              className="rounded p-0.5"
            >
              <Star
                className={cn('h-7 w-7 transition', i <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-300')}
                aria-hidden
              />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="comment" className="label">Review <span className="font-normal text-slate-400">(optional)</span></label>
        <textarea id="comment" name="comment" rows={3} className="input" placeholder="Responsiveness, quality, reliability…" />
      </div>
      <SubmitButton disabled={!rating} pending={pending} pendingText="Posting…">Post review</SubmitButton>
    </form>
  );
}

const PAY_ACTIONS = { fund: fundEngagement, time: payApprovedTime, subscription: startMonthlyBilling };

/** Sends the poster to Stripe Checkout. */
export function PayButton({ projectId, kind, children }: { projectId: string; kind: keyof typeof PAY_ACTIONS; children: React.ReactNode }) {
  const { state, pending, onSubmit } = useFormAction(PAY_ACTIONS[kind]);
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <input type="hidden" name="projectId" value={projectId} />
      <SubmitButton pending={pending} pendingText="Opening checkout…" className="w-full">
        <Lock className="h-3.5 w-3.5" aria-hidden /> {children}
      </SubmitButton>
      {state?.error && <FormMessage state={state} />}
    </form>
  );
}
