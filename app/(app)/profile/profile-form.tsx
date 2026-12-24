'use client';

import { useState } from 'react';
import { updateProfile } from '@/app/actions';
import { FormMessage, SubmitButton, useFormAction } from '@/components/forms';
import { cn } from '@/components/ui';
import { PRACTICE_AREAS, US_STATES } from '@/lib/constants';

type Initial = {
  firstName: string;
  lastName: string;
  headline: string;
  firmName: string;
  city: string;
  phone: string;
  barState: string;
  barNumber: string;
  barAdmissions: string[];
  practiceAreas: string[];
  yearsExperience: string;
  lawSchool: string;
  hourlyRate: string;
  bio: string;
  coversHearings: boolean;
  hearingStates: string[];
  role: 'hiring' | 'freelance';
  emailNotifications: boolean;
  emailEnabled: boolean;
};

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-100 px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
      </div>
      <div className="grid gap-5 px-6 py-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function ChipGroup({ name, options, selected, label }: { name: string; options: readonly (readonly [string, string])[]; selected: string[]; label: string }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([value, text]) => (
          <label key={value} className="cursor-pointer">
            <input type="checkbox" name={name} value={value} defaultChecked={selected.includes(value)} className="peer sr-only" />
            <span className="inline-block rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-checked:text-indigo-700 peer-focus-visible:ring-4 peer-focus-visible:ring-indigo-500/20">
              {text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ProfileForm({ initial }: { initial: Initial }) {
  const { state, pending, onSubmit } = useFormAction(updateProfile);
  const [covers, setCovers] = useState(initial.coversHearings);
  const stateCodes = US_STATES.map(([c]) => [c, c] as const);

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Section title="Basics">
        <div>
          <label htmlFor="firstName" className="label">First name</label>
          <input id="firstName" name="firstName" required defaultValue={initial.firstName} className="input" />
        </div>
        <div>
          <label htmlFor="lastName" className="label">Last name</label>
          <input id="lastName" name="lastName" required defaultValue={initial.lastName} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="headline" className="label">Headline</label>
          <input id="headline" name="headline" maxLength={140} defaultValue={initial.headline} className="input" placeholder="SSDI & workers' comp attorney · covers Chicago-area hearings" />
        </div>
        <div>
          <label htmlFor="firmName" className="label">Firm</label>
          <input id="firmName" name="firmName" defaultValue={initial.firmName} className="input" />
        </div>
        <div>
          <label htmlFor="city" className="label">City</label>
          <input id="city" name="city" defaultValue={initial.city} className="input" placeholder="Chicago" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone <span className="font-normal text-slate-400">(private)</span></label>
          <input id="phone" name="phone" type="tel" defaultValue={initial.phone} className="input" />
        </div>
        <fieldset>
          <legend className="label">Dashboard opens to</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['hiring', 'freelance'] as const).map((r) => (
              <label key={r} className="cursor-pointer">
                <input type="radio" name="role" value={r} defaultChecked={initial.role === r} className="peer sr-only" />
                <span className="block rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-600 peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-checked:text-indigo-700">
                  {r === 'hiring' ? 'Hiring' : 'Working'}
                </span>
              </label>
            ))}
          </div>
          <p className="hint">Choosing Working also lists you in the attorney directory.</p>
        </fieldset>
      </Section>

      <Section title="Licensure" sub="Posters filter on these. Bar verification is reviewed by the LexBridge team.">
        <div>
          <label htmlFor="barState" className="label">Primary bar admission</label>
          <select id="barState" name="barState" defaultValue={initial.barState} className="input">
            <option value="">Choose…</option>
            {US_STATES.map(([c, n]) => (
              <option key={c} value={c}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="barNumber" className="label">Bar number</label>
          <input id="barNumber" name="barNumber" defaultValue={initial.barNumber} className="input" />
        </div>
        <ChipGroup name="barAdmissions" label="Other admissions" options={stateCodes} selected={initial.barAdmissions} />
      </Section>

      <Section title="Practice">
        <ChipGroup name="practiceAreas" label="Practice areas" options={PRACTICE_AREAS.map((a) => [a, a] as const)} selected={initial.practiceAreas} />
        <div>
          <label htmlFor="yearsExperience" className="label">Years in practice</label>
          <input id="yearsExperience" name="yearsExperience" inputMode="numeric" defaultValue={initial.yearsExperience} className="input" />
        </div>
        <div>
          <label htmlFor="hourlyRate" className="label">Typical hourly rate</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
            <input id="hourlyRate" name="hourlyRate" inputMode="decimal" defaultValue={initial.hourlyRate} className="input pl-7" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lawSchool" className="label">Law school</label>
          <input id="lawSchool" name="lawSchool" defaultValue={initial.lawSchool} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="bio" className="label">Bio</label>
          <textarea id="bio" name="bio" rows={5} defaultValue={initial.bio} className="input" placeholder="Courts you appear in, the kinds of matters you handle, how you like to work…" />
        </div>
      </Section>

      <Section title="Hearing coverage" sub="Get matched to appearances in these states.">
        <label className="flex items-center gap-3 sm:col-span-2">
          <input
            type="checkbox"
            name="coversHearings"
            checked={covers}
            onChange={(e) => setCovers(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          <span className="text-sm font-medium text-slate-800">I&rsquo;m available to cover hearings and appearances</span>
        </label>
        <div className={cn('sm:col-span-2', !covers && 'hidden')}>
          <ChipGroup name="hearingStates" label="States where you can appear" options={stateCodes} selected={initial.hearingStates} />
        </div>
      </Section>

      <div id="notifications" className="scroll-mt-6">
        <Section title="Notifications" sub="Everything also appears under Notifications in the sidebar.">
          <label className="flex items-start gap-3 sm:col-span-2">
            <input
              type="checkbox"
              name="emailNotifications"
              defaultChecked={initial.emailNotifications}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>
              <span className="block text-sm font-medium text-slate-800">Email me about activity on my work</span>
              <span className="block text-xs text-slate-500">
                New proposals, hires, messages, deliveries, payments and hearing reminders. Routine updates like logged time stay in the app.
                {!initial.emailEnabled && ' Email delivery isn’t switched on for this site yet.'}
              </span>
            </span>
          </label>
        </Section>
      </div>

      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50/95 px-1 py-4 backdrop-blur">
        <div className="flex-1"><FormMessage state={state} /></div>
        <SubmitButton pending={pending} pendingText="Saving…">Save profile</SubmitButton>
      </div>
    </form>
  );
}
