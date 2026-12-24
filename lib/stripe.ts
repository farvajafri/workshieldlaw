import 'server-only';
import Stripe from 'stripe';
import { platformFeePercent } from './config';

let client: Stripe | null = null;

export function stripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('Payments are not configured (STRIPE_SECRET_KEY is missing).');
  // STRIPE_API_BASE points the client at stripe-mock for local testing.
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;
  client = new Stripe(
    key,
    base
      ? { host: base.hostname, port: base.port, protocol: base.protocol === 'http:' ? 'http' : 'https', maxNetworkRetries: 2 }
      : { maxNetworkRetries: 2 },
  );
  return client;
}

/** Dollars (string or number) to integer cents. */
export const cents = (dollars: string | number) => Math.round(Number(dollars) * 100);

/** The service fee charged on top of an attorney's rate, in dollars. */
export function feeFor(amount: string | number) {
  return Math.round(Number(amount) * platformFeePercent()) / 100;
}

export type { Stripe };
