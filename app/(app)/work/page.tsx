import type { Metadata } from 'next';
import Link from 'next/link';
import { Briefcase, Inbox, Search } from 'lucide-react';
import { OpportunityRowLink } from '@/components/opportunity';
import { Card, EmptyState, PageHeader, StatusBadge, Tabs, btn, typeOf } from '@/components/ui';
import { ENGAGEMENT } from '@/lib/constants';
import { listMyEngagements, listMyProposals } from '@/lib/data';
import { displayName, formatDay, location, rateLabel, timeAgo } from '@/lib/format';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'My work' };

export default async function WorkPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  const { tab: raw } = await searchParams;
  const tab = raw === 'proposals' || raw === 'completed' ? raw : 'active';
  const [engagements, proposals] = await Promise.all([listMyEngagements(u.id), listMyProposals(u.id)]);
  const active = engagements.filter((r) => ['in_progress', 'matched', 'delivered'].includes(r.p.status ?? ''));
  const completed = engagements.filter((r) => r.p.status === 'completed' || r.p.status === 'cancelled');
  const openProposals = proposals.filter((r) => r.a.status !== 'accepted');

  return (
    <>
      <PageHeader
        title="My work"
        subtitle="Engagements you’ve been hired for and proposals you’ve sent."
        actions={
          <Link href="/opportunities" className={btn('primary')}>
            <Search className="h-4 w-4" aria-hidden /> Find work
          </Link>
        }
      />
      <Tabs
        active={tab}
        tabs={[
          { key: 'active', label: 'Active', href: '/work', count: active.length },
          { key: 'proposals', label: 'Proposals', href: '/work?tab=proposals', count: openProposals.length },
          { key: 'completed', label: 'Completed', href: '/work?tab=completed', count: completed.length },
        ]}
      />
      <div className="mt-5">
        {tab === 'proposals' ? (
          openProposals.length === 0 ? (
            <EmptyState icon={Inbox} title="No proposals" body="Proposals you send on open work show up here." action={<Link href="/opportunities" className={btn('secondary', 'sm')}>Browse work</Link>} />
          ) : (
            <Card className="divide-y divide-slate-100 overflow-hidden">
              {openProposals.map((r) => (
                <OpportunityRowLink
                  key={r.a.id}
                  project={r.p}
                  meta={
                    <>
                      <span>{r.poster.firmName || displayName(r.poster)}</span>
                      <span aria-hidden>·</span>
                      <span>Your bid {rateLabel(r.a.proposedRate, r.a.rateType)}</span>
                      <span aria-hidden>·</span>
                      <span>{timeAgo(r.a.createdAt)}</span>
                    </>
                  }
                  right={<StatusBadge status={r.a.status} label={r.a.status === 'pending' && r.p.status !== 'open' ? 'Closed' : undefined} />}
                />
              ))}
            </Card>
          )
        ) : (
          (() => {
            const list = tab === 'active' ? active : completed;
            if (list.length === 0)
              return (
                <EmptyState
                  icon={Briefcase}
                  title={tab === 'active' ? 'No active engagements' : 'No completed work yet'}
                  body={tab === 'active' ? 'When a poster hires you, or you claim an instant-book hearing, it shows up here.' : undefined}
                  action={tab === 'active' ? <Link href="/opportunities" className={btn('secondary', 'sm')}>Find work</Link> : undefined}
                />
              );
            return (
              <Card className="divide-y divide-slate-100 overflow-hidden">
                {list.map((r) => {
                  const t = typeOf(r.p.engagementType);
                  return (
                    <OpportunityRowLink
                      key={r.p.id}
                      project={r.p}
                      meta={
                        <>
                          <span>{ENGAGEMENT[t].short}</span>
                          <span aria-hidden>·</span>
                          <span>{r.poster.firmName || displayName(r.poster)}</span>
                          {t === 'hearing' && (<><span aria-hidden>·</span><span>{formatDay(r.p.hearingDate)} · {location(r.p)}</span></>)}
                          {(t === 'hourly' || t === 'subscription') && (<><span aria-hidden>·</span><span>{r.hoursLogged.toFixed(1)} hrs logged</span></>)}
                        </>
                      }
                      right={
                        <div className="flex items-center gap-4">
                          <span className="hidden text-sm font-semibold tabular-nums text-slate-900 sm:block">{rateLabel(r.p.agreedRate, r.p.budgetType)}</span>
                          <StatusBadge status={r.p.status} />
                        </div>
                      }
                    />
                  );
                })}
              </Card>
            );
          })()
        )}
      </div>
    </>
  );
}
