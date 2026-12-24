import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, Check, Landmark, Lock, MessageSquare, Paperclip, ShieldCheck, Zap } from 'lucide-react';
import {
  approveTime,
  cancelOpportunity,
  completeEngagement,
  declineProposal,
  deleteTimeEntry,
  hireAttorney,
  withdrawProposal,
} from '@/app/actions';
import { ActiveNav } from '@/components/app-shell';
import { Alert, SubmitButton } from '@/components/forms';
import { Facts, Price, UrgencyChip } from '@/components/opportunity';
import {
  Avatar,
  Card,
  CardHeader,
  Chip,
  KeyValue,
  StatusBadge,
  Stars,
  TypeBadge,
  btn,
  typeOf,
} from '@/components/ui';
import { ENGAGEMENT, stateName } from '@/lib/constants';
import {
  getMyProposal,
  getOpportunity,
  getReputation,
  listProjectReviews,
  listProposals,
  listTimeEntries,
  todayISO,
  type Person,
} from '@/lib/data';
import {
  appearanceLabel,
  displayName,
  formatDay,
  formatTime,
  money,
  parseList,
  rateLabel,
  timeAgo,
} from '@/lib/format';
import { requireUser } from '@/lib/session';
import { markNotificationsRead } from '@/lib/notify';
import { paymentsEnabled } from '@/lib/config';
import { listProjectFiles } from '@/lib/files';
import { ESCROW_TYPES, canBePaid, getEngagementPayments, syncCheckoutSession } from '@/lib/payments';
import { uploadLimits } from '@/lib/storage';
import { FileList } from '@/components/file-list';
import { Uploader } from '@/components/uploader';
import { ApplyPanel, DeliveryForm, ReviewForm, RevisionForm, TimeLogForm } from './forms';
import { PaymentPanel } from './payment-panel';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = await getOpportunity(id);
  return { title: row?.p.title ?? 'Opportunity' };
}

function PersonLine({ person, rep, href }: { person: Person; rep?: { rating: number | null; reviews: number; completed: number }; href?: string }) {
  const name = displayName(person);
  return (
    <div className="flex items-center gap-3">
      <Avatar person={person} size="lg" />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          {href ? <Link href={href} className="hover:text-indigo-700">{name}</Link> : name}
          {person.verified ? <BadgeCheck className="h-4 w-4 text-indigo-600" aria-label="Bar verified" /> : null}
        </div>
        <div className="truncate text-xs text-slate-500">
          {[person.firmName || person.headline, person.barState && `Bar: ${person.barState}`].filter(Boolean).join(' · ')}
        </div>
        {rep && (
          <div className="mt-1 flex items-center gap-2">
            <Stars rating={rep.rating} count={rep.reviews} />
            {rep.completed > 0 && <span className="text-xs text-slate-500">· {rep.completed} completed</span>}
          </div>
        )}
      </div>
    </div>
  );
}

