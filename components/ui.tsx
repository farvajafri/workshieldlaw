import Link from 'next/link';
import clsx from 'clsx';
import { Clock, FileText, Gavel, Repeat, Star } from 'lucide-react';
import { ENGAGEMENT, STATUS_LABEL, isEngagementType, type EngagementType } from '@/lib/constants';
import { initials } from '@/lib/format';

export const cn = clsx;

// ─── buttons ─────────────────────────────────────────────────────────────────
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';
type Size = 'sm' | 'md' | 'lg';

export function btn(variant: Variant = 'primary', size: Size = 'md', extra?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20 whitespace-nowrap',
    {
      primary: 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500',
      secondary: 'border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900',
      ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
      danger: 'border border-red-200 bg-white text-red-600 hover:bg-red-50',
      dark: 'bg-slate-900 text-white hover:bg-slate-800',
    }[variant],
    { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' }[size],
    extra,
  );
}

// ─── engagement types ────────────────────────────────────────────────────────
export const TYPE_STYLE: Record<
  EngagementType,
  { icon: typeof Gavel; chip: string; dot: string; soft: string; text: string; ring: string }
> = {
  hearing: {
    icon: Gavel,
    chip: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    dot: 'bg-amber-500',
    soft: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-500',
  },
  project: {
    icon: FileText,
    chip: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    dot: 'bg-indigo-500',
    soft: 'bg-indigo-50',
    text: 'text-indigo-700',
    ring: 'ring-indigo-500',
  },
  hourly: {
    icon: Clock,
    chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    soft: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-500',
  },
  subscription: {
    icon: Repeat,
    chip: 'bg-violet-50 text-violet-700 ring-violet-600/20',
    dot: 'bg-violet-500',
    soft: 'bg-violet-50',
    text: 'text-violet-700',
    ring: 'ring-violet-500',
  },
};

export function typeOf(t: string): EngagementType {
  return isEngagementType(t) ? t : 'project';
}

export function TypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = TYPE_STYLE[typeOf(type)].icon;
  return <Icon className={className ?? 'h-4 w-4'} aria-hidden />;
}

export function TypeBadge({ type, long }: { type: string; long?: boolean }) {
  const t = typeOf(type);
  const s = TYPE_STYLE[t];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', s.chip)}>
      <s.icon className="h-3.5 w-3.5" aria-hidden />
      {long ? ENGAGEMENT[t].label : ENGAGEMENT[t].short}
    </span>
  );
}

// ─── status ──────────────────────────────────────────────────────────────────
const STATUS_STYLE: Record<string, string> = {
  open: 'bg-green-50 text-green-700 ring-green-600/20',
  in_progress: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  matched: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  delivered: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  completed: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  cancelled: 'bg-slate-50 text-slate-500 ring-slate-400/20',
  pending: 'bg-yellow-50 text-yellow-800 ring-yellow-600/20',
  accepted: 'bg-green-50 text-green-700 ring-green-600/20',
  rejected: 'bg-slate-50 text-slate-500 ring-slate-400/20',
  withdrawn: 'bg-slate-50 text-slate-500 ring-slate-400/20',
  submitted: 'bg-yellow-50 text-yellow-800 ring-yellow-600/20',
  approved: 'bg-green-50 text-green-700 ring-green-600/20',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

export function StatusBadge({ status, label }: { status: string | null; label?: string }) {
  const s = status ?? 'open';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        STATUS_STYLE[s] ?? STATUS_STYLE.completed,
      )}
    >
      {label ?? STATUS_LABEL[s] ?? s}
    </span>
  );
}

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700', className)}>
      {children}
    </span>
  );
}

// ─── people ──────────────────────────────────────────────────────────────────
const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-800',
  'bg-violet-100 text-violet-700',
  'bg-sky-100 text-sky-700',
  'bg-rose-100 text-rose-700',
];

export function Avatar({
  person,
  size = 'md',
}: {
  person: { id?: string; firstName?: string | null; lastName?: string | null; name?: string | null };
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const key = person.id ?? person.name ?? '';
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold',
        AVATAR_COLORS[hash % AVATAR_COLORS.length],
        { sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm', xl: 'h-20 w-20 text-2xl' }[size],
      )}
      aria-hidden
    >
      {initials(person)}
    </span>
  );
}

export function Stars({ rating, count, size = 'sm' }: { rating: number | null; count?: number; size?: 'sm' | 'md' }) {
  if (!rating) return <span className="text-xs text-slate-400">No reviews yet</span>;
  const px = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
      <span className="inline-flex" aria-label={`${rating.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(px, i <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200')}
            aria-hidden
          />
        ))}
      </span>
      <span className="font-semibold text-slate-800">{rating.toFixed(1)}</span>
      {count !== undefined && <span className="text-slate-400">({count})</span>}
    </span>
  );
}

// ─── layout pieces ───────────────────────────────────────────────────────────
export function Card({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={cn('rounded-xl border border-slate-200 bg-white shadow-xs', id && 'scroll-mt-6', className)}>
      {children}
    </div>
  );
}

export function CardHeader({ title, action, sub }: { title: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: typeof Gavel;
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-slate-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  href,
  tone = 'slate',
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  href?: string;
  tone?: 'slate' | 'indigo' | 'amber' | 'emerald' | 'violet';
}) {
  const inner = (
    <>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div
        className={cn('mt-1 text-2xl font-semibold tabular-nums tracking-tight', {
          slate: 'text-slate-900',
          indigo: 'text-indigo-600',
          amber: 'text-amber-600',
          emerald: 'text-emerald-600',
          violet: 'text-violet-600',
        }[tone])}
      >
        {value}
      </div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </>
  );
  const cls = 'block rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs';
  return href ? (
    <Link href={href} className={cn(cls, 'transition hover:border-slate-300 hover:shadow-sm')}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Tabs({
  tabs,
  active,
}: {
  tabs: { key: string; label: React.ReactNode; href: string; count?: number }[];
  active: string;
}) {
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto border-b border-slate-200" aria-label="Tabs">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition',
              on ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums',
                  on ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600',
                )}
              >
                {t.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function Logo({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
          <path d="M3 17c3-6 6-9 9-9s6 3 9 9" strokeLinecap="round" />
          <path d="M7 17v-4M12 17V8M17 17v-4" strokeLinecap="round" />
          <path d="M2 17h20" strokeLinecap="round" />
        </svg>
      </span>
      <span className={cn('text-[17px] font-bold tracking-tight', dark ? 'text-white' : 'text-slate-900')}>LexBridge</span>
    </span>
  );
}

export function KeyValue({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}
