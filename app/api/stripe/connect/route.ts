import { payoutOnboardingLink } from '@/lib/payments';
import { getCurrentUser } from '@/lib/session';
import { absoluteUrl, paymentsEnabled } from '@/lib/config';

// Stripe sends attorneys here when an onboarding link has expired; hand them a fresh one.
export async function GET() {
  const u = await getCurrentUser();
  if (!u) return Response.redirect(absoluteUrl('/sign-in?next=%2Fpayments'), 303);
  if (!paymentsEnabled()) return Response.redirect(absoluteUrl('/payments'), 303);
  try {
    return Response.redirect(await payoutOnboardingLink(u), 303);
  } catch (e) {
    console.error('payout onboarding link failed', e);
    return Response.redirect(absoluteUrl('/payments?payouts=error'), 303);
  }
}
