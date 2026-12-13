# LexBridge

A marketplace where attorneys hire other attorneys. Four ways to engage:

| Type | What it's for | Pricing |
| --- | --- | --- |
| **Hearing coverage** | Appearance counsel for a hearing, deposition or conference, in person, by video or by phone. Instant book lets the first licensed attorney claim it. | Flat fee per appearance |
| **Flat-fee project** | A defined deliverable: a brief, a motion, research. | Flat fee |
| **Hourly engagement** | Open-ended work billed by the hour, with a time log the poster approves. | Hourly rate |
| **Monthly subscription** | Ongoing overflow help: a set number of hours each month. | Monthly retainer |

One account can both hire and take work. Confidential case details stay hidden until an attorney is hired.

## Stack

Next.js 16 (App Router, Server Actions, `proxy.ts`), Better Auth, Drizzle ORM on Postgres (Neon in production, any Postgres locally), Tailwind CSS v4.

## Setup

1. Create `.env.local`:

   ```bash
   DATABASE_URL=postgresql://user:password@localhost:5432/lexbridge   # or your Neon URL
   BETTER_AUTH_SECRET=<a long random string, e.g. from `openssl rand -base64 32`>
   BETTER_AUTH_URL=http://localhost:3000                                # the site's public URL in production
   # Optional: show "Continue with Google"
   # GOOGLE_CLIENT_ID=...
   # GOOGLE_CLIENT_SECRET=...
   ```

   Neon URLs (`*.neon.tech`) use the Neon HTTP driver. Anything else uses `pg`. Set `DB_DRIVER=neon` to force Neon.

2. Install, create the tables, and run:

   ```bash
   npm install
   npm run db:push
   npm run dev
   ```

`npm run db:push` is additive against an existing LexBridge database: it adds columns and the `lb_messages`, `lb_time_entries` and `lb_reviews` tables. Review its prompts before confirming in production.

The earlier `/attorneys` portal marked applications `accepted` without recording the hire on the project. To carry those hires over, run this once after `db:push`:

```sql
UPDATE lb_projects p
SET status = 'in_progress', hired_id = a.freelancer_id, hired_at = a.updated_at,
    agreed_rate = COALESCE(a.proposed_rate, p.budget), updated_at = NOW()
FROM (
  SELECT DISTINCT ON (project_id) project_id, freelancer_id, proposed_rate, updated_at
  FROM lb_applications WHERE status = 'accepted' ORDER BY project_id, updated_at DESC
) a
WHERE p.id = a.project_id AND p.hired_id IS NULL AND p.status IN ('open', 'matched');
```

## Where things live

- `app/(site)`: the public landing page
- `app/(auth)`: sign in and sign up
- `app/(app)`: the signed-in app (dashboard, find work, post work, postings, my work, messages, attorney directory, profile)
- `app/actions.ts`: every mutation, as Server Actions
- `lib/schema.ts`: database schema; `lib/data.ts`: queries
- `proxy.ts`: sends signed-out visitors to `/sign-in`

Old WorkShield and `/attorneys/*` URLs redirect permanently to their new homes (see `next.config.ts`).
