import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import { reviewVerification } from '@/app/actions';
import { SubmitButton } from '@/components/forms';
import { Avatar, Card, CardHeader, EmptyState, PageHeader } from '@/components/ui';
import { isAdminEmail } from '@/lib/config';
import { stateName } from '@/lib/constants';
import { listVerificationQueue } from '@/lib/data';
import { displayName, parseList, timeAgo } from '@/lib/format';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Admin · Bar verification' };

function lookupUrl(name: string, state: string, number: string) {
  const q = `${stateName(state)} state bar attorney search ${name} ${number}`;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

export default async function AdminPage() {
  const u = await requireUser();
  if (!isAdminEmail(u.email)) notFound();
  const { pending, decided } = await listVerificationQueue();

  return (
    <>
      <PageHeader
        title="Bar verification"
        subtitle="Check each request against the state bar’s public attorney search, then approve or decline."
      />

      <Card className="mb-8">
        <CardHeader title={`Waiting for review (${pending.length})`} sub="Oldest first" />
        {pending.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={ShieldCheck} title="No requests waiting" body="New requests show up here and in your notifications." />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pending.map((r) => {
              const name = displayName(r);
              const others = parseList(r.barAdmissions).filter((s) => s !== r.barState);
              return (
                <li key={r.id} className="grid gap-4 px-5 py-5 lg:grid-cols-[1fr_auto]">
                  <div className="flex gap-3">
                    <Avatar person={r} size="lg" />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/lawyers/${r.id}`} className="text-sm font-semibold text-slate-900 hover:text-indigo-700">
                          {name}
                        </Link>
                        <span className="text-xs text-slate-500">{r.email}</span>
                      </div>
                      <div className="text-sm text-slate-800">
                        {r.barState ? stateName(r.barState) : 'No state'} · Bar #{r.barNumber ?? '—'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {[r.firmName, r.city, others.length ? `Also admitted: ${others.join(', ')}` : null].filter(Boolean).join(' · ') ||
                          'No firm or city given'}
                      </div>
                      <div className="text-xs text-slate-400">
                        Requested {timeAgo(r.verificationRequestedAt)} · member since {timeAgo(r.createdAt)}
                      </div>
                      {r.barState && r.barNumber && (
                        <a
                          href={lookupUrl(name, r.barState, r.barNumber)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Find the {stateName(r.barState)} bar lookup <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 lg:w-72">
                    <form action={reviewVerification}>
                      <input type="hidden" name="userId" value={r.id} />
                      <input type="hidden" name="decision" value="approve" />
                      <SubmitButton size="sm" className="w-full" pendingText="Approving…">
                        <BadgeCheck className="h-4 w-4" aria-hidden /> Approve
                      </SubmitButton>
                    </form>
                    <form action={reviewVerification} className="flex gap-2">
                      <input type="hidden" name="userId" value={r.id} />
                      <input type="hidden" name="decision" value="reject" />
                      <input
                        name="note"
                        aria-label={`Reason for declining ${name}`}
                        placeholder="Reason (shown to them)"
                        className="input h-8 py-1 text-xs"
                      />
                      <SubmitButton size="sm" variant="secondary" pendingText="…">
                        Decline
                      </SubmitButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Recently decided" />
        {decided.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-500">Nothing yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {decided.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                {r.verificationStatus === 'verified' ? (
                  <BadgeCheck className="h-4 w-4 shrink-0 text-indigo-600" aria-label="Verified" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-500" aria-label="Declined" />
                )}
                <Link href={`/lawyers/${r.id}`} className="font-medium text-slate-900 hover:text-indigo-700">
                  {displayName(r)}
                </Link>
                <span className="text-slate-500">
                  {r.barState} #{r.barNumber}
                </span>
                <span className="ml-auto truncate text-xs text-slate-400">
                  {r.verificationStatus === 'verified' ? `Verified ${timeAgo(r.verifiedAt)}` : r.verificationNote || 'Declined'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-4 text-xs text-slate-400">
        Admins are the accounts listed in the ADMIN_EMAILS setting.
      </p>
    </>
  );
}
