// Optional services switch on when their environment variables are set. With
// none of them, LexBridge runs as a plain marketplace: in-app notifications
// only, files stored in Postgres, and no payments.

export function appUrl() {
  const url = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  return url.replace(/\/+$/, '');
}

export function absoluteUrl(path: string) {
  return `${appUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export const paymentsEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

export const DEFAULT_FEE_PERCENT = 10;

/**
 * Service fee charged to the hiring attorney on top of the attorney's rate, in
 * percent. 10% unless PLATFORM_FEE_PERCENT says otherwise (0 turns it off).
 */
export function platformFeePercent() {
  const raw = process.env.PLATFORM_FEE_PERCENT?.trim();
  if (!raw) return DEFAULT_FEE_PERCENT;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : DEFAULT_FEE_PERCENT;
}

/** Emails listed in ADMIN_EMAILS (comma separated) can review bar verifications. */
export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}
