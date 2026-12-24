export const US_STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
  ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'],
  ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
  ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'],
  ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'],
  ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
  ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'], ['PR', 'Puerto Rico'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'],
  ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'],
  ['VA', 'Virginia'], ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
] as const;

const STATE_NAMES: Record<string, string> = Object.fromEntries(US_STATES);

export function stateName(code: string | null | undefined) {
  if (!code) return '';
  return STATE_NAMES[code] ?? code;
}

export const PRACTICE_AREAS = [
  'Social Security Disability',
  "Workers' Compensation",
  'Personal Injury',
  'Civil Litigation',
  'Insurance Defense',
  'Family Law',
  'Criminal Defense',
  'Immigration',
  'Bankruptcy',
  'Landlord-Tenant',
  'Estate Planning & Probate',
  'Real Estate',
  'Employment',
  'Corporate & Business',
  'Tax',
  'Intellectual Property',
  'Medical Malpractice',
  'Veterans Benefits',
  'Appellate',
  'Other',
] as const;

export const HEARING_TYPES = [
  'SSA disability hearing (ALJ)',
  'Status / case management conference',
  'Motion hearing',
  'Calendar / docket call',
  'Pretrial conference',
  'Arraignment',
  'Bail / bond hearing',
  'Sentencing',
  'Traffic / municipal court',
  'Eviction / landlord-tenant',
  'Family court hearing',
  "Workers' comp hearing",
  'Immigration master calendar',
  'Bankruptcy 341 meeting',
  'Deposition',
  'Mediation / settlement conference',
  'Trial',
  'Other appearance',
] as const;

export const TASK_TYPES = [
  'Brief / motion',
  'Legal research memo',
  'Pleadings / complaint',
  'Discovery',
  'Deposition prep / summary',
  'Pre-hearing brief',
  'Medical records summary',
  'Contract drafting / review',
  'Appellate brief',
  'Demand letter',
  'Document review',
  'Case management / overflow',
  'Other',
] as const;

export const APPEARANCE_MODES = {
  in_person: 'In person',
  video: 'Video',
  phone: 'Telephonic',
} as const;
export type AppearanceMode = keyof typeof APPEARANCE_MODES;

export const TIME_ZONES = ['ET', 'CT', 'MT', 'PT', 'AKT', 'HT'] as const;

export const ENGAGEMENT_TYPES = ['hearing', 'project', 'hourly', 'subscription'] as const;
export type EngagementType = (typeof ENGAGEMENT_TYPES)[number];

export const ENGAGEMENT: Record<
  EngagementType,
  { label: string; short: string; blurb: string; rateType: 'flat' | 'hourly' | 'monthly'; rateUnit: string }
> = {
  hearing: {
    label: 'Hearing coverage',
    short: 'Hearing',
    blurb: 'An attorney appears for you: in person, by video or by phone. Flat fee per appearance.',
    rateType: 'flat',
    rateUnit: 'per appearance',
  },
  project: {
    label: 'Flat-fee project',
    short: 'Project',
    blurb: 'A defined piece of work, such as a brief, memo or discovery set, for one fixed price.',
    rateType: 'flat',
    rateUnit: 'flat fee',
  },
  hourly: {
    label: 'Hourly engagement',
    short: 'Hourly',
    blurb: 'Open-ended work billed by the hour. The attorney logs time and you approve it.',
    rateType: 'hourly',
    rateUnit: '/hr',
  },
  subscription: {
    label: 'Monthly subscription',
    short: 'Subscription',
    blurb: 'A standing block of hours every month for a fixed monthly fee: overflow help on retainer.',
    rateType: 'monthly',
    rateUnit: '/mo',
  },
};

export function isEngagementType(v: unknown): v is EngagementType {
  return typeof v === 'string' && (ENGAGEMENT_TYPES as readonly string[]).includes(v);
}

export const STATUS_LABEL: Record<string, string> = {
  open: 'Open',
  matched: 'In progress',
  in_progress: 'In progress',
  delivered: 'Awaiting approval',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
  accepted: 'Hired',
  rejected: 'Not selected',
  withdrawn: 'Withdrawn',
  submitted: 'Submitted',
  approved: 'Approved',
  paid: 'Paid',
};
