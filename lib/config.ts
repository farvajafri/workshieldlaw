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

/** Service fee charged to the hiring attorney on top of the attorney's rate, in percent. */
export function platformFeePercent() {
  const n = Number(process.env.PLATFORM_FEE_PERCENT ?? 0);
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : 0;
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
