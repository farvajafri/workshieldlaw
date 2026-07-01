import { sql } from 'drizzle-orm';
import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  numeric,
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
  // Extended fields
  role: text('role').default('hiring'), // 'hiring' | 'freelance' | 'admin'
  firstName: text('first_name'),
  lastName: text('last_name'),
  barNumber: text('bar_number'),
  barState: text('bar_state'),
  practiceAreas: text('practice_areas'), // JSON array stored as text
  bio: text('bio'),
  yearsExperience: integer('years_experience'),
  lawSchool: text('law_school'),
  firmName: text('firm_name'),
  phone: text('phone'),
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

// ─── Core platform tables ─────────────────────────────────────────────────────
export const projects = pgTable('lb_projects', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  practiceArea: text('practice_area').notNull(),
  projectType: text('project_type').notNull(), // brief, memo, contract, research, discovery, other
  deadline: text('deadline'), // ISO date string
  budget: numeric('budget', { precision: 10, scale: 2 }),
  budgetType: text('budget_type').default('flat'), // flat | hourly
  status: text('status').default('open'), // open | matched | in_progress | completed | cancelled
  visibility: text('visibility').default('public'), // public | private
  applicantCount: integer('applicant_count').default(0),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const applications = pgTable('lb_applications', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  freelancerId: text('freelancer_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  coverLetter: text('cover_letter'),
  proposedRate: numeric('proposed_rate', { precision: 10, scale: 2 }),
  rateType: text('rate_type').default('flat'), // flat | hourly
  status: text('status').default('pending'), // pending | accepted | rejected | withdrawn
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const matches = pgTable('lb_matches', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id),
  freelancerId: text('freelancer_id').notNull().references(() => user.id),
  matchedAt: timestamp('matched_at').notNull().defaultNow(),
  status: text('status').default('active'), // active | completed | cancelled
  completedAt: timestamp('completed_at'),
});
