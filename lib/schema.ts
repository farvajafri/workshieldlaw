import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  numeric,
  index,
  uniqueIndex,
  customType,
} from 'drizzle-orm/pg-core';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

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
  verified: integer('verified').default(0), // 1 = bar admission verified by an admin (drives the badge)
  // Bar verification workflow: none | pending | verified | rejected
  verificationStatus: text('verification_status').default('none'),
  verificationNote: text('verification_note'), // reason shown to the attorney when rejected
  verificationRequestedAt: timestamp('verification_requested_at'),
  verifiedAt: timestamp('verified_at'),
  onboardingComplete: integer('onboarding_complete').default(0),
  emailNotifications: boolean('email_notifications').default(true),
  // Stripe: connected account for payouts (attorneys), customer for paying (posters)
  stripeAccountId: text('stripe_account_id'),
  payoutsEnabled: boolean('payouts_enabled').default(false),
  stripeCustomerId: text('stripe_customer_id'),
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
    verifiedOnly: boolean('verified_only').default(false), // only bar-verified attorneys may apply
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
    stripeSubscriptionId: text('stripe_subscription_id'), // monthly billing for subscriptions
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
    status: text('status').default('submitted'), // submitted | approved | paid | disputed
    paymentId: text('payment_id'), // set while a payment for this entry is in checkout, and once paid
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

// In-app notifications. Each row also tracks its email copy, so an email that
// fails or is cut off is retried by the cron route instead of being lost.
export const notifications = pgTable(
  'lb_notifications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    title: text('title').notNull(),
    body: text('body'),
    href: text('href').notNull(),
    projectId: text('project_id').references(() => projects.id, { onDelete: 'cascade' }),
    // Groups repeats: one unread notification per message thread, one reminder per hearing.
    groupKey: text('group_key'),
    readAt: timestamp('read_at'),
    // pending | sending | sent | failed | skipped
    emailStatus: text('email_status').notNull().default('skipped'),
    emailAttempts: integer('email_attempts').notNull().default(0),
    emailedAt: timestamp('emailed_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('lb_notifications_user_idx').on(t.userId, t.createdAt),
    index('lb_notifications_email_idx').on(t.emailStatus),
    index('lb_notifications_group_idx').on(t.userId, t.groupKey),
  ],
);

// Files. scope: public (anyone who can see the posting) | private (poster + hired
// attorney) | thread (poster + the thread's attorney). Bytes live in S3-compatible
// storage when it is configured, otherwise in lb_file_blobs.
export const attachments = pgTable(
  'lb_attachments',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    uploaderId: text('uploader_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(), // posting | delivery | message
    scope: text('scope').notNull(),
    attorneyId: text('attorney_id').references(() => user.id, { onDelete: 'cascade' }), // thread scope
    messageId: text('message_id').references(() => messages.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    size: integer('size').notNull(),
    contentType: text('content_type').notNull(),
    storage: text('storage').notNull(), // s3 | db
    storageKey: text('storage_key').notNull(),
    status: text('status').notNull().default('pending'), // pending | ready
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('lb_attachments_project_idx').on(t.projectId), index('lb_attachments_message_idx').on(t.messageId)],
);

export const fileBlobs = pgTable('lb_file_blobs', {
  attachmentId: text('attachment_id')
    .primaryKey()
    .references(() => attachments.id, { onDelete: 'cascade' }),
  data: bytea('data').notNull(),
});

// Money movements through Stripe. Amounts are dollars; amount is what the
// attorney receives, fee is the service fee charged to the poster on top.
//   escrow:       flat fee and hearing engagements. Paid into LexBridge at hire,
//                 transferred to the attorney when the poster marks it complete.
//   hourly:       approved time, paid straight through to the attorney.
//   subscription: one row per paid monthly invoice.
export const payments = pgTable(
  'lb_payments',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    payerId: text('payer_id').notNull().references(() => user.id),
    payeeId: text('payee_id').notNull().references(() => user.id),
    kind: text('kind').notNull(), // escrow | hourly | subscription
    amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
    fee: numeric('fee', { precision: 10, scale: 2 }).notNull().default('0'),
    // pending (checkout open) | held (escrow funded) | releasing | released | paid | refunded | expired | failed
    status: text('status').notNull().default('pending'),
    checkoutSessionId: text('checkout_session_id'),
    checkoutUrl: text('checkout_url'),
    paymentIntentId: text('payment_intent_id'),
    chargeId: text('charge_id'),
    transferId: text('transfer_id'),
    invoiceId: text('invoice_id'),
    description: text('description'),
    paidAt: timestamp('paid_at'),
    releasedAt: timestamp('released_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('lb_payments_project_idx').on(t.projectId),
    index('lb_payments_session_idx').on(t.checkoutSessionId),
    uniqueIndex('lb_payments_invoice_idx').on(t.invoiceId),
  ],
);

export type User = typeof user.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Attachment = typeof attachments.$inferSelect;
export type Payment = typeof payments.$inferSelect;
