import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Inbox,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { OpportunityRowLink } from '@/components/opportunity';
import { Card, CardHeader, EmptyState, StatusBadge, Stat, TYPE_STYLE, btn, cn, typeOf } from '@/components/ui';
import { ENGAGEMENT, type EngagementType } from '@/lib/constants';
import {
  getReputation,
  listMyEngagements,
  listMyPostings,
  listMyProposals,
  listOpportunities,
  todayISO,
} from '@/lib/data';
import { displayName, formatDay, formatTime, location, parseList, priceParts, rateLabel, relativeDay, timeAgo } from '@/lib/format';
import { requireUser } from '@/lib/session';
import type { User } from '@/lib/schema';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const view = sp.view === 'working' || sp.view === 'hiring' ? sp.view : u.role === 'freelance' ? 'working' : 'hiring';

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back, {u.firstName || displayName(u)}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {view === 'hiring' ? 'Coverage and help you’ve posted.' : 'Your appearances, engagements and new work.'}
          </p>
        </div>
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 text-sm font-medium" role="tablist" aria-label="Dashboard view">
          {(['hiring', 'working'] as const).map((v) => (
            <Link
              key={v}
              href={`/dashboard?view=${v}`}
              role="tab"
              aria-selected={view === v}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition',
                view === v ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {v === 'hiring' ? <ClipboardList className="h-4 w-4" aria-hidden /> : <Briefcase className="h-4 w-4" aria-hidden />}
              {v === 'hiring' ? 'Hiring' : 'Working'}
            </Link>
          ))}
        </div>
      </div>

      {sp.welcome && <Welcome view={view} />}
      {view === 'hiring' ? <HiringView me={u} /> : <WorkingView me={u} />}
    </>
  );
}

