import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, SlidersHorizontal } from 'lucide-react';
import { OpportunityCard } from '@/components/opportunity';
import { EmptyState, PageHeader, Tabs, TypeIcon, btn } from '@/components/ui';
import { APPEARANCE_MODES, ENGAGEMENT, PRACTICE_AREAS, US_STATES, isEngagementType } from '@/lib/constants';
import { countOpenByType, listOpportunities, type OpportunityFilters } from '@/lib/data';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Find work' };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const type = one(sp.type);
  const filters: OpportunityFilters = {
    type: isEngagementType(type) ? type : undefined,
    state: US_STATES.some(([c]) => c === one(sp.state)) ? one(sp.state) : undefined,
    area: (PRACTICE_AREAS as readonly string[]).includes(one(sp.area)) ? one(sp.area) : undefined,
    mode: one(sp.mode) in APPEARANCE_MODES ? one(sp.mode) : undefined,
    q: one(sp.q).trim().slice(0, 100) || undefined,
    sort: (['newest', 'soonest', 'pay'] as const).find((s) => s === one(sp.sort)) ?? 'newest',
  };
  const [rows, counts] = await Promise.all([listOpportunities(u.id, filters), countOpenByType(u.id)]);

  const hrefFor = (t?: string) => {
    const q = new URLSearchParams();
    if (t) q.set('type', t);
    for (const k of ['state', 'area', 'q', 'sort'] as const) if (filters[k]) q.set(k, String(filters[k]));
    const s = q.toString();
    return `/opportunities${s ? `?${s}` : ''}`;
  };
  const filtered = Boolean(filters.state || filters.area || filters.mode || filters.q);

  return (
    <>
      <PageHeader
        title="Find work"
        subtitle="Hearings to cover, projects to take on, and ongoing work from attorneys who need help."
        actions={
          <Link href="/profile" className={btn('secondary', 'sm')}>
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden /> Tune my profile
          </Link>
        }
      />

      <Tabs
        active={filters.type ?? 'all'}
        tabs={[
          { key: 'all', label: 'All', href: hrefFor(), count: counts.all ?? 0 },
          ...(['hearing', 'project', 'hourly', 'subscription'] as const).map((t) => ({
            key: t,
            href: hrefFor(t),
            count: counts[t] ?? 0,
            label: (
              <span className="inline-flex items-center gap-1.5">
                <TypeIcon type={t} className="h-4 w-4" />
                {t === 'hearing' ? 'Hearing coverage' : t === 'project' ? 'Projects' : t === 'hourly' ? 'Hourly' : 'Subscriptions'}
              </span>
            ),
          })),
        ]}
      />

      <form method="get" className="mt-5 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_150px_190px_150px_auto]">
        {filters.type && <input type="hidden" name="type" value={filters.type} />}
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input name="q" defaultValue={filters.q} placeholder="Search by keyword, court, county…" className="input pl-9" />
        </label>
        <label>
          <span className="sr-only">State</span>
          <select name="state" defaultValue={filters.state ?? ''} className="input">
            <option value="">All states</option>
            {US_STATES.map(([c, n]) => (
              <option key={c} value={c}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Practice area</span>
          <select name="area" defaultValue={filters.area ?? ''} className="input">
            <option value="">All practice areas</option>
            {PRACTICE_AREAS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <select name="sort" defaultValue={filters.sort} className="input">
            <option value="newest">Newest</option>
            <option value="soonest">Soonest date</option>
            <option value="pay">Highest pay</option>
          </select>
        </label>
        <button type="submit" className={btn('dark', 'md')}>Apply</button>
      </form>

      <div className="mt-5 flex items-center justify-between text-sm text-slate-500">
        <span>
          {rows.length} {rows.length === 1 ? 'opportunity' : 'opportunities'}
          {filters.type && <> in {ENGAGEMENT[filters.type].label.toLowerCase()}</>}
        </span>
        {filtered && (
          <Link href={filters.type ? `/opportunities?type=${filters.type}` : '/opportunities'} className="font-medium text-indigo-600 hover:text-indigo-500">
            Clear filters
          </Link>
        )}
      </div>

      <div className="mt-3 space-y-3">
        {rows.length === 0 ? (
          <EmptyState
            icon={Search}
            title={filtered ? 'Nothing matches those filters' : 'No open opportunities right now'}
            body={
              filtered
                ? 'Try a neighboring state or a broader practice area.'
                : 'New hearings and projects are posted all the time. Fill out your profile so posters can find you, too.'
            }
            action={
              <Link href={filtered ? '/opportunities' : '/profile'} className={btn('secondary', 'sm')}>
                {filtered ? 'Clear filters' : 'Complete your profile'}
              </Link>
            }
          />
        ) : (
          rows.map((r) => <OpportunityCard key={r.p.id} project={r.p} poster={r.poster} myStatus={r.myStatus} pending={r.pending} />)
        )}
      </div>
    </>
  );
}