export default async function OpportunityPage({ params, searchParams }: Props) {
  const u = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const payOn = paymentsEnabled();
  let row = await getOpportunity(id);
  if (!row) notFound();
  // Back from Stripe Checkout: apply the result now rather than waiting for the webhook.
  if (payOn && row.p.clientId === u.id && sp.paid?.startsWith('cs_')) {
    await syncCheckoutSession(sp.paid, id).catch((e) => console.error('checkout sync failed', e));
    row = (await getOpportunity(id)) ?? row;
  }
  const { p, poster, hired } = row;
  const type = typeOf(p.engagementType);
  const meta = ENGAGEMENT[type];

  const isOwner = p.clientId === u.id;
  const isHired = p.hiredId === u.id;
  const isParticipant = isOwner || isHired;
  const status = p.status === 'matched' ? 'in_progress' : (p.status ?? 'open');
  const engaged = ['in_progress', 'delivered', 'completed'].includes(status) && Boolean(p.hiredId);
  const isOpen = status === 'open';
  const tracksTime = type === 'hourly' || type === 'subscription';

  // Non-participants only see open postings, or ones they proposed on.
  const myProposal = isOwner ? null : await getMyProposal(p.id, u.id);
  if (!isParticipant && !isOpen && !myProposal) notFound();

  await markNotificationsRead(u.id, { projectId: p.id });

  const [proposals, entries, reviews, files, pay, hiredCanBePaid] = await Promise.all([
    isOwner ? listProposals(p.id) : Promise.resolve([]),
    engaged && isParticipant && tracksTime ? listTimeEntries(p.id) : Promise.resolve([]),
    status === 'completed' && isParticipant ? listProjectReviews(p.id) : Promise.resolve([]),
    listProjectFiles(p.id),
    payOn && engaged && isParticipant ? getEngagementPayments(p) : Promise.resolve(null),
    payOn && engaged && isParticipant ? canBePaid(p.hiredId) : Promise.resolve(false),
  ]);
  const reps = await getReputation([poster.id, ...(p.hiredId ? [p.hiredId] : []), ...proposals.map((r) => r.attorney.id)]);

  const pendingProposals = proposals.filter((r) => r.a.status === 'pending');
  const totalHours = entries.reduce((s, e) => s + Number(e.hours), 0);
  const approvedHours = entries.filter((e) => e.status === 'approved').reduce((s, e) => s + Number(e.hours), 0);
  const submittedCount = entries.filter((e) => e.status === 'submitted').length;
  const rate = Number(p.agreedRate ?? p.budget ?? 0);
  const myReview = reviews.find((r) => r.reviewerId === u.id);
  const theirReview = reviews.find((r) => r.reviewerId !== u.id);
  const thread = (attorneyId: string) => `/messages/${p.id}/${attorneyId}`;

  // Files: public posting documents for anyone who can see the page; confidential
  // documents and work product only for the poster and the hired attorney.
  const publicFiles = files.filter((f) => f.kind === 'posting' && f.scope === 'public');
  const confidentialFiles = files.filter((f) => f.kind === 'posting' && f.scope === 'private');
  const workFiles = files.filter((f) => f.kind === 'delivery');
  const active = ['in_progress', 'delivered'].includes(status);
  const ownerCanUpload = isOwner && !['completed', 'cancelled'].includes(status);
  const hiredCanUpload = isHired && active;
  const canDelete = (f: { id: string }) => {
    const file = files.find((x) => x.id === f.id);
    return Boolean(file && file.uploaderId === u.id && (file.kind === 'posting' ? ownerCanUpload : hiredCanUpload));
  };
  const limits = uploadLimits();

  // With payments on, flat-fee work must be funded, and approved hourly time paid, before closing.
  const funded = ['held', 'releasing', 'released'].includes(pay?.escrow?.status ?? '');
  const completeBlocker = !pay
    ? null
    : ESCROW_TYPES.includes(type) && !funded
      ? 'Fund the engagement before you mark it complete.'
      : type === 'hourly' && pay.unpaidApprovedHours > 0
        ? 'Pay for approved time before you close the engagement.'
        : null;
  const returnedFromCheckout = Boolean(sp.paid && isOwner && pay);
  const paymentCleared =
    returnedFromCheckout &&
    (ESCROW_TYPES.includes(type) ? funded : type === 'subscription' ? Boolean(p.stripeSubscriptionId) : !pay!.hourly.some((x) => x.status === 'pending'));
  const canApply = !p.verifiedOnly || u.verified === 1;
  const needsPayouts = payOn && !u.payoutsEnabled;

  const [sectionHref, sectionLabel] = isOwner ? ['/postings', 'My postings'] : isHired ? ['/work', 'My work'] : ['/opportunities', 'Find work'];

  return (
    <>
      <ActiveNav href={sectionHref} />
      <Link href={sectionHref} className="mb-4 inline-flex text-sm text-slate-500 hover:text-slate-800">
        ← {sectionLabel}
      </Link>

      {sp.posted && isOwner && (
        <Alert tone="success" className="mb-5">
          Your posting is live. Attorneys can see it now
          {p.instantBook ? ', and the first qualified attorney to claim it will be hired automatically' : ' and send proposals'}.
        </Alert>
      )}

      {returnedFromCheckout && (
        <Alert tone={paymentCleared ? 'success' : 'info'} className="mb-5">
          {paymentCleared
            ? 'Payment received. Thank you.'
            : 'Stripe is confirming your payment. This page shows it as soon as it clears; you’ll also get a notification.'}
        </Alert>
      )}

      {/* Header */}
      <div className="mb-6">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <TypeBadge type={type} long />
          <StatusBadge status={status} />
          <UrgencyChip project={p} />
          {p.instantBook && type === 'hearing' && isOpen && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
              <Zap className="h-3 w-3 fill-current" aria-hidden /> Instant book
            </span>
          )}
          {p.verifiedOnly && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              <BadgeCheck className="h-3 w-3" aria-hidden /> Bar-verified attorneys only
            </span>
          )}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{p.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {p.projectType} · {p.practiceArea} · Posted {timeAgo(p.createdAt)}
        </p>
        <Facts project={p} className="mt-4" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Delivered: report + approve */}
          {status === 'delivered' && isParticipant && (
            <Card className="border-amber-200">
              <CardHeader
                title={type === 'hearing' ? 'Appearance report' : 'Delivered work'}
                sub={`Submitted ${timeAgo(p.deliveredAt)}${isHired ? ' · waiting for the poster to approve' : ''}`}
              />
              <div className="space-y-4 px-5 py-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{p.report}</p>
                {p.nextDate && <KeyValue label="Next court date">{formatDay(p.nextDate, 'long')}</KeyValue>}
                {workFiles.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-xs font-medium text-slate-500">Files</div>
                    <FileList files={workFiles} />
                  </div>
                )}
                {isOwner && (
                  <div className="space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap items-start gap-2">
                      <form action={completeEngagement}>
                        <input type="hidden" name="projectId" value={p.id} />
                        <SubmitButton pendingText="Approving…" disabled={Boolean(completeBlocker)}>
                          <Check className="h-4 w-4" aria-hidden /> Approve &amp; complete
                        </SubmitButton>
                      </form>
                      <RevisionForm projectId={p.id} />
                    </div>
                    {completeBlocker && <p className="text-xs text-amber-700">{completeBlocker}</p>}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Hired, working: deliver */}
          {isHired && status === 'in_progress' && !tracksTime && (
            <Card>
              <CardHeader
                title={type === 'hearing' ? 'After the hearing' : 'Ready to deliver?'}
                sub={type === 'hearing' ? 'Send the attorney of record your report once you’ve appeared.' : 'Send your work product for review.'}
              />
              <div className="space-y-4 px-5 py-4">
                <div className="space-y-2">
                  <FileList files={workFiles} canDelete={canDelete} />
                  <Uploader
                    projectId={p.id}
                    kind="delivery"
                    limits={limits}
                    label={type === 'hearing' ? 'Attach orders or notes' : 'Attach work product'}
                  />
                </div>
                <DeliveryForm projectId={p.id} isHearing={type === 'hearing'} />
              </div>
            </Card>
          )}

          {/* Completed with report */}
          {status === 'completed' && isParticipant && p.report && (
            <Card>
              <CardHeader title={type === 'hearing' ? 'Appearance report' : 'Delivery note'} sub={`Completed ${timeAgo(p.completedAt)}`} />
              <div className="space-y-4 px-5 py-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{p.report}</p>
                {p.nextDate && <KeyValue label="Next court date">{formatDay(p.nextDate, 'long')}</KeyValue>}
              </div>
            </Card>
          )}

          {/* Time log */}
          {engaged && isParticipant && tracksTime && (
            <Card>
              <CardHeader
                title="Time log"
                sub={
                  type === 'subscription'
                    ? `${p.hoursPerMonth ?? '—'} hours included per month at ${money(p.agreedRate ?? p.budget)}/mo`
                    : `Billed at ${money(rate)}/hr`
                }
                action={
                  isOwner && submittedCount > 0 ? (
                    <form action={approveTime}>
                      <input type="hidden" name="projectId" value={p.id} />
                      <SubmitButton size="sm" pendingText="Approving…">Approve all ({submittedCount})</SubmitButton>
                    </form>
                  ) : undefined
                }
              />
              <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center">
                <div className="px-3 py-3">
                  <div className="text-lg font-semibold tabular-nums text-slate-900">{totalHours.toFixed(1)}</div>
                  <div className="text-xs text-slate-500">hours logged</div>
                </div>
                <div className="px-3 py-3">
                  <div className="text-lg font-semibold tabular-nums text-slate-900">{approvedHours.toFixed(1)}</div>
                  <div className="text-xs text-slate-500">approved</div>
                </div>
                <div className="px-3 py-3">
                  <div className="text-lg font-semibold tabular-nums text-slate-900">
                    {type === 'hourly' ? money(approvedHours * rate) : `${p.hoursPerMonth ? Math.round((totalHours / p.hoursPerMonth) * 100) : 0}%`}
                  </div>
                  <div className="text-xs text-slate-500">{type === 'hourly' ? 'approved value' : 'of monthly hours'}</div>
                </div>
              </div>
              {isHired && status === 'in_progress' && (
                <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4">
                  <TimeLogForm projectId={p.id} today={todayISO()} />
                </div>
              )}
              {entries.length === 0 ? (
                <p className="px-5 py-6 text-center text-sm text-slate-500">No time logged yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {entries.map((e) => (
                    <li key={e.id} className="flex items-start gap-4 px-5 py-3 text-sm">
                      <div className="w-24 shrink-0 text-slate-500">{formatDay(e.workDate)}</div>
                      <div className="min-w-0 flex-1 text-slate-700">{e.description}</div>
                      <div className="w-14 shrink-0 text-right font-medium tabular-nums text-slate-900">{Number(e.hours).toFixed(2)}</div>
                      <div className="flex w-36 shrink-0 items-center justify-end gap-2">
                        <StatusBadge status={e.status} />
                        {isOwner && e.status === 'submitted' && (
                          <form action={approveTime}>
                            <input type="hidden" name="projectId" value={p.id} />
                            <input type="hidden" name="entryId" value={e.id} />
                            <SubmitButton size="sm" variant="secondary" pendingText="…">Approve</SubmitButton>
                          </form>
                        )}
                        {isHired && e.status === 'submitted' && (
                          <form action={deleteTimeEntry}>
                            <input type="hidden" name="entryId" value={e.id} />
                            <SubmitButton size="sm" variant="ghost" pendingText="…" confirm="Delete this time entry?">
                              Delete
                            </SubmitButton>
                          </form>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {/* Review */}
          {status === 'completed' && isParticipant && p.hiredId && (
            <Card>
              <CardHeader title="Reviews" sub="Reviews appear on each attorney’s public profile." />
              <div className="space-y-5 px-5 py-4">
                {myReview ? (
                  <div>
                    <div className="mb-1 text-xs font-medium text-slate-500">Your review</div>
                    <Stars rating={myReview.rating} />
                    {myReview.comment && <p className="mt-1 text-sm text-slate-700">{myReview.comment}</p>}
                  </div>
                ) : (
                  <ReviewForm projectId={p.id} revieweeName={displayName((isOwner ? hired : poster) ?? poster)} />
                )}
                {theirReview && (
                  <div className="border-t border-slate-100 pt-4">
                    <div className="mb-1 text-xs font-medium text-slate-500">Their review of you</div>
                    <Stars rating={theirReview.rating} />
                    {theirReview.comment && <p className="mt-1 text-sm text-slate-700">{theirReview.comment}</p>}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Description */}
          <Card>
            <CardHeader title={type === 'hearing' ? 'About this appearance' : 'Scope of work'} />
            <div className="space-y-5 px-5 py-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{p.description}</p>
              <dl className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                {type === 'hearing' ? (
                  <>
                    <KeyValue label="Date & time">
                      {formatDay(p.hearingDate)} · {formatTime(p.hearingTime, p.timeZone)}
                    </KeyValue>
                    <KeyValue label="Appearance">{appearanceLabel(p.appearanceMode)}</KeyValue>
                    <KeyValue label="Jurisdiction">{[p.county, stateName(p.state)].filter(Boolean).join(', ') || '—'}</KeyValue>
                    {p.courtName && <KeyValue label="Court / agency">{p.courtName}</KeyValue>}
                  </>
                ) : (
                  <>
                    <KeyValue label="Engagement">{meta.label}</KeyValue>
                    {type === 'subscription' ? (
                      <>
                        <KeyValue label="Hours per month">{p.hoursPerMonth ?? '—'}</KeyValue>
                        <KeyValue label="Term">{p.termMonths ? `${p.termMonths} months` : 'Ongoing'}</KeyValue>
                        {p.startDate && <KeyValue label="Starts">{formatDay(p.startDate, 'long')}</KeyValue>}
                      </>
                    ) : (
                      <>
                        {type === 'hourly' && <KeyValue label="Estimated hours">{p.estimatedHours ?? 'Not specified'}</KeyValue>}
                        <KeyValue label={type === 'hourly' ? 'Target date' : 'Due'}>{p.deadline ? formatDay(p.deadline, 'long') : 'Flexible'}</KeyValue>
                      </>
                    )}
                    <KeyValue label="Jurisdiction">{stateName(p.state) || 'Any'}</KeyValue>
                  </>
                )}
              </dl>
              {p.notes && (
                <div className="rounded-lg bg-slate-50 px-4 py-3">
                  <div className="mb-1 text-xs font-medium text-slate-500">Requirements</div>
                  <p className="whitespace-pre-wrap text-sm text-slate-700">{p.notes}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Confidential */}
          {p.confidentialDetails &&
            (isParticipant ? (
              <Card className="border-indigo-200">
                <CardHeader
                  title={
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-indigo-600" aria-hidden /> Confidential case details
                    </span>
                  }
                  sub={isOwner ? 'Only you and the attorney you hire can see this.' : 'Shared with you because you’re hired.'}
                />
                <p className="whitespace-pre-wrap px-5 py-4 text-sm leading-relaxed text-slate-700">{p.confidentialDetails}</p>
              </Card>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-5 py-4 text-sm text-slate-500">
                <Lock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                Client names, case numbers and file details are unlocked for the attorney who gets hired.
              </div>
            ))}

          {/* Documents */}
          {(publicFiles.length > 0 || (isParticipant && (confidentialFiles.length > 0 || workFiles.length > 0)) || ownerCanUpload || hiredCanUpload || (!isParticipant && confidentialFiles.length > 0)) && (
            <Card id="documents">
              <CardHeader
                title={
                  <span className="inline-flex items-center gap-1.5">
                    <Paperclip className="h-4 w-4 text-slate-400" aria-hidden /> Documents
                  </span>
                }
                sub={
                  isOwner
                    ? 'Files marked confidential are shared only with the attorney you hire.'
                    : isHired
                      ? 'Everything the poster shared with you, plus your work product.'
                      : 'Files the poster shared with applicants.'
                }
              />
              <div className="space-y-4 px-5 py-4">
                {publicFiles.length > 0 && (
                  <FileList files={publicFiles} canDelete={canDelete} />
                )}
                {isParticipant && confidentialFiles.length > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Lock className="h-3 w-3" aria-hidden /> Confidential
                    </div>
                    <FileList files={confidentialFiles} canDelete={canDelete} />
                  </div>
                )}
                {!isParticipant && confidentialFiles.length > 0 && (
                  <p className="flex items-center gap-2 text-sm text-slate-500">
                    <Lock className="h-4 w-4 text-slate-400" aria-hidden />
                    {confidentialFiles.length} confidential document{confidentialFiles.length === 1 ? '' : 's'} unlock for the attorney who gets hired.
                  </p>
                )}
                {isParticipant && workFiles.length > 0 && status !== 'in_progress' && (
                  <div>
                    <div className="mb-1.5 text-xs font-medium text-slate-500">Work product</div>
                    <FileList files={workFiles} canDelete={canDelete} />
                  </div>
                )}
                {publicFiles.length === 0 && !(isParticipant && (confidentialFiles.length || workFiles.length)) && !(!isParticipant && confidentialFiles.length) && (
                  <p className="text-sm text-slate-500">
                    {isOwner ? 'Add notices, orders, briefs or anything else the attorney will need.' : 'No documents yet.'}
                  </p>
                )}
                {ownerCanUpload && (
                  <Uploader projectId={p.id} kind="posting" limits={limits} allowConfidential defaultConfidential={!isOpen} label="Add documents" />
                )}
                {hiredCanUpload && status === 'delivered' && <Uploader projectId={p.id} kind="delivery" limits={limits} label="Add work product" />}
              </div>
            </Card>
          )}

          {/* Proposals (owner) */}
          {isOwner && (isOpen || proposals.length > 0) && (
            <Card>
              <CardHeader
                title={`Proposals (${proposals.length})`}
                sub={isOpen ? 'Compare attorneys and hire one. The others are notified automatically.' : undefined}
              />
              {proposals.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No proposals yet. Attorneys who match this posting&rsquo;s state and practice area will see it in their feed.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {proposals.map(({ a, attorney }) => (
                    <li key={a.id} className={a.status === 'accepted' ? 'bg-green-50/50' : ''}>
                      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <PersonLine person={attorney} rep={reps.get(attorney.id)} href={`/lawyers/${attorney.id}`} />
                          {parseList(attorney.practiceAreas).length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {parseList(attorney.practiceAreas).slice(0, 4).map((x) => (
                                <Chip key={x}>{x}</Chip>
                              ))}
                            </div>
                          )}
                          {a.coverLetter && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{a.coverLetter}</p>}
                        </div>
                        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                          <div className="text-lg font-semibold tabular-nums text-slate-900">{rateLabel(a.proposedRate, a.rateType)}</div>
                          {a.estimatedHours && <div className="-mt-2 text-xs text-slate-500">~{a.estimatedHours} hrs estimate</div>}
                          <StatusBadge status={a.status} />
                          <div className="text-xs text-slate-400">{timeAgo(a.createdAt)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 px-5 pb-4">
                        {a.status === 'pending' && isOpen && (
                          <>
                            <form action={hireAttorney}>
                              <input type="hidden" name="applicationId" value={a.id} />
                              <SubmitButton
                                size="sm"
                                pendingText="Hiring…"
                                confirm={`Hire ${displayName(attorney)} at ${rateLabel(a.proposedRate, a.rateType)}? Other proposals will be declined.`}
                              >
                                Hire {attorney.firstName ?? 'attorney'}
                              </SubmitButton>
                            </form>
                            <form action={declineProposal}>
                              <input type="hidden" name="applicationId" value={a.id} />
                              <SubmitButton size="sm" variant="ghost" pendingText="…">Decline</SubmitButton>
                            </form>
                          </>
                        )}
                        <Link href={thread(attorney.id)} className={btn('secondary', 'sm')}>
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden /> Message
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">{engaged ? 'Agreed rate' : type === 'hearing' ? 'Appearance fee' : 'Budget'}</div>
                {engaged && p.agreedRate ? (
                  <div className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
                    {rateLabel(p.agreedRate, p.budgetType === 'flat' ? 'flat' : p.budgetType)}
                  </div>
                ) : (
                  <div className="mt-1">
                    <Price project={p} align="left" size="lg" />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              {/* Visitor, open, no proposal yet */}
              {!isParticipant && isOpen && (!myProposal || myProposal.status === 'withdrawn') && (
                <>
                  {!canApply ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <BadgeCheck className="h-5 w-5 text-indigo-600" aria-hidden /> Bar-verified attorneys only
                      </div>
                      <p className="text-sm text-slate-600">
                        {u.verificationStatus === 'pending'
                          ? 'Your verification is in review. You can apply as soon as it’s approved.'
                          : 'The poster asked for attorneys whose bar admission LexBridge has checked. It takes a minute to request.'}
                      </p>
                      {u.verificationStatus !== 'pending' && (
                        <Link href="/profile#verification" className={btn('primary', 'sm', 'w-full')}>
                          Get verified
                        </Link>
                      )}
                    </div>
                  ) : needsPayouts ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Landmark className="h-5 w-5 text-slate-500" aria-hidden /> Set up payouts to apply
                      </div>
                      <p className="text-sm text-slate-600">
                        Connect a bank account through Stripe so you can be paid when you’re hired. It takes a few minutes.
                      </p>
                      <Link href="/payments" className={btn('primary', 'sm', 'w-full')}>
                        Set up payouts
                      </Link>
                    </div>
                  ) : (
                    <ApplyPanel
                      projectId={p.id}
                      type={type}
                      budget={p.budget}
                      instantBook={Boolean(p.instantBook)}
                      estimatedHours={p.estimatedHours}
                    />
                  )}
                  <Link href={thread(u.id)} className="mt-3 block text-center text-sm font-medium text-indigo-600 hover:text-indigo-500">
                    Ask the poster a question
                  </Link>
                </>
              )}

              {/* Visitor with a proposal */}
              {!isParticipant && myProposal && myProposal.status !== 'withdrawn' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-900">Your proposal</span>
                    <StatusBadge status={myProposal.status} />
                  </div>
                  <div className="text-sm text-slate-600">
                    {rateLabel(myProposal.proposedRate, myProposal.rateType)}
                    {myProposal.estimatedHours ? ` · ~${myProposal.estimatedHours} hrs` : ''} · sent {timeAgo(myProposal.createdAt)}
                  </div>
                  {myProposal.status === 'rejected' && (
                    <p className="text-sm text-slate-500">The poster went another direction this time.</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Link href={thread(u.id)} className={btn('secondary', 'sm')}>
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden /> Message poster
                    </Link>
                    {myProposal.status === 'pending' && (
                      <form action={withdrawProposal}>
                        <input type="hidden" name="applicationId" value={myProposal.id} />
                        <SubmitButton size="sm" variant="ghost" pendingText="…" confirm="Withdraw your proposal?">
                          Withdraw
                        </SubmitButton>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* Hired attorney */}
              {isHired && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-700">
                    <BadgeCheck className="h-5 w-5" aria-hidden /> You&rsquo;re hired
                  </div>
                  <p className="text-sm text-slate-600">
                    {status === 'completed'
                      ? 'This engagement is complete.'
                      : status === 'delivered'
                        ? 'Waiting for the poster to approve your work.'
                        : type === 'hearing'
                          ? 'Appear as scheduled, then submit your appearance report on this page.'
                          : tracksTime
                            ? 'Log your time as you go. The poster approves entries on this page.'
                            : 'Deliver your work here when it’s ready.'}
                  </p>
                  <Link href={thread(u.id)} className={btn('secondary', 'sm', 'w-full')}>
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden /> Message poster
                  </Link>
                </div>
              )}

              {/* Owner, open */}
              {isOwner && isOpen && (
                <div className="space-y-3">
                  <div className="text-sm text-slate-600">
                    <strong className="text-slate-900">{pendingProposals.length}</strong> proposal{pendingProposals.length === 1 ? '' : 's'} awaiting your review.
                  </div>
                  <form action={cancelOpportunity}>
                    <input type="hidden" name="projectId" value={p.id} />
                    <SubmitButton
                      variant="danger"
                      size="sm"
                      className="w-full"
                      pendingText="Cancelling…"
                      confirm="Cancel this posting? Pending proposals will be declined."
                    >
                      Cancel posting
                    </SubmitButton>
                  </form>
                </div>
              )}

              {/* Owner, engaged */}
              {isOwner && engaged && hired && (
                <div className="space-y-4">
                  <PersonLine person={hired} rep={reps.get(hired.id)} href={`/lawyers/${hired.id}`} />
                  <Link href={thread(hired.id)} className={btn('secondary', 'sm', 'w-full')}>
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden /> Message {hired.firstName ?? 'attorney'}
                  </Link>
                  {status === 'in_progress' && (
                    <form action={completeEngagement} className="space-y-1.5">
                      <input type="hidden" name="projectId" value={p.id} />
                      <SubmitButton
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        pendingText="Closing…"
                        disabled={Boolean(completeBlocker)}
                        confirm={
                          type === 'subscription'
                            ? `End this subscription?${p.stripeSubscriptionId ? ' Billing stops at the end of the current month.' : ''}`
                            : `Mark this engagement complete?${funded ? ` ${money(pay?.escrow?.amount)} is released to ${hired.firstName ?? 'the attorney'}.` : ''}`
                        }
                      >
                        {type === 'subscription' ? 'End subscription' : 'Mark complete'}
                      </SubmitButton>
                      {completeBlocker && <p className="text-xs text-amber-700">{completeBlocker}</p>}
                    </form>
                  )}
                </div>
              )}

              {isOwner && status === 'cancelled' && <p className="text-sm text-slate-500">This posting was cancelled.</p>}
              {!isParticipant && !isOpen && !myProposal && <p className="text-sm text-slate-500">No longer accepting proposals.</p>}
            </div>
          </Card>

          {pay && <PaymentPanel p={p} pay={pay} isOwner={isOwner} attorney={hired} attorneyCanBePaid={hiredCanBePaid} />}

          {!isOwner && (
            <Card className="p-5">
              <div className="mb-3 text-xs font-medium text-slate-500">Posted by</div>
              <PersonLine person={poster} rep={reps.get(poster.id)} />
            </Card>
          )}

          <div className="rounded-xl bg-slate-100/80 px-4 py-3 text-xs leading-relaxed text-slate-500">
            <ShieldCheck className="mb-1 h-4 w-4 text-slate-400" aria-hidden />
            Attorneys are responsible for confirming licensure, conflicts and any client-consent or fee-sharing rules that apply in their
            jurisdiction.
          </div>
        </aside>
      </div>
    </>
  );
}
