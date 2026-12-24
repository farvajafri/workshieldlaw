import { handleStripeEvent } from '@/lib/payments';
import { stripe } from '@/lib/stripe';

export const maxDuration = 60;

// Two Stripe event destinations point here (see README): one for your account's
// events and one for connected accounts' account.updated. Each has its own signing
// secret; STRIPE_WEBHOOK_SECRET holds both, comma separated.
export async function POST(request: Request) {
  const secrets = (process.env.STRIPE_WEBHOOK_SECRET ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!secrets.length || !process.env.STRIPE_SECRET_KEY) return new Response('Payments are not configured', { status: 503 });
  const signature = request.headers.get('stripe-signature');
  if (!signature) return new Response('Missing signature', { status: 400 });

  const body = await request.text();
  let event;
  for (const secret of secrets) {
    try {
      event = stripe().webhooks.constructEvent(body, signature, secret);
      break;
    } catch {
      // try the next secret
    }
  }
  if (!event) return new Response('Invalid signature', { status: 400 });
  try {
    await handleStripeEvent(event);
  } catch (e) {
    // A 500 makes Stripe retry the event later.
    console.error('stripe webhook failed', event.type, event.id, e);
    return new Response('Webhook handler failed', { status: 500 });
  }
  return Response.json({ received: true });
}
