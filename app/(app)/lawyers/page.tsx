import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Gavel, Search, Users } from 'lucide-react';
import { Avatar, Chip, EmptyState, PageHeader, Stars, btn } from '@/components/ui';
import { PRACTICE_AREAS, US_STATES } from '@/lib/constants';
import { getReputation, listLawyers } from '@/lib/data';
import { displayName, money, parseList } from '@/lib/format';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Find attorneys' };

export default async function LawyersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const state = US_STATES.some(([c]) => c === sp.state) ? sp.state : undefined;
  const area = (PRACTICE_AREAS as readonly string[]).includes(sp.area ?? '') ? sp.area : undefined;
  const hearings = sp.hearings === '1';
  const verified = sp.verified === '1';
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const lawyers = await listLawyers({ state, area, hearings, verified, q });
  const reps = await getReputation(lawyers.map((l) => l.id));
  const filtered = Boolean(state || area || hearings || verified || q);

  return (
    <>
      <PageHeader title="Find attorneys" subtitle="Licensed attorneys available for coverage, projects and ongoing work." />
      <form method="get" className="mb-5 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_200px_auto_auto_auto] lg:items-center">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Name, city, law school…" className="input pl-9" />
        </label>
        <select name="state" defaultValue={state ?? ''} className="input" aria-label="State">
          <option value="">Any state</option>
          {US_STATES.map(([c, n]) => (
            <option key={c} value={c}>{n}</option>
          ))}
        </select>
        <select name="area" defaultValue={area ?? ''} className="input" aria-label="Practice area">
          <option value="">Any practice area</option>
          {PRACTICE_AREAS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 px-2 text-sm text-slate-700">
          <input type="checkbox" name="hearings" value="1" defaultChecked={hearings} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
          Covers hearings
        </label>
        <label className="flex items-center gap-2 px-2 text-sm text-slate-700">
          <input type="checkbox" name="verified" value="1" defaultChecked={verified} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
          Bar verified
        </label>
        <button type="submit" className={btn('dark')}>Search</button>
      </form>

      {lawyers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={filtered ? 'No attorneys match' : 'No attorneys listed yet'}
          body={filtered ? 'Try a broader search.' : 'Attorneys who sign up to take work appear here.'}
          action={filtered ? <Link href="/lawyers" className={btn('secondary', 'sm')}>Clear filters</Link> : undefined}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {lawyers.map((l) => {
            const rep = reps.get(l.id);
            const areas = parseList(l.practiceAreas);
            const admissions = [l.barState, ...parseList(l.barAdmissions)].filter(Boolean);
            const hearingStates = parseList(l.hearingStates);
            return (
              <Link key={l.id} href={`/lawyers/${l.id}`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-md">
                <div className="flex items-start gap-3">
                  <Avatar person={l} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-semibold text-slate-900 group-hover:text-indigo-700">{displayName(l)}</span>
                      {l.verified ? <BadgeCheck className="h-4 w-4 shrink-0 text-indigo-600" aria-label="Bar verified" /> : null}
                    </div>
                    <div className="truncate text-sm text-slate-600">{l.headline || l.firmName || 'Attorney'}</div>
                    <div className="mt-1"><Stars rating={rep?.rating ?? null} count={rep?.reviews} /></div>
                  </div>
                  {l.hourlyRate && (
                    <div className="text-right">
                      <div className="text-sm font-semibold text-slate-900">{money(l.hourlyRate)}</div>
                      <div className="text-[11px] text-slate-500">per hour</div>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-1">
                  {areas.slice(0, 3).map((a) => <Chip key={a}>{a}</Chip>)}
                  {areas.length > 3 && <Chip>+{areas.length - 3}</Chip>}
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs text-slate-500">
                  {admissions.length > 0 && <span>Licensed: {admissions.join(', ')}</span>}
                  {l.yearsExperience ? <span>{l.yearsExperience} yrs</span> : null}
                  {l.coversHearings && hearingStates.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <Gavel className="h-3.5 w-3.5" aria-hidden /> Covers hearings in {hearingStates.slice(0, 4).join(', ')}
                      {hearingStates.length > 4 ? ` +${hearingStates.length - 4}` : ''}
                    </span>
                  )}
                  {rep?.completed ? <span>{rep.completed} completed</span> : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
