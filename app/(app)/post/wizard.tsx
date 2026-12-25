'use client';

import { useState, useRef } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Check, Lock, Zap } from 'lucide-react';
import { createOpportunity } from '@/app/actions';
import { FormMessage, SubmitButton, useFormAction } from '@/components/forms';
import { TYPE_STYLE, btn, cn } from '@/components/ui';
import {
  APPEARANCE_MODES,
  ENGAGEMENT,
  HEARING_TYPES,
  PRACTICE_AREAS,
  TASK_TYPES,
  TIME_ZONES,
  US_STATES,
  stateName,
  type EngagementType,
} from '@/lib/constants';
import { appearanceLabel, formatDay, formatTime, money } from '@/lib/format';

const EXAMPLES: Record<EngagementType, string> = {
  hearing: 'SSA ALJ hearings, status conferences, motion calendars, depositions',
  project: 'An MSJ opposition, a research memo, a set of discovery responses',
  hourly: 'Case work that’s hard to scope: litigation support, document review',
  subscription: '20 hours a month of overflow help from the same attorney',
};

const STEPS = ['Type', 'Details', 'Compensation', 'Review'];

function Field({ label, htmlFor, hint, optional, children, className }: {
  label: string;
  htmlFor: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label">
        {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
      </label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

function Money({ name, id, required, suffix, placeholder }: { name: string; id: string; required?: boolean; suffix?: string; placeholder?: string }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
      <input id={id} name={name} inputMode="decimal" pattern="[0-9,]*(\.[0-9]{1,2})?" required={required} placeholder={placeholder} className={cn('input pl-7', suffix && 'pr-12')} />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{suffix}</span>}
    </div>
  );
}

export function PostWizard({
  initialType,
  defaultState,
  feePercent,
}: {
  initialType: EngagementType | null;
  defaultState: string;
  feePercent: number;
}) {
  const [type, setType] = useState<EngagementType | null>(initialType);
  const [step, setStep] = useState(initialType ? 1 : 0);
  const [summary, setSummary] = useState<Record<string, string>>({});
  const { state, pending, onSubmit, ref: formRef } = useFormAction(createOpportunity);
  const stepRefs = useRef<(HTMLFieldSetElement | null)[]>([]);
  const today = new Date().toISOString().slice(0, 10);

  function next() {
    const fs = stepRefs.current[step];
    if (fs) {
      for (const el of fs.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea')) {
        if (!el.checkValidity()) {
          el.reportValidity();
          return;
        }
      }
    }
    if (step === 2 && formRef.current) {
      const fd = new FormData(formRef.current);
      setSummary(Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)])));
    }
    setStep((s) => Math.min(s + 1, 3));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const meta = type ? ENGAGEMENT[type] : null;
  const isHearing = type === 'hearing';

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Post work</h1>
        <p className="mt-1 text-sm text-slate-500">Get coverage or help from a licensed attorney, usually within hours.</p>
        <ol className="mt-6 flex items-center gap-2 text-xs font-medium">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold',
                  i < step ? 'bg-indigo-600 text-white' : i === step ? 'bg-indigo-100 text-indigo-700 ring-2 ring-indigo-600' : 'bg-slate-200 text-slate-500',
                )}
              >
                {i < step ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
              <span className={i === step ? 'text-slate-900' : 'text-slate-500'}>{label}</span>
              {i < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-slate-300 sm:w-10" aria-hidden />}
            </li>
          ))}
        </ol>
      </div>

      {/* Step 0: type */}
      {step === 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(ENGAGEMENT) as EngagementType[]).map((t) => {
            const s = TYPE_STYLE[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setStep(1);
                }}
                className={cn(
                  'group flex flex-col rounded-xl border bg-white p-5 text-left shadow-xs transition hover:shadow-md',
                  type === t ? `border-transparent ring-2 ${s.ring}` : 'border-slate-200 hover:border-slate-300',
                )}
              >
                <span className={cn('mb-4 flex h-10 w-10 items-center justify-center rounded-lg', s.soft, s.text)}>
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-base font-semibold text-slate-900">{ENGAGEMENT[t].label}</span>
                <span className="mt-1 text-sm text-slate-600">{ENGAGEMENT[t].blurb}</span>
                <span className="mt-3 text-xs text-slate-400">e.g. {EXAMPLES[t]}</span>
                <span className={cn('mt-4 inline-flex items-center gap-1 text-sm font-semibold', s.text)}>
                  Choose <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {type && meta && (
        <form key={type} ref={formRef} onSubmit={onSubmit} className={cn(step === 0 && 'hidden')}>
          <input type="hidden" name="engagementType" value={type} />

          {/* Step 1: details */}
          <fieldset ref={(el) => { stepRefs.current[1] = el; }} className={cn('space-y-6', step !== 1 && 'hidden')}>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">{isHearing ? 'The hearing' : 'The work'}</h2>
                <button type="button" onClick={() => setStep(0)} className="text-xs font-medium text-indigo-600 hover:text-indigo-500">
                  Change type ({meta.short})
                </button>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={isHearing ? 'Hearing type' : 'Type of work'} htmlFor="projectType">
                  <select id="projectType" name="projectType" required defaultValue="" className="input">
                    <option value="" disabled>Choose…</option>
                    {(isHearing ? HEARING_TYPES : TASK_TYPES).map((x) => (
                      <option key={x} value={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Practice area" htmlFor="practiceArea">
                  <select id="practiceArea" name="practiceArea" required defaultValue="" className="input">
                    <option value="" disabled>Choose…</option>
                    {PRACTICE_AREAS.map((x) => (
                      <option key={x} value={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Title" htmlFor="title" className="sm:col-span-2">
                  <input
                    id="title"
                    name="title"
                    required
                    minLength={5}
                    maxLength={140}
                    className="input"
                    placeholder={
                      isHearing
                        ? 'Video ALJ hearing coverage, Chicago ODAR'
                        : type === 'subscription'
                          ? 'Ongoing PI litigation support, 20 hrs/month'
                          : 'Draft opposition to motion for summary judgment'
                    }
                  />
                </Field>

                {isHearing ? (
                  <>
                    <Field label="State" htmlFor="state">
                      <select id="state" name="state" required defaultValue={defaultState} className="input">
                        <option value="" disabled>Choose…</option>
                        {US_STATES.map(([c, n]) => (
                          <option key={c} value={c}>{n}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="County / city" htmlFor="county">
                      <input id="county" name="county" required className="input" placeholder="Cook County" />
                    </Field>
                    <Field label="Court or agency" htmlFor="courtName" className="sm:col-span-2" optional>
                      <input id="courtName" name="courtName" className="input" placeholder="SSA Office of Hearings Operations, Chicago" />
                    </Field>
                    <div className="grid gap-5 sm:col-span-2 sm:grid-cols-[1fr_1fr_110px]">
                      <Field label="Date" htmlFor="hearingDate">
                        <input id="hearingDate" name="hearingDate" type="date" min={today} required className="input" />
                      </Field>
                      <Field label="Time" htmlFor="hearingTime">
                        <input id="hearingTime" name="hearingTime" type="time" required className="input" />
                      </Field>
                      <Field label="Zone" htmlFor="timeZone">
                        <select id="timeZone" name="timeZone" required defaultValue="ET" className="input">
                          {TIME_ZONES.map((z) => (
                            <option key={z} value={z}>{z}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <fieldset className="sm:col-span-2">
                      <legend className="label">Appearance</legend>
                      <div className="grid grid-cols-3 gap-2">
                        {Object.entries(APPEARANCE_MODES).map(([k, v], i) => (
                          <label key={k} className="cursor-pointer">
                            <input type="radio" name="appearanceMode" value={k} required defaultChecked={i === 0} className="peer sr-only" />
                            <span className="block rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-600 transition peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-checked:text-indigo-700 peer-focus-visible:ring-4 peer-focus-visible:ring-indigo-500/20">
                              {v}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </>
                ) : (
                  <>
                    <Field label="Jurisdiction" htmlFor="state" optional hint="Leave blank if any licensed attorney can do it.">
                      <select id="state" name="state" defaultValue={defaultState} className="input">
                        <option value="">Any state</option>
                        {US_STATES.map(([c, n]) => (
                          <option key={c} value={c}>{n}</option>
                        ))}
                      </select>
                    </Field>
                    {type === 'subscription' ? (
                      <Field label="Start date" htmlFor="startDate" optional>
                        <input id="startDate" name="startDate" type="date" min={today} className="input" />
                      </Field>
                    ) : (
                      <Field label={type === 'hourly' ? 'Target date' : 'Due date'} htmlFor="deadline" optional>
                        <input id="deadline" name="deadline" type="date" min={today} className="input" />
                      </Field>
                    )}
                  </>
                )}

                <Field
                  label={isHearing ? 'What the covering attorney needs to do' : 'Description'}
                  htmlFor="description"
                  className="sm:col-span-2"
                  hint="Visible to every attorney browsing. Leave client-identifying details for the confidential section below."
                >
                  <textarea
                    id="description"
                    name="description"
                    required
                    minLength={20}
                    rows={6}
                    className="input"
                    placeholder={
                      isHearing
                        ? 'Claimant is 52 with lumbar DDD and depression. Brief is filed; need someone to handle testimony and cross the VE…'
                        : 'Background, what you need drafted or done, the deliverable, and any style requirements…'
                    }
                  />
                </Field>
              </div>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-6">
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Lock className="h-4 w-4 text-indigo-600" aria-hidden /> Confidential details
              </div>
              <p className="mb-4 text-sm text-slate-600">Only revealed to the attorney you hire: client name, case number, file links, contact info.</p>
              <textarea
                id="confidentialDetails"
                name="confidentialDetails"
                rows={4}
                className="input"
                aria-label="Confidential details"
                placeholder={'Client: Jane Doe\nCase no. 24-CV-1234\nFile: https://…'}
              />
            </div>
          </fieldset>

          {/* Step 2: compensation */}
          <fieldset ref={(el) => { stepRefs.current[2] = el; }} className={cn('space-y-6', step !== 2 && 'hidden')}>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-1 text-base font-semibold text-slate-900">Compensation</h2>
              <p className="mb-5 text-sm text-slate-500">
                {feePercent > 0
                  ? `The attorney receives the full amount you set. A ${feePercent}% LexBridge service fee is added when you pay.`
                  : 'The attorney receives the full amount you set.'}
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                {type === 'hearing' && (
                  <>
                    <Field label="Fee for this appearance" htmlFor="budget" hint="Paid to the covering attorney when you approve their report.">
                      <Money id="budget" name="budget" required placeholder="150" />
                    </Field>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-4 sm:col-span-2">
                      <input type="checkbox" name="instantBook" defaultChecked className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600" />
                      <span>
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                          <Zap className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden /> Instant book
                        </span>
                        <span className="mt-0.5 block text-sm text-slate-600">
                          The first attorney who claims it at your fee is hired automatically. Best for hearings in the next few days. Turn
                          it off to review proposals first.
                        </span>
                      </span>
                    </label>
                  </>
                )}
                {type === 'project' && (
                  <Field label="Flat fee" htmlFor="budget" optional hint="Leave blank to let attorneys propose a price.">
                    <Money id="budget" name="budget" placeholder="750" />
                  </Field>
                )}
                {type === 'hourly' && (
                  <>
                    <Field label="Hourly rate" htmlFor="budget" optional hint="Leave blank to let attorneys propose a rate.">
                      <Money id="budget" name="budget" suffix="/hr" placeholder="95" />
                    </Field>
                    <Field label="Estimated hours" htmlFor="estimatedHours" optional>
                      <input id="estimatedHours" name="estimatedHours" inputMode="numeric" pattern="[0-9]*" className="input" placeholder="25" />
                    </Field>
                  </>
                )}
                {type === 'subscription' && (
                  <>
                    <Field label="Monthly fee" htmlFor="budget">
                      <Money id="budget" name="budget" required suffix="/mo" placeholder="2,000" />
                    </Field>
                    <Field label="Hours included per month" htmlFor="hoursPerMonth">
                      <input id="hoursPerMonth" name="hoursPerMonth" inputMode="numeric" pattern="[0-9]*" required className="input" placeholder="20" />
                    </Field>
                    <Field label="Term" htmlFor="termMonths" optional hint="In months. Leave blank for ongoing, month to month.">
                      <input id="termMonths" name="termMonths" inputMode="numeric" pattern="[0-9]*" className="input" placeholder="6" />
                    </Field>
                  </>
                )}
                <Field label="Requirements" htmlFor="notes" optional className="sm:col-span-2" hint="Years of experience, tools, turnaround or communication expectations.">
                  <textarea id="notes" name="notes" rows={3} className="input" />
                </Field>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-4 sm:col-span-2">
                  <input type="checkbox" name="verifiedOnly" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600" />
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <BadgeCheck className="h-4 w-4 text-indigo-600" aria-hidden /> Bar-verified attorneys only
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600">
                      Only attorneys whose bar admission LexBridge has checked can apply{isHearing ? ' or claim it' : ''}. Fewer applicants, more assurance.
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </fieldset>

          {/* Step 3: review */}
          {step === 3 && (
            <div className="space-y-4">
              <FormMessage state={state} />
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-100 px-6 py-4">
                  <div className={cn('mb-1 text-xs font-semibold', TYPE_STYLE[type].text)}>{meta.label}</div>
                  <div className="text-lg font-semibold text-slate-900">{summary.title}</div>
                  <div className="text-sm text-slate-500">
                    {summary.projectType} · {summary.practiceArea}
                  </div>
                </div>
                <dl className="grid gap-4 px-6 py-5 text-sm sm:grid-cols-2">
                  {isHearing && (
                    <>
                      <Summary label="When">
                        {formatDay(summary.hearingDate, 'long')} · {formatTime(summary.hearingTime, summary.timeZone)}
                      </Summary>
                      <Summary label="Where">
                        {[summary.county, stateName(summary.state)].filter(Boolean).join(', ')} · {appearanceLabel(summary.appearanceMode)}
                      </Summary>
                      {summary.courtName && <Summary label="Court / agency">{summary.courtName}</Summary>}
                      <Summary label="Fee">
                        {money(summary.budget?.replace(/,/g, ''))} per appearance{summary.instantBook ? ' · instant book on' : ''}
                      </Summary>
                    </>
                  )}
                  {!isHearing && (
                    <>
                      <Summary label="Jurisdiction">{stateName(summary.state) || 'Any state'}</Summary>
                      {type === 'subscription' ? (
                        <>
                          <Summary label="Monthly">
                            {money(summary.budget?.replace(/,/g, ''))}/mo for {summary.hoursPerMonth} hrs
                          </Summary>
                          <Summary label="Term">{summary.termMonths ? `${summary.termMonths} months` : 'Ongoing'}</Summary>
                          {summary.startDate && <Summary label="Starts">{formatDay(summary.startDate, 'long')}</Summary>}
                        </>
                      ) : (
                        <>
                          <Summary label={type === 'hourly' ? 'Rate' : 'Fee'}>
                            {summary.budget
                              ? `${money(summary.budget.replace(/,/g, ''))}${type === 'hourly' ? '/hr' : ' flat'}`
                              : 'Open to proposals'}
                            {type === 'hourly' && summary.estimatedHours ? ` · ~${summary.estimatedHours} hrs` : ''}
                          </Summary>
                          <Summary label={type === 'hourly' ? 'Target date' : 'Due'}>
                            {summary.deadline ? formatDay(summary.deadline, 'long') : 'Flexible'}
                          </Summary>
                        </>
                      )}
                    </>
                  )}
                  <Summary label="Description" wide>
                    <span className="whitespace-pre-wrap font-normal text-slate-700">{summary.description}</span>
                  </Summary>
                  <Summary label="Who can apply">{summary.verifiedOnly ? 'Bar-verified attorneys only' : 'Any attorney'}</Summary>
                  {summary.confidentialDetails && (
                    <Summary label="Confidential (revealed on hire)" wide>
                      <span className="whitespace-pre-wrap font-normal text-slate-700">{summary.confidentialDetails}</span>
                    </Summary>
                  )}
                </dl>
              </div>
            </div>
          )}

          {/* Nav */}
          {step > 0 && (
            <div className="mt-6 flex items-center justify-between">
              <button type="button" onClick={() => setStep((s) => s - 1)} className={btn('ghost')}>
                <ArrowLeft className="h-4 w-4" aria-hidden /> Back
              </button>
              {step < 3 ? (
                <button type="button" onClick={next} className={btn('primary')}>
                  Continue <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              ) : (
                <SubmitButton size="lg" pending={pending} pendingText="Posting…">
                  Post {isHearing ? 'hearing' : 'opportunity'}
                </SubmitButton>
              )}
            </div>
          )}
        </form>
      )}
    </div>
  );
}

function Summary({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{children}</dd>
    </div>
  );
}