function Welcome({ view }: { view: 'hiring' | 'working' }) {
  return (
    <div className="mb-6 overflow-hidden rounded-xl bg-slate-900 p-6 text-white">
      <div className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
        <Sparkles className="h-4 w-4" aria-hidden /> You&rsquo;re in
      </div>
      <p className="mt-2 max-w-2xl text-lg font-medium">
        {view === 'hiring'
          ? 'Post your first hearing or project. Instant-book hearings can be covered within the hour.'
          : 'Finish your profile so posters can see your admissions and practice areas. Then browse open work.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/post" className={btn('primary', 'sm')}>Post work</Link>
        <Link href="/profile" className="inline-flex items-center rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20">
          Complete profile
        </Link>
        <Link href="/opportunities" className="inline-flex items-center rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20">
          Browse work
        </Link>
      </div>
    </div>
  );
}

async function HiringView({ me }: { me: User }) {
  const rows = await listMyPostings(me.id);
  const today = todayISO();
  const open = rows.filter((r) => r.p.status === 'open');
  const active = rows.filter((r) => ['in_progress', 'matched', 'delivered'].includes(r.p.status ?? ''));
  const pendingTotal = open.reduce((s, r) => s + r.pending, 0);
  const hearings = active
    .filter((r) => r.p.engagementType === 'hearing' && (r.p.hearingDate ?? '') >= today)
    .sort((a, b) => `${a.p.hearingDate}${a.p.hearingTime}`.localeCompare(`${b.p.hearingDate}${b.p.hearingTime}`));

  const attention = [
    ...rows
      .filter((r) => r.p.status === 'delivered')
      .map((r) => ({ r, label: r.p.engagementType === 'hearing' ? 'Appearance report ready to approve' : 'Work delivered, ready for review', tone: 'amber' })),
    ...open.filter((r) => r.pending > 0).map((r) => ({ r, label: `${r.pending} proposal${r.pending === 1 ? '' : 's'} to review`, tone: 'indigo' })),
    ...rows
      .filter((r) => r.timeToReview > 0)
      .map((r) => ({ r, label: `${r.timeToReview} time entr${r.timeToReview === 1 ? 'y' : 'ies'} to approve`, tone: 'emerald' })),
  ];

  if (rows.length === 0) {
    return (
      <div className="space-y-6">
        <QuickPost />
        <EmptyState
          icon={ClipboardList}
          title="You haven’t posted anything yet"
          body="Post a hearing that needs coverage or a project you need help with. Attorneys in that jurisdiction see it right away."
          action={<Link href="/post" className={btn('primary', 'sm')}><Plus className="h-4 w-4" aria-hidden /> Post work</Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open postings" value={open.length} href="/postings?tab=open" />
        <Stat label="Proposals to review" value={pendingTotal} tone={pendingTotal ? 'indigo' : 'slate'} href="/postings?tab=open" />
        <Stat label="Active engagements" value={active.length} href="/postings?tab=active" />
        <Stat label="Upcoming hearings" value={hearings.length} tone={hearings.length ? 'amber' : 'slate'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Needs your attention" />
            {attention.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-6 text-sm text-slate-500">
                <CircleCheck className="h-5 w-5 text-green-500" aria-hidden /> You&rsquo;re all caught up.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {attention.map(({ r, label, tone }, i) => (
                  <OpportunityRowLink
                    key={`${r.p.id}-${i}`}
                    project={r.p}
                    meta={<span className={cn('font-medium', { amber: 'text-amber-700', indigo: 'text-indigo-700', emerald: 'text-emerald-700' }[tone])}>{label}</span>}
                    right={<ArrowRight className="h-4 w-4 text-slate-400" aria-hidden />}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Recent postings" action={<Link href="/postings" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">View all</Link>} />
            <div className="divide-y divide-slate-100">
              {rows.slice(0, 6).map((r) => (
                <OpportunityRowLink
                  key={r.p.id}
                  project={r.p}
                  meta={
                    <>
                      <span>{ENGAGEMENT[typeOf(r.p.engagementType)].short}</span>
                      <span aria-hidden>·</span>
                      <span>{r.hired ? `Hired ${displayName(r.hired)}` : r.p.status === 'open' ? `${r.pending} proposal${r.pending === 1 ? '' : 's'}` : timeAgo(r.p.updatedAt)}</span>
                    </>
                  }
                  right={<StatusBadge status={r.p.status} />}
                />
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Upcoming hearings" sub="Covered appearances on your cases" />
            {hearings.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">No covered hearings coming up.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {hearings.slice(0, 5).map((r) => (
                  <li key={r.p.id}>
                    <Link href={`/opportunities/${r.p.id}`} className="block px-5 py-3 hover:bg-slate-50">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-700">{relativeDay(r.p.hearingDate)}</span>
                        <span className="text-slate-500">{formatTime(r.p.hearingTime, r.p.timeZone)}</span>
                      </div>
                      <div className="mt-0.5 truncate text-sm font-medium text-slate-900">{r.p.title}</div>
                      <div className="truncate text-xs text-slate-500">
                        {r.hired ? displayName(r.hired) : '—'} · {location(r.p)}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <QuickPost compact />
        </div>
      </div>
    </div>
  );
}

function QuickPost({ compact }: { compact?: boolean }) {
  const types = Object.keys(ENGAGEMENT) as EngagementType[];
  return (
    <Card className={compact ? '' : 'p-1'}>
      {compact && <CardHeader title="Post something new" />}
      <div className={cn('grid gap-1 p-2', compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-4')}>
        {types.map((t) => {
          const s = TYPE_STYLE[t];
          return (
            <Link key={t} href={`/post?type=${t}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-slate-50">
              <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', s.soft, s.text)}>
                <s.icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-sm font-medium text-slate-800">{ENGAGEMENT[t].label}</span>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

async function WorkingView({ me }: { me: User }) {
  const states = [me.barState, ...parseList(me.barAdmissions), ...parseList(me.hearingStates)].filter(Boolean) as string[];
  const areas = parseList(me.practiceAreas);
  const [engagements, proposals, recommended, reps] = await Promise.all([
    listMyEngagements(me.id),
    listMyProposals(me.id),
    listOpportunities(me.id, { states, areas, notAppliedOnly: true, sort: 'newest' }, 6),
    getReputation([me.id]),
  ]);
  const today = todayISO();
  const active = engagements.filter((r) => ['in_progress', 'matched', 'delivered'].includes(r.p.status ?? ''));
  const appearances = active
    .filter((r) => r.p.engagementType === 'hearing' && (r.p.hearingDate ?? '') >= today)
    .sort((a, b) => `${a.p.hearingDate}${a.p.hearingTime}`.localeCompare(`${b.p.hearingDate}${b.p.hearingTime}`));
  const pending = proposals.filter((r) => r.a.status === 'pending');
  const rep = reps.get(me.id);

  const checklist = [
    { done: Boolean(me.barState), label: 'Add your bar admission' },
    { done: areas.length > 0, label: 'Choose practice areas' },
    { done: Boolean(me.headline && me.bio), label: 'Write a headline and bio' },
    { done: Boolean(me.coversHearings && parseList(me.hearingStates).length), label: 'Set where you cover hearings' },
  ];
  const profileDone = checklist.every((c) => c.done);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Upcoming appearances" value={appearances.length} tone={appearances.length ? 'amber' : 'slate'} />
        <Stat label="Active engagements" value={active.length} href="/work" />
        <Stat label="Proposals pending" value={pending.length} href="/work?tab=proposals" />
        <Stat
          label="Your rating"
          value={rep?.rating ? rep.rating.toFixed(1) : '—'}
          hint={rep?.completed ? `${rep.completed} completed` : 'No completed work yet'}
          href={`/lawyers/${me.id}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Upcoming appearances" />
            {appearances.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-6 text-sm text-slate-500">
                <CalendarDays className="h-5 w-5 text-slate-400" aria-hidden />
                No hearings on your calendar.{' '}
                <Link href="/opportunities?type=hearing" className="font-medium text-indigo-600 hover:text-indigo-500">Find coverage work</Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {appearances.map((r) => (
                  <li key={r.p.id}>
                    <Link href={`/opportunities/${r.p.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                      <div className="w-16 shrink-0 rounded-lg bg-amber-50 py-1.5 text-center">
                        <div className="text-[11px] font-semibold uppercase text-amber-700">{formatDay(r.p.hearingDate).split(',')[0]}</div>
                        <div className="text-xs font-semibold text-slate-900">{formatTime(r.p.hearingTime)}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-900">{r.p.title}</div>
                        <div className="truncate text-xs text-slate-500">
                          {formatDay(r.p.hearingDate)} · {location(r.p)} · for {r.poster.firmName || displayName(r.poster)}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-amber-700">{relativeDay(r.p.hearingDate)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Active engagements" action={<Link href="/work" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">My work</Link>} />
            {active.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">Nothing active right now.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {active.map((r) => (
                  <OpportunityRowLink
                    key={r.p.id}
                    project={r.p}
                    meta={
                      <>
                        <span>{r.poster.firmName || displayName(r.poster)}</span>
                        <span aria-hidden>·</span>
                        <span>{rateLabel(r.p.agreedRate, r.p.budgetType)}</span>
                        {(r.p.engagementType === 'hourly' || r.p.engagementType === 'subscription') && (
                          <>
                            <span aria-hidden>·</span>
                            <span>{r.hoursLogged.toFixed(1)} hrs logged</span>
                          </>
                        )}
                      </>
                    }
                    right={<StatusBadge status={r.p.status} />}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Recommended for you"
              sub={states.length || areas.length ? 'Matched to your admissions and practice areas' : 'Add admissions and practice areas to your profile for better matches'}
              action={<Link href="/opportunities" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">Browse all</Link>}
            />
            {recommended.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-6 text-sm text-slate-500">
                <Search className="h-5 w-5 text-slate-400" aria-hidden /> No new matches right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recommended.map((r) => {
                  const price = priceParts(r.p);
                  return (
                    <OpportunityRowLink
                      key={r.p.id}
                      project={r.p}
                      meta={
                        <>
                          <span>{r.p.engagementType === 'hearing' ? `${formatDay(r.p.hearingDate)} · ${location(r.p)}` : r.p.projectType}</span>
                          <span aria-hidden>·</span>
                          <span>{r.p.practiceArea}</span>
                        </>
                      }
                      right={
                        <div className="text-right">
                          <div className="text-sm font-semibold text-slate-900">{price.amount}</div>
                          <div className="text-[11px] text-slate-500">{price.detail ?? price.unit}</div>
                        </div>
                      }
                    />
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          {!profileDone && (
            <Card>
              <CardHeader title="Get found by posters" sub="Complete profiles get hired more often." />
              <ul className="space-y-2 px-5 py-4 text-sm">
                {checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2">
                    <CircleCheck className={cn('h-4 w-4', c.done ? 'text-green-500' : 'text-slate-300')} aria-hidden />
                    <span className={c.done ? 'text-slate-400 line-through' : 'text-slate-700'}>{c.label}</span>
                  </li>
                ))}
              </ul>
              <div className="px-5 pb-4">
                <Link href="/profile" className={btn('secondary', 'sm', 'w-full')}>Edit profile</Link>
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title="Your proposals" action={<Link href="/work?tab=proposals" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">All</Link>} />
            {proposals.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-6 text-sm text-slate-500">
                <Inbox className="h-5 w-5 text-slate-400" aria-hidden /> No proposals yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {proposals.slice(0, 5).map((r) => (
                  <li key={r.a.id}>
                    <Link href={`/opportunities/${r.p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900">{r.p.title}</div>
                        <div className="text-xs text-slate-500">{rateLabel(r.a.proposedRate, r.a.rateType)} · {timeAgo(r.a.createdAt)}</div>
                      </div>
                      <StatusBadge status={r.a.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
