import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from './db';
import * as schema from './schema';

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || undefined,
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  user: {
    // Keys are Drizzle schema keys; the schema maps them to snake_case columns.
    additionalFields: {
      role: { type: 'string', defaultValue: 'hiring' },
      firstName: { type: 'string', required: false },
      lastName: { type: 'string', required: false },
      firmName: { type: 'string', required: false },
      barState: { type: 'string', required: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (data) => {
          // Sign-up input is client-controlled: only allow the two public roles.
          const role = data.role === 'freelance' ? 'freelance' : 'hiring';
          const [first, ...rest] = String(data.name ?? '').trim().split(/\s+/);
          return {
            data: {
              ...data,
              role,
              firstName: data.firstName || first || null,
              lastName: data.lastName || rest.join(' ') || null,
            },
          };
        },
      },
    },
  },
});

export const googleSignInEnabled = googleConfigured;

export type Session = typeof auth.$Infer.Session;
