import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, Gavel, GraduationCap, MapPin, Pencil, Star } from 'lucide-react';
import { Avatar, Card, CardHeader, Chip, Stars, TypeIcon, btn } from '@/components/ui';
import { stateName } from '@/lib/constants';
import { getLawyer, getReputation, listReviewsFor } from '@/lib/data';
import { displayName, money, parseList, timeAgo } from '@/lib/format';
import { requireUser } from '@/lib/session';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const l = await getLawyer(id);
  return { title: l ? displayName(l) : 'Attorney' };
}

export default async function LawyerPage({ params }: Props) {
  const me = await requireUser();
  const { id } = await params;
  const l = await getLawyer(id);
  if (!l) notFound();
  const [reps, reviews] = await Promise.all([getReputation([l.id]), listReviewsFor(l.id)]);
  const rep = reps.get(l.id);
  const areas = parseList(l.practiceAreas);
  const admissions = [l.barState, ...parseList(l.barAdmissions)].filter(Boolean) as string[];
  const hearingStates = parseList(l.hearingStates);
  const isMe = me.id === l.id;

  return (
    <>
      <Link href="/lawyers" className="mb-4 inline-flex text-sm text-slate-500 hover:text-slate-800">← Find attorneys</Link>
      <Card className="mb-6 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <Avatar person={l} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{displayName(l)}</h1>
              {l.verified ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Bar verified
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-slate-600">{l.headline || 'Attorney'}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
              {(l.city || l.barState) && (
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden />{[l.city, stateName(l.barState)].filter(Boolean).join(', ')}</span>
              )}
              {l.lawSchool && <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4" aria-hidden />{l.lawSchool}</span>}
              {l.firmName && <span>{l.firmName}</span>}
            </div>
          </div>
          {isMe && (
            <Link href="/profile" className={btn('secondary', 'sm')}>
              <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit profile
            </Link>
          )}
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">Rating</dt>
            <dd className="mt-0.5 flex items-center gap-1 text-lg font-semibold text-slate-900">
              {rep?.rating ? (<><Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden />{rep.rating.toFixed(1)}</>) : '—'}
            </dd>
          </div>
          <div><dt className="text-xs text-slate-500">Completed</dt><dd className="mt-0.5 text-lg font-semibold text-slate-900">{rep?.completed ?? 0}</dd></div>
          <div><dt className="text-xs text-slate-500">Experience</dt><dd className="mt-0.5 text-lg font-semibold text-slate-900">{l.yearsExperience ? `${l.yearsExperience} yrs` : '—'}</dd></div>
          <div><dt className="text-xs text-slate-500">Hourly rate</dt><dd className="mt-0.5 text-lg font-semibold text-slate-900">{l.hourlyRate ? money(l.hourlyRate) : '—'}</dd></div>
        </dl>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="About" />
            <p className="whitespace-pre-wrap px-5 py-4 text-sm leading-relaxed text-slate-700">{l.bio || 'No bio yet.'}</p>
          </Card>
          <Card>
            <CardHeader title={`Reviews (${reviews.length})`} sub={rep?.rating ? <Stars rating={rep.rating} count={rep.reviews} /> : undefined} />
            {reviews.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">No reviews yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {reviews.map(({ r, reviewer, projectTitle, engagementType }) => (
                  <li key={r.id} className="px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <Stars rating={r.rating} />
                      <span className="text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="mt-2 text-sm text-slate-700">{r.comment}</p>}
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                      <TypeIcon type={engagementType} className="h-3.5 w-3.5" /> {projectTitle} · {reviewer.firmName || displayName(reviewer)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Bar admissions" />
            <div className="flex flex-wrap gap-1.5 px-5 py-4">
              {admissions.length ? admissions.map((s) => <Chip key={s}>{stateName(s)}</Chip>) : <span className="text-sm text-slate-500">Not listed</span>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Practice areas" />
            <div className="flex flex-wrap gap-1.5 px-5 py-4">
              {areas.length ? areas.map((a) => <Chip key={a}>{a}</Chip>) : <span className="text-sm text-slate-500">Not listed</span>}
            </div>
          </Card>
          {l.coversHearings && (
            <Card>
              <CardHeader title={<span className="inline-flex items-center gap-1.5"><Gavel className="h-4 w-4 text-amber-600" aria-hidden /> Hearing coverage</span>} />
              <div className="flex flex-wrap gap-1.5 px-5 py-4">
                {hearingStates.length ? hearingStates.map((s) => <Chip key={s} className="bg-amber-50 text-amber-800">{stateName(s)}</Chip>) : <span className="text-sm text-slate-500">States not listed</span>}
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
