import type { Metadata } from 'next';
import Link from 'next/link';
import { ClipboardList, Plus } from 'lucide-react';
import { OpportunityRowLink } from '@/components/opportunity';
import { Card, EmptyState, PageHeader, StatusBadge, Tabs, btn } from '@/components/ui';
import { ENGAGEMENT } from '@/lib/constants';
import { listMyPostings, type PostingFilter } from '@/lib/data';
import { displayName, formatDay, location, priceParts, rateLabel } from '@/lib/format';
import { requireUser } from '@/lib/session';
import { typeOf } from '@/components/ui';

export const metadata: Metadata = { title: 'My postings' };

export default async function PostingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  const { tab: raw } = await searchParams;
  const tab: PostingFilter = raw === 'open' || raw === 'active' || raw === 'closed' ? raw : 'all';
  const all = await listMyPostings(u.id, 'all');
  const groups: Record<PostingFilter, typeof all> = {
    all,
    open: all.filter((r) => r.p.status === 'open'),
    active: all.filter((r) => ['in_progress', 'matched', 'delivered'].includes(r.p.status ?? '')),
    closed: all.filter((r) => ['completed', 'cancelled'].includes(r.p.status ?? '')),
  };
  const rows = groups[tab];

  return (
    <>
      <PageHeader
        title="My postings"
        subtitle="Hearings, projects and ongoing work you’ve posted."
        actions={
          <Link href="/post" className={btn('primary')}>
            <Plus className="h-4 w-4" aria-hidden /> Post work
          </Link>
        }
      />
      <Tabs
        active={tab}
        tabs={[
          { key: 'all', label: 'All', href: '/postings', count: groups.all.length },
          { key: 'open', label: 'Open', href: '/postings?tab=open', count: groups.open.length },
          { key: 'active', label: 'In progress', href: '/postings?tab=active', count: groups.active.length },
          { key: 'closed', label: 'Closed', href: '/postings?tab=closed', count: groups.closed.length },
        ]}
      />
      <div className="mt-5">
        {rows.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={tab === 'all' ? 'No postings yet' : 'Nothing here'}
            body={tab === 'all' ? 'Post a hearing that needs coverage or a project you need help with.' : undefined}
            action={tab === 'all' ? <Link href="/post" className={btn('primary', 'sm')}>Post work</Link> : undefined}
          />
        ) : (
          <Card className="divide-y divide-slate-100 overflow-hidden">
            {rows.map((r) => {
              const t = typeOf(r.p.engagementType);
              const when = t === 'hearing' ? formatDay(r.p.hearingDate) : r.p.deadline ? `Due ${formatDay(r.p.deadline)}` : null;
              const price = r.p.agreedRate ? rateLabel(r.p.agreedRate, r.p.budgetType) : `${priceParts(r.p).amount}`;
              return (
                <OpportunityRowLink
                  key={r.p.id}
                  project={r.p}
                  meta={
                    <>
                      <span>{ENGAGEMENT[t].short}</span>
                      {when && (<><span aria-hidden>·</span><span>{when}</span></>)}
                      {location(r.p) && (<><span aria-hidden>·</span><span>{location(r.p)}</span></>)}
                      <span aria-hidden>·</span>
                      <span className={r.p.status === 'open' && r.pending > 0 ? 'font-semibold text-indigo-700' : ''}>
                        {r.hired ? `${displayName(r.hired)}` : r.p.status === 'open' ? `${r.pending} proposal${r.pending === 1 ? '' : 's'}` : '—'}
                      </span>
                      {r.timeToReview > 0 && (<><span aria-hidden>·</span><span className="font-semibold text-emerald-700">{r.timeToReview} time entries to approve</span></>)}
                    </>
                  }
                  right={
                    <div className="flex items-center gap-4">
                      <span className="hidden text-sm font-semibold tabular-nums text-slate-900 sm:block">{price}</span>
                      <StatusBadge status={r.p.status} />
                    </div>
                  }
                />
              );
            })}
          </Card>
        )}
      </div>
    </>
  );
}
