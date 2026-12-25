# LexBridge

A marketplace where attorneys hire other attorneys. Four ways to engage:

| Type | What it's for | Pricing |
| --- | --- | --- |
| **Hearing coverage** | Appearance counsel for a hearing, deposition or conference, in person, by video or by phone. Instant book lets the first licensed attorney claim it. | Flat fee per appearance |
| **Flat-fee project** | A defined deliverable: a brief, a motion, research. | Flat fee |
| **Hourly engagement** | Open-ended work billed by the hour, with a time log the poster approves. | Hourly rate |
| **Monthly subscription** | Ongoing overflow help: a set number of hours each month. | Monthly retainer |

One account can both hire and take work. Confidential case details stay hidden until an attorney is hired.

Also built in:

- **Notifications**: an in-app inbox for proposals, hires, messages, deliveries, payments and hearing reminders, plus email when configured. Each person can turn email off in their profile.
- **Bar verification**: attorneys submit their bar state and number; an admin checks them and approves or declines. Verified attorneys get a badge, and posters can open a posting to verified attorneys only.
- **Files**: posting documents (shared with applicants, or confidential until hire), work product, and attachments in message threads.
- **Payments** (Stripe Connect): flat-fee work and appearances are funded at hire, held, and released to the attorney when the poster marks the work complete. Approved hourly time is paid straight through, and subscriptions bill monthly.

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

`npm run db:push` is additive against an existing LexBridge database: it adds columns and the `lb_messages`, `lb_time_entries`, `lb_reviews`, `lb_notifications`, `lb_attachments`, `lb_file_blobs` and `lb_payments` tables. Review its prompts before confirming in production.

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

## Optional services

Each switches on when its settings are present. With none of them, LexBridge still runs: notifications stay in the app, files are stored in Postgres (4 MB each), and nothing involves money.

| Setting | What it does |
| --- | --- |
| `ADMIN_EMAILS` | Comma-separated emails that can open `/admin` to review bar verifications. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sends notification emails through [Resend](https://resend.com). `EMAIL_FROM` is e.g. `LexBridge <notifications@yourdomain.com>` on a domain verified in Resend. |
| `CRON_SECRET` | Protects `/api/cron`, which sends next-day hearing reminders and retries emails that failed. `vercel.json` runs it daily; Vercel sends the secret automatically. |
| `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Stores files in S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2…) instead of Postgres, up to 25 MB each. Add `S3_ENDPOINT` (e.g. `https://<account>.r2.cloudflarestorage.com`) for anything but AWS, and `S3_REGION` for AWS regions other than `us-east-1`. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Turns on payments. |
| `PLATFORM_FEE_PERCENT` | Service fee charged to the hiring attorney on top of the attorney's rate. Default `10`; set `0` to charge no fee. |

### Files in S3 or R2

The bucket stays private. Browsers upload and download through short-lived signed URLs, so the bucket needs a CORS rule for your site:

```json
[{ "AllowedOrigins": ["https://your-site.com"], "AllowedMethods": ["PUT", "GET"], "AllowedHeaders": ["*"], "MaxAgeSeconds": 3000 }]
```

### Payments

1. In the Stripe dashboard, turn on **Connect**. Attorneys get Stripe-hosted onboarding and an Express dashboard; LexBridge never sees bank details.
2. Add two event destinations, both pointing at `https://your-site.com/api/stripe/webhook`:
   - **Your account**: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `invoice.paid`, `customer.subscription.deleted`, `charge.refunded`
   - **Connected accounts**: `account.updated`
3. Set `STRIPE_WEBHOOK_SECRET` to both signing secrets, comma separated: `whsec_aaa,whsec_bbb`.

How money moves:

- **Flat fee and hearings**: the poster pays through Stripe Checkout after hiring. LexBridge holds the funds and transfers them to the attorney when the poster marks the work complete. Work can't be marked complete until it's funded.
- **Hourly**: the poster pays for approved time; it goes straight to the attorney.
- **Subscriptions**: Stripe bills the poster monthly; when each invoice is paid, LexBridge transfers the attorney's exact monthly rate. Ending the engagement stops billing at the end of the paid month; a fixed term ends on its own.
- Attorneys must finish payout setup before they can apply or claim work while payments are on.
- The attorney always receives the full agreed rate. The service fee (10% by default) is added to what the poster pays, and Stripe's processing fees come out of LexBridge's share of it.
- Refunds and disputes are handled in the Stripe dashboard. A full refund of held escrow marks it refunded, so it is never released.

For local testing, `STRIPE_API_BASE=http://localhost:12111` points the app at [stripe-mock](https://github.com/stripe/stripe-mock).

## Where things live

- `app/(site)`: the public landing page
- `app/(auth)`: sign in and sign up
- `app/(app)`: the signed-in app (dashboard, find work, post work, postings, my work, messages, attorney directory, profile)
- `app/actions.ts`: marketplace mutations; `app/file-actions.ts` and `app/payment-actions.ts`: uploads and payments
- `app/api`: file downloads and uploads, Stripe webhook and payout links, cron, badge counts
- `lib/schema.ts`: database schema; `lib/data.ts`: queries
- `lib/notify.ts` and `lib/email.ts`: notifications and email; `lib/storage.ts` and `lib/files.ts`: file storage and access rules; `lib/payments.ts`: Stripe
- `proxy.ts`: sends signed-out visitors to `/sign-in`

Old WorkShield and `/attorneys/*` URLs redirect permanently to their new homes (see `next.config.ts`).
