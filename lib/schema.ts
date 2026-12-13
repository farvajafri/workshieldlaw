import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  numeric,
  index,
} from 'drizzle-orm/pg-core';

// ─── Better Auth tables (lb_ prefixed) ───────────────────────────────────────
export const user = pgTable('lb_user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  // Profile
  role: text('role').default('hiring'), // default dashboard view: 'hiring' | 'freelance'
  firstName: text('first_name'),
  lastName: text('last_name'),
  headline: text('headline'),
  barNumber: text('bar_number'),
  barState: text('bar_state'), // primary bar admission (2-letter code)
  barAdmissions: text('bar_admissions'), // JSON array of additional state codes
  practiceAreas: text('practice_areas'), // JSON array of practice area labels
  bio: text('bio'),
  yearsExperience: integer('years_experience'),
  lawSchool: text('law_school'),
  firmName: text('firm_name'),
  city: text('city'),
  phone: text('phone'),
  hourlyRate: numeric('hourly_rate', { precision: 10, scale: 2 }),
  coversHearings: boolean('covers_hearings').default(false),
  hearingStates: text('hearing_states'), // JSON array of state codes covered for appearances
  verified: integer('verified').default(0), // 0 = pending, 1 = verified
  onboardingComplete: integer('onboarding_complete').default(0),
});

export const session = pgTable('lb_session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('lb_account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = pgTable('lb_verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// ─── Marketplace ─────────────────────────────────────────────────────────────
// An opportunity is anything a hiring attorney posts. Four engagement types:
//   hearing      – appearance coverage, flat fee per appearance
//   project      – flat-fee project (brief, memo, discovery…)
//   hourly       – hourly engagement, attorney logs time
//   subscription – monthly retainer: fixed monthly fee for a block of hours
// The table keeps its original name so existing rows survive the migration.
export const projects = pgTable(
  'lb_projects',
  {
    id: text('id').primaryKey(),
    clientId: text('client_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    engagementType: text('engagement_type').notNull().default('project'),
    title: text('title').notNull(),
    description: text('description').notNull(),
    practiceArea: text('practice_area').notNull(),
    projectType: text('project_type').notNull(), // task type, or hearing type for hearings
    state: text('state'), // jurisdiction, 2-letter code
    county: text('county'), // county / city
    deadline: text('deadline'), // YYYY-MM-DD: due date for projects
    // Compensation. budgetType: flat | hourly | monthly
    budget: numeric('budget', { precision: 10, scale: 2 }),
    budgetType: text('budget_type').default('flat'),
    estimatedHours: integer('estimated_hours'),
    hoursPerMonth: integer('hours_per_month'),
    termMonths: integer('term_months'), // null = ongoing
    startDate: text('start_date'),
    // Hearing coverage
    hearingDate: text('hearing_date'), // YYYY-MM-DD
    hearingTime: text('hearing_time'), // HH:MM (24h)
    timeZone: text('time_zone'),
    appearanceMode: text('appearance_mode'), // in_person | video | phone
    courtName: text('court_name'),
    instantBook: boolean('instant_book').default(false), // first qualified attorney to claim it is hired
    confidentialDetails: text('confidential_details'), // only the poster and the hired attorney see this
    // Lifecycle. status: open | in_progress | delivered | completed | cancelled
    status: text('status').default('open'),
    visibility: text('visibility').default('public'),
    applicantCount: integer('applicant_count').default(0),
    notes: text('notes'),
    hiredId: text('hired_id').references(() => user.id, { onDelete: 'set null' }),
    hiredAt: timestamp('hired_at'),
    agreedRate: numeric('agreed_rate', { precision: 10, scale: 2 }),
    report: text('report'), // delivery note / hearing outcome report
    nextDate: text('next_date'), // next hearing date reported after an appearance
    deliveredAt: timestamp('delivered_at'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('lb_projects_status_idx').on(t.status),
    index('lb_projects_client_idx').on(t.clientId),
    index('lb_projects_hired_idx').on(t.hiredId),
  ],
);

// Proposals (bids) on an opportunity.
export const applications = pgTable(
  'lb_applications',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    freelancerId: text('freelancer_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    coverLetter: text('cover_letter'),
    proposedRate: numeric('proposed_rate', { precision: 10, scale: 2 }),
    rateType: text('rate_type').default('flat'), // flat | hourly | monthly
    estimatedHours: integer('estimated_hours'),
    status: text('status').default('pending'), // pending | accepted | rejected | withdrawn
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('lb_applications_project_idx').on(t.projectId),
    index('lb_applications_freelancer_idx').on(t.freelancerId),
  ],
);

// Legacy table from the first LexBridge build. Unused: hires are recorded on
// lb_projects.hired_id. Kept so schema pushes don't try to drop it.
export const matches = pgTable('lb_matches', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id),
  freelancerId: text('freelancer_id').notNull().references(() => user.id),
  matchedAt: timestamp('matched_at').notNull().defaultNow(),
  status: text('status').default('active'),
  completedAt: timestamp('completed_at'),
});

// A message thread is keyed by (projectId, attorneyId): the poster talks to
// one attorney (an applicant or the hired attorney) about one opportunity.
export const messages = pgTable(
  'lb_messages',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    attorneyId: text('attorney_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    senderId: text('sender_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('lb_messages_thread_idx').on(t.projectId, t.attorneyId)],
);

// Time logged against hourly and subscription engagements.
export const timeEntries = pgTable(
  'lb_time_entries',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    attorneyId: text('attorney_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    workDate: text('work_date').notNull(), // YYYY-MM-DD
    hours: numeric('hours', { precision: 6, scale: 2 }).notNull(),
    description: text('description').notNull(),
    status: text('status').default('submitted'), // submitted | approved | disputed
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('lb_time_entries_project_idx').on(t.projectId)],
);

export const reviews = pgTable(
  'lb_reviews',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    reviewerId: text('reviewer_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    revieweeId: text('reviewee_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(), // 1–5
    comment: text('comment'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('lb_reviews_reviewee_idx').on(t.revieweeId)],
);

export type User = typeof user.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type Review = typeof reviews.$inferSelect;
