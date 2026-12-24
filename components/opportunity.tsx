import Link from 'next/link';
import { BadgeCheck, CalendarDays, Clock, Landmark, MapPin, Phone, Repeat, Users, Video, Zap } from 'lucide-react';
import type { Project } from '@/lib/schema';
import type { Person } from '@/lib/data';
import {
  appearanceLabel,
  daysUntil,
  displayName,
  formatDay,
  formatTime,
  location,
  priceParts,
  relativeDay,
  timeAgo,
} from '@/lib/format';
import { Chip, StatusBadge, TYPE_STYLE, TypeBadge, cn, typeOf } from './ui';

type Fact = { icon: typeof Clock; text: React.ReactNode; strong?: boolean };

export function opportunityFacts(p: Project): Fact[] {
  const t = typeOf(p.engagementType);
  const facts: Fact[] = [];
  const where = location(p);
  if (t === 'hearing') {
    if (p.hearingDate) {
      facts.push({
        icon: CalendarDays,
        strong: true,
        text: (
          <>
            {formatDay(p.hearingDate)}
            {p.hearingTime && <> · {formatTime(p.hearingTime, p.timeZone)}</>}
          </>
        ),
      });
    }
    if (where) facts.push({ icon: MapPin, text: where });
    if (p.appearanceMode) {
      facts.push({
        icon: p.appearanceMode === 'video' ? Video : p.appearanceMode === 'phone' ? Phone : Users,
        text: appearanceLabel(p.appearanceMode),
      });
    }
    if (p.courtName) facts.push({ icon: Landmark, text: p.courtName });
  } else {
    if (t === 'subscription') {
      facts.push({
        icon: Repeat,
        strong: true,
        text: (
          <>
            {p.hoursPerMonth ? `${p.hoursPerMonth} hrs/month` : 'Monthly'}
            {p.termMonths ? ` · ${p.termMonths}-month term` : ' · Ongoing'}
          </>
        ),
      });
      if (p.startDate) facts.push({ icon: CalendarDays, text: `Starts ${formatDay(p.startDate)}` });
    }
    if (t === 'hourly' && p.estimatedHours) facts.push({ icon: Clock, strong: true, text: `~${p.estimatedHours} hours estimated` });
    if (p.deadline && t !== 'subscription') {
      facts.push({ icon: CalendarDays, text: `${t === 'hourly' ? 'Target' : 'Due'} ${formatDay(p.deadline)}` });
    }
    if (where) facts.push({ icon: MapPin, text: where });
  }
  return facts;
}

export function Facts({ project, className }: { project: Project; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600', className)}>
      {opportunityFacts(project).map((f, i) => (
        <li key={i} className={cn('inline-flex items-center gap-1.5', f.strong && 'font-medium text-slate-900')}>
          <f.icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          {f.text}
        </li>
      ))}
    </ul>
  );
}

export function UrgencyChip({ project }: { project: Project }) {
  if (project.engagementType !== 'hearing' || project.status !== 'open') return null;
  const n = daysUntil(project.hearingDate);
  if (n === null || n > 3 || n < 0) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20">
      {relativeDay(project.hearingDate)}
    </span>
  );
}

export function Price({ project, align = 'right', size = 'md' }: { project: Project; align?: 'left' | 'right'; size?: 'md' | 'lg' }) {
  const price = priceParts(project);
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <div className={cn('font-semibold tabular-nums tracking-tight text-slate-900', size === 'lg' ? 'text-3xl' : 'text-xl')}>
        {price.amount}
        {(project.engagementType === 'hourly' || project.engagementType === 'subscription') && project.budget && (
          <span className="text-sm font-medium text-slate-500">{price.unit}</span>
        )}
      </div>
      <div className="text-xs text-slate-500">
        {project.engagementType === 'hourly' || project.engagementType === 'subscription' ? price.detail ?? (project.budget ? '' : price.unit) : price.unit}
      </div>
    </div>
  );
}

export function OpportunityCard({
  project: p,
  poster,
  myStatus,
  pending,
}: {
  project: Project;
  poster: Person;
  myStatus?: string | null;
  pending?: number;
}) {
  const t = typeOf(p.engagementType);
  const style = TYPE_STYLE[t];
  return (
    <Link
      href={`/opportunities/${p.id}`}
      className="group block rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-md"
    >
      <div className="flex gap-4">
        <span className={cn('hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg sm:flex', style.soft, style.text)}>
          <style.icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <TypeBadge type={t} />
                <UrgencyChip project={p} />
                {p.instantBook && t === 'hearing' && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                    <Zap className="h-3 w-3 fill-current" aria-hidden /> Instant book
                  </span>
                )}
                {p.verifiedOnly && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                    <BadgeCheck className="h-3 w-3" aria-hidden /> Verified only
                  </span>
                )}
                {myStatus && myStatus !== 'withdrawn' && <StatusBadge status={myStatus} label={myStatus === 'pending' ? 'Proposal sent' : undefined} />}
              </div>
              <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">{p.title}</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {p.projectType} · {p.practiceArea}
              </p>
            </div>
            <Price project={p} />
          </div>
          <Facts project={p} className="mt-3" />
          <p className="mt-3 line-clamp-2 text-sm text-slate-500">{p.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{poster.firmName || displayName(poster)}</span>
            <span aria-hidden>·</span>
            <span>Posted {timeAgo(p.createdAt)}</span>
            {pending !== undefined && (
              <>
                <span aria-hidden>·</span>
                <span>
                  {pending === 0 ? 'No proposals yet' : `${pending} proposal${pending === 1 ? '' : 's'}`}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

/** Compact row for dashboards and lists. */
export function OpportunityRowLink({
  project: p,
  href,
  meta,
  right,
}: {
  project: Project;
  href?: string;
  meta?: React.ReactNode;
  right?: React.ReactNode;
}) {
  const t = typeOf(p.engagementType);
  const style = TYPE_STYLE[t];
  return (
    <Link href={href ?? `/opportunities/${p.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-slate-50">
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', style.soft, style.text)}>
        <style.icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-900">{p.title}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">{meta}</div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </Link>
  );
}

export { Chip };
