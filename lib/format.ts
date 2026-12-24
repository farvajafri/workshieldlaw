import { APPEARANCE_MODES, ENGAGEMENT, isEngagementType, stateName } from './constants';

export function money(value: string | number | null | undefined, opts: { cents?: boolean } = {}) {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: opts.cents || n % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function parseList(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function displayName(u: { firstName?: string | null; lastName?: string | null; name?: string | null }) {
  const full = [u.firstName, u.lastName].filter(Boolean).join(' ');
  return full || u.name || 'Attorney';
}

export function initials(u: { firstName?: string | null; lastName?: string | null; name?: string | null }) {
  const name = displayName(u);
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/** A YYYY-MM-DD string as a local calendar date (no timezone shift). */
export function parseDay(day: string | null | undefined): Date | null {
  if (!day) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatDay(day: string | null | undefined, style: 'short' | 'long' = 'short') {
  const d = parseDay(day);
  if (!d) return '';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    year: style === 'long' ? 'numeric' : undefined,
  });
}

export function formatTime(time: string | null | undefined, tz?: string | null) {
  if (!time) return '';
  const m = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!m) return time;
  const h = Number(m[1]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}${tz ? ` ${tz}` : ''}`;
}

/** Whole days from today to a YYYY-MM-DD date (negative if past). */
export function daysUntil(day: string | null | undefined, now = new Date()) {
  const d = parseDay(day);
  if (!d) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}

export function relativeDay(day: string | null | undefined) {
  const n = daysUntil(day);
  if (n === null) return '';
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0) return `${-n} days ago`;
  if (n < 14) return `In ${n} days`;
  return `In ${Math.round(n / 7)} weeks`;
}

export function timeAgo(date: Date | string | null | undefined) {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function location(p: { county?: string | null; state?: string | null }, long = false) {
  const st = long ? stateName(p.state) : p.state;
  return [p.county, st].filter(Boolean).join(', ');
}

export function appearanceLabel(mode: string | null | undefined) {
  if (!mode) return '';
  return APPEARANCE_MODES[mode as keyof typeof APPEARANCE_MODES] ?? mode;
}

type Priced = {
  engagementType: string;
  budget: string | null;
  estimatedHours?: number | null;
  hoursPerMonth?: number | null;
};

/** Headline price for an opportunity, e.g. "$150" + "per appearance". */
export function priceParts(p: Priced): { amount: string; unit: string; detail?: string } {
  const type = isEngagementType(p.engagementType) ? p.engagementType : 'project';
  const unit = ENGAGEMENT[type].rateUnit;
  if (!p.budget) return { amount: 'Open', unit: 'to proposals' };
  const amount = money(p.budget);
  if (type === 'hourly' && p.estimatedHours) return { amount, unit, detail: `~${p.estimatedHours} hrs` };
  if (type === 'subscription' && p.hoursPerMonth) return { amount, unit, detail: `${p.hoursPerMonth} hrs/mo` };
  return { amount, unit };
}

export function rateLabel(rate: string | number | null | undefined, rateType: string | null | undefined) {
  if (rate === null || rate === undefined || rate === '') return 'No rate given';
  const amount = money(rate);
  if (rateType === 'hourly') return `${amount}/hr`;
  if (rateType === 'monthly') return `${amount}/mo`;
  return amount;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}
