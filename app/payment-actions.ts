'use server';

import { eq } from 'drizzle-orm';
import { redirect, unstable_rethrow } from 'next/navigation';
import { db } from '@/lib/db';
import { projects } from '@/lib/schema';
import { getCurrentUser } from '@/lib/session';
import { paymentsEnabled } from '@/lib/config';
import {
  PaymentError,
  escrowCheckout,
  hourlyCheckout,
  payoutDashboardLink,
  payoutOnboardingLink,
  subscriptionCheckout,
} from '@/lib/payments';
import type { ActionState } from './actions';

async function go(make: () => Promise<string>): Promise<ActionState> {
  if (!paymentsEnabled()) return { error: 'Payments aren’t switched on for this site yet.' };
  let url: string;
  try {
    url = await make();
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof PaymentError) return { error: e.message };
    console.error('payment action failed', e);
    return { error: 'We couldn’t reach the payment processor. Please try again.' };
  }
  redirect(url);
}

async function ownedEngagement(fd: FormData) {
  const u = await getCurrentUser();
  if (!u) redirect('/sign-in');
  const [p] = await db.select().from(projects).where(eq(projects.id, String(fd.get('projectId') ?? '')));
  if (!p || p.clientId !== u.id) throw new PaymentError('Only the poster can pay for this engagement.');
  if (!['in_progress', 'matched', 'delivered', 'completed'].includes(p.status ?? '')) {
    throw new PaymentError('This engagement isn’t active.');
  }
  return p;
}

export async function startPayouts(): Promise<ActionState> {
  const u = await getCurrentUser();
  if (!u) redirect('/sign-in');
  return go(() => payoutOnboardingLink(u));
}

export async function openPayoutDashboard(): Promise<ActionState> {
  const u = await getCurrentUser();
  if (!u) redirect('/sign-in');
  return go(() => payoutDashboardLink(u));
}

export async function fundEngagement(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return go(async () => escrowCheckout(await ownedEngagement(fd)));
}

export async function payApprovedTime(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return go(async () => hourlyCheckout(await ownedEngagement(fd)));
}

export async function startMonthlyBilling(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return go(async () => subscriptionCheckout(await ownedEngagement(fd)));
}
