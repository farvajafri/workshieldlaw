import 'server-only';
import { and, desc, eq, inArray, isNull, lt, ne, or } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import { db } from './db';
import { payments, projects, timeEntries, user, type Payment, type Project, type User } from './schema';
import { absoluteUrl, platformFeePercent } from './config';
import { cents, feeFor, stripe, type Stripe } from './stripe';
import { notify } from './notify';
import { displayName, money } from './format';

export const ESCROW_TYPES = ['hearing', 'project'];
export class PaymentError extends Error {}

const engagementUrl = (id: string) => absoluteUrl(`/opportunities/${id}`);
const engagementHref = (id: string) => `/opportunities/${id}`;

async function loadUser(id: string) {
  const [u] = await db.select().from(user).where(eq(user.id, id));
  return u ?? null;
}

function customerFields(payer: User) {
  return payer.stripeCustomerId ? { customer: payer.stripeCustomerId } : { customer_email: payer.email };
}

// ─── payouts (attorneys) ─────────────────────────────────────────────────────
/** Creates the attorney's Stripe account if needed and returns an onboarding link. */
export async function payoutOnboardingLink(u: User) {
  let accountId = u.stripeAccountId;
  if (!accountId) {
    const account = await stripe().accounts.create({
      country: 'US',
      email: u.email,
      controller: {
        stripe_dashboard: { type: 'express' },
        fees: { payer: 'application' },
        losses: { payments: 'application' },
        requirement_collection: 'stripe',
      },
      capabilities: { transfers: { requested: true } },
      business_profile: { product_description: 'Contract legal services for other attorneys through LexBridge' },
      metadata: { userId: u.id },
    });
    accountId = account.id;
    await db.update(user).set({ stripeAccountId: accountId }).where(and(eq(user.id, u.id), isNull(user.stripeAccountId)));
    // A concurrent request may have won; use whatever is stored.
    accountId = (await loadUser(u.id))?.stripeAccountId ?? accountId;
  }
  const link = await stripe().accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: absoluteUrl('/api/stripe/connect'),
    return_url: absoluteUrl('/payments?payouts=return'),
  });
  return link.url;
}

export async function payoutDashboardLink(u: User) {
  if (!u.stripeAccountId) throw new PaymentError('Set up payouts first.');
  return (await stripe().accounts.createLoginLink(u.stripeAccountId)).url;
}

function accountReady(a: Stripe.Account) {
  return a.capabilities?.transfers === 'active' && a.payouts_enabled === true;
}

/** Stores whether an account can be paid, and pays out anything it was waiting for. */
export async function syncAccount(account: Stripe.Account | string) {
  const a = typeof account === 'string' ? await stripe().accounts.retrieve(account) : account;
  const ready = accountReady(a);
  const [u] = await db.update(user).set({ payoutsEnabled: ready }).where(eq(user.stripeAccountId, a.id)).returning();
  if (u && ready) await releaseWaitingEscrow(u.id);
  return ready;
}

// ─── checkout ────────────────────────────────────────────────────────────────
type Parties = { p: Project; payer: User; payee: User };

async function parties(p: Project): Promise<Parties> {
  if (!p.hiredId) throw new PaymentError('Hire an attorney first.');
  const [payer, payee] = await Promise.all([loadUser(p.clientId), loadUser(p.hiredId)]);
  if (!payer || !payee) throw new PaymentError('This engagement is missing a party.');
  return { p, payer, payee };
}

function lineItems(name: string, amount: number, fee: number, recurring?: boolean) {
  const item = (label: string, value: number) => ({
    quantity: 1,
    price_data: {
      currency: 'usd',
      unit_amount: cents(value),
      product_data: { name: label },
      ...(recurring ? { recurring: { interval: 'month' as const } } : {}),
    },
  });
  return fee > 0 ? [item(name, amount), item('LexBridge service fee', fee)] : [item(name, amount)];
}

/** Escrow for flat-fee and hearing work: paid to LexBridge now, released on completion. */
export async function escrowCheckout(project: Project) {
  if (!ESCROW_TYPES.includes(project.engagementType)) throw new PaymentError('This engagement is not paid up front.');
  const { p, payer, payee } = await parties(project);
  const existing = await db
    .select()
    .from(payments)
    .where(and(eq(payments.projectId, p.id), eq(payments.kind, 'escrow'), inArray(payments.status, ['pending', 'held', 'released'])))
    .orderBy(desc(payments.createdAt));
  if (existing.some((x) => x.status !== 'pending')) throw new PaymentError('This engagement is already funded.');
  const open = existing.find((x) => x.checkoutUrl && Date.now() - x.createdAt.getTime() < 23 * 3600_000);
  if (open?.checkoutUrl) return open.checkoutUrl;

  const amount = Number(p.agreedRate ?? p.budget ?? 0);
  if (!(amount > 0)) throw new PaymentError('This engagement has no agreed fee.');
  const fee = feeFor(amount);
  const id = uuid();
  await db.insert(payments).values({
    id,
    projectId: p.id,
    payerId: payer.id,
    payeeId: payee.id,
    kind: 'escrow',
    amount: String(amount),
    fee: String(fee),
    description: p.engagementType === 'hearing' ? 'Appearance fee' : 'Project fee',
  });
  const session = await stripe().checkout.sessions.create(
    {
      mode: 'payment',
      client_reference_id: id,
      metadata: { paymentId: id, projectId: p.id },
      line_items: lineItems(`${p.title} (${displayName(payee)})`, amount, fee),
      ...customerFields(payer),
      ...(payer.stripeCustomerId ? {} : { customer_creation: 'always' as const }),
      payment_intent_data: {
        transfer_group: `project_${p.id}`,
        description: `LexBridge escrow: ${p.title}`,
        metadata: { paymentId: id, projectId: p.id },
      },
      success_url: `${engagementUrl(p.id)}?paid={CHECKOUT_SESSION_ID}`,
      cancel_url: engagementUrl(p.id),
    },
    { idempotencyKey: `checkout_${id}` },
  );
  await db.update(payments).set({ checkoutSessionId: session.id, checkoutUrl: session.url }).where(eq(payments.id, id));
  return session.url!;
}

/** Approved, unpaid time on an hourly engagement, paid straight to the attorney. */
export async function hourlyCheckout(project: Project) {
  if (project.engagementType !== 'hourly') throw new PaymentError('Only hourly engagements are paid by approved time.');
  const { p, payer, payee } = await parties(project);
  if (!payee.stripeAccountId || !payee.payoutsEnabled) throw new PaymentError(`${displayName(payee)} hasn’t finished setting up payouts yet.`);

  // Reuse a checkout that is still open.
  const [open] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.projectId, p.id), eq(payments.kind, 'hourly'), eq(payments.status, 'pending')))
    .orderBy(desc(payments.createdAt));
  if (open?.checkoutUrl && Date.now() - open.createdAt.getTime() < 23 * 3600_000) return open.checkoutUrl;

  const id = uuid();
  const rate = Number(p.agreedRate ?? p.budget ?? 0);
  // Reserve the entries for this payment so they can't be paid twice.
  await db.insert(payments).values({
    id,
    projectId: p.id,
    payerId: payer.id,
    payeeId: payee.id,
    kind: 'hourly',
    amount: '0',
    fee: '0',
  });
  const reserved = await db
    .update(timeEntries)
    .set({ paymentId: id })
    .where(and(eq(timeEntries.projectId, p.id), eq(timeEntries.status, 'approved'), isNull(timeEntries.paymentId)))
    .returning({ hours: timeEntries.hours });
  const hours = Math.round(reserved.reduce((t, e) => t + Number(e.hours), 0) * 100) / 100;
  if (!reserved.length || !(rate > 0)) {
    await db.delete(payments).where(eq(payments.id, id));
    throw new PaymentError('There is no approved, unpaid time to pay.');
  }
  const amount = Math.round(hours * rate * 100) / 100;
  const fee = feeFor(amount);
  await db
    .update(payments)
    .set({ amount: String(amount), fee: String(fee), description: `${hours} h at ${money(rate)}/hr` })
    .where(eq(payments.id, id));
  try {
    const session = await stripe().checkout.sessions.create(
      {
        mode: 'payment',
        client_reference_id: id,
        metadata: { paymentId: id, projectId: p.id },
        line_items: lineItems(`${p.title}: ${hours} h at ${money(rate)}/hr`, amount, fee),
        ...customerFields(payer),
        ...(payer.stripeCustomerId ? {} : { customer_creation: 'always' as const }),
        payment_intent_data: {
          transfer_group: `project_${p.id}`,
          transfer_data: { destination: payee.stripeAccountId, amount: cents(amount) },
          description: `LexBridge hourly: ${p.title}`,
          metadata: { paymentId: id, projectId: p.id },
        },
        success_url: `${engagementUrl(p.id)}?paid={CHECKOUT_SESSION_ID}`,
        cancel_url: engagementUrl(p.id),
      },
      { idempotencyKey: `checkout_${id}` },
    );
    await db.update(payments).set({ checkoutSessionId: session.id, checkoutUrl: session.url }).where(eq(payments.id, id));
    return session.url!;
  } catch (e) {
    await releaseReservation(id, 'failed');
    throw e;
  }
}

/** Monthly billing for a subscription engagement; Stripe routes the attorney's share. */
export async function subscriptionCheckout(project: Project) {
  if (project.engagementType !== 'subscription') throw new PaymentError('This engagement is not a subscription.');
  if (project.stripeSubscriptionId) throw new PaymentError('Monthly billing is already set up.');
  const { p, payer, payee } = await parties(project);
  if (!payee.stripeAccountId || !payee.payoutsEnabled) throw new PaymentError(`${displayName(payee)} hasn’t finished setting up payouts yet.`);
  const amount = Number(p.agreedRate ?? p.budget ?? 0);
  if (!(amount > 0)) throw new PaymentError('This engagement has no monthly fee.');
  const fee = feeFor(amount);
  // No transfer_data here: Stripe only routes subscription money by a two-decimal
  // percentage, which would short the attorney a few cents. Each paid invoice is
  // transferred instead, for the exact agreed amount (see invoicePaid).
  const session = await stripe().checkout.sessions.create({
    mode: 'subscription',
    client_reference_id: p.id,
    metadata: { projectId: p.id, kind: 'subscription' },
    line_items: lineItems(p.hoursPerMonth ? `${p.title}: ${p.hoursPerMonth} h/month` : p.title, amount, fee, true),
    ...customerFields(payer),
    subscription_data: {
      description: `LexBridge subscription: ${p.title}`,
      metadata: { projectId: p.id, payerId: payer.id, payeeId: payee.id },
    },
    success_url: `${engagementUrl(p.id)}?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: engagementUrl(p.id),
  });
  return session.url!;
}

/** Ends monthly billing at the end of the paid month. */
export async function stopSubscriptionBilling(p: Project) {
  if (!p.stripeSubscriptionId) return;
  await stripe().subscriptions.update(p.stripeSubscriptionId, { cancel_at_period_end: true });
}

// ─── escrow release ──────────────────────────────────────────────────────────
/**
 * Transfers held escrow to the attorney. Returns 'released', 'waiting' (the
 * attorney can't receive payouts yet; released once they can) or 'none'.
 */
export async function releaseEscrow(projectId: string): Promise<'released' | 'waiting' | 'none'> {
  const stale = new Date(Date.now() - 5 * 60_000);
  const [pay] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.projectId, projectId), eq(payments.kind, 'escrow'), inArray(payments.status, ['held', 'releasing'])));
  if (!pay) return 'none';
  const payee = await loadUser(pay.payeeId);
  if (!payee?.stripeAccountId || !payee.payoutsEnabled) return 'waiting';
  // Claim the row first so two requests can't both transfer. A row left in
  // 'releasing' by a crash is retried after a few minutes; the idempotency key
  // makes Stripe return the original transfer rather than send money twice.
  const claimed = await db
    .update(payments)
    .set({ status: 'releasing', updatedAt: new Date() })
    .where(
      and(
        eq(payments.id, pay.id),
        or(eq(payments.status, 'held'), and(eq(payments.status, 'releasing'), lt(payments.updatedAt, stale))),
      ),
    )
    .returning({ id: payments.id });
  if (!claimed.length) return 'none';
  try {
    const transfer = await stripe().transfers.create(
      {
        amount: cents(pay.amount),
        currency: 'usd',
        destination: payee.stripeAccountId,
        transfer_group: `project_${projectId}`,
        ...(pay.chargeId ? { source_transaction: pay.chargeId } : {}),
        description: pay.description ?? 'LexBridge escrow release',
        metadata: { paymentId: pay.id, projectId },
      },
      { idempotencyKey: `release_${pay.id}` },
    );
    await db
      .update(payments)
      .set({ status: 'released', transferId: transfer.id, releasedAt: new Date(), updatedAt: new Date() })
      .where(eq(payments.id, pay.id));
  } catch (e) {
    await db.update(payments).set({ status: 'held', updatedAt: new Date() }).where(eq(payments.id, pay.id));
    throw e;
  }
  const [p] = await db.select().from(projects).where(eq(projects.id, projectId));
  await notify({
    userId: pay.payeeId,
    type: 'payment_released',
    title: `${money(pay.amount, { cents: true })} is on its way to you`,
    body: `Released from escrow for “${p?.title ?? 'your engagement'}”. Stripe pays it out to your bank on your payout schedule.`,
    href: '/payments',
    projectId,
  });
  return 'released';
}

async function releaseWaitingEscrow(payeeId: string) {
  const rows = await db
    .select({ projectId: payments.projectId })
    .from(payments)
    .innerJoin(projects, eq(projects.id, payments.projectId))
    .where(
      and(eq(payments.payeeId, payeeId), eq(payments.kind, 'escrow'), eq(payments.status, 'held'), eq(projects.status, 'completed')),
    );
  for (const r of rows) await releaseEscrow(r.projectId).catch((e) => console.error('release failed', r.projectId, e));
  const retainers = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.payeeId, payeeId), eq(payments.kind, 'subscription'), eq(payments.status, 'held')));
  for (const r of retainers) await transferRetainer(r.id).catch((e) => console.error('retainer transfer failed', r.id, e));
}

/** The charge behind a paid invoice, so a transfer draws on exactly those funds. */
async function invoiceCharge(invoiceId: string) {
  const list = await stripe().invoicePayments.list({ invoice: invoiceId, limit: 3 });
  const pay = (list.data.find((x) => x.status === 'paid') ?? list.data[0])?.payment;
  if (!pay) return null;
  if (pay.charge) return typeof pay.charge === 'string' ? pay.charge : pay.charge.id;
  const piId = typeof pay.payment_intent === 'string' ? pay.payment_intent : pay.payment_intent?.id;
  if (!piId) return null;
  const pi = await stripe().paymentIntents.retrieve(piId);
  return typeof pi.latest_charge === 'string' ? pi.latest_charge : (pi.latest_charge?.id ?? null);
}

/**
 * Sends one month's retainer to the attorney, for the exact agreed amount.
 * Returns false if the attorney can't receive payouts yet; it is sent once they can.
 */
async function transferRetainer(paymentId: string) {
  const [pay] = await db.select().from(payments).where(eq(payments.id, paymentId));
  if (!pay || pay.kind !== 'subscription') return false;
  const payee = await loadUser(pay.payeeId);
  if (!payee?.stripeAccountId || !payee.payoutsEnabled) return false;
  const stale = new Date(Date.now() - 5 * 60_000);
  const claimed = await db
    .update(payments)
    .set({ status: 'releasing', updatedAt: new Date() })
    .where(
      and(
        eq(payments.id, pay.id),
        or(eq(payments.status, 'held'), and(eq(payments.status, 'releasing'), lt(payments.updatedAt, stale))),
      ),
    )
    .returning({ id: payments.id });
  if (!claimed.length) return false;
  try {
    const chargeId = pay.chargeId ?? (pay.invoiceId ? await invoiceCharge(pay.invoiceId) : null);
    const transfer = await stripe().transfers.create(
      {
        amount: cents(pay.amount),
        currency: 'usd',
        destination: payee.stripeAccountId,
        transfer_group: `project_${pay.projectId}`,
        ...(chargeId ? { source_transaction: chargeId } : {}),
        description: pay.description ?? 'LexBridge monthly retainer',
        metadata: { paymentId: pay.id, projectId: pay.projectId },
      },
      { idempotencyKey: `retainer_${pay.id}` },
    );
    await db
      .update(payments)
      .set({ status: 'paid', transferId: transfer.id, chargeId, releasedAt: new Date(), updatedAt: new Date() })
      .where(eq(payments.id, pay.id));
  } catch (e) {
    await db.update(payments).set({ status: 'held', updatedAt: new Date() }).where(eq(payments.id, pay.id));
    throw e;
  }
  const [p] = await db.select({ title: projects.title }).from(projects).where(eq(projects.id, pay.projectId));
  await notify({
    userId: pay.payeeId,
    type: 'payment_received',
    title: `You were paid ${money(pay.amount, { cents: true })}`,
    body: `This month’s retainer for “${p?.title ?? 'your engagement'}”.`,
    href: '/payments',
    projectId: pay.projectId,
  });
  return true;
}

async function releaseReservation(paymentId: string, status: 'expired' | 'failed') {
  await db
    .update(payments)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(payments.id, paymentId), eq(payments.status, 'pending')));
  await db.update(timeEntries).set({ paymentId: null }).where(and(eq(timeEntries.paymentId, paymentId), eq(timeEntries.status, 'approved')));
}

// ─── webhook handling ────────────────────────────────────────────────────────
async function checkoutPaid(session: Stripe.Checkout.Session) {
  if (session.mode === 'subscription') return subscriptionStarted(session);
  const paymentId = session.metadata?.paymentId;
  if (!paymentId || session.payment_status !== 'paid') return;
  const [pay] = await db.select().from(payments).where(eq(payments.id, paymentId));
  if (!pay || pay.status !== 'pending') return;

  const piId = typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null);
  let chargeId: string | null = null;
  if (piId) {
    const pi = await stripe().paymentIntents.retrieve(piId);
    chargeId = typeof pi.latest_charge === 'string' ? pi.latest_charge : (pi.latest_charge?.id ?? null);
  }
  const next = pay.kind === 'escrow' ? 'held' : 'paid';
  const updated = await db
    .update(payments)
    .set({ status: next, paymentIntentId: piId, chargeId, paidAt: new Date(), updatedAt: new Date() })
    .where(and(eq(payments.id, pay.id), eq(payments.status, 'pending')))
    .returning({ id: payments.id });
  if (!updated.length) return;
  await rememberCustomer(pay.payerId, session.customer);

  // Two checkouts opened at once and both paid: keep the first, refund this one.
  if (pay.kind === 'escrow') {
    const [other] = await db
      .select({ id: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.projectId, pay.projectId),
          eq(payments.kind, 'escrow'),
          ne(payments.id, pay.id),
          inArray(payments.status, ['held', 'releasing', 'released']),
        ),
      );
    if (other && piId) {
      await stripe().refunds.create({ payment_intent: piId, reason: 'duplicate' }, { idempotencyKey: `dup_${pay.id}` });
      await db.update(payments).set({ status: 'refunded', updatedAt: new Date() }).where(eq(payments.id, pay.id));
      return;
    }
  }

  const [p] = await db.select().from(projects).where(eq(projects.id, pay.projectId));
  if (pay.kind === 'hourly') {
    await db.update(timeEntries).set({ status: 'paid' }).where(eq(timeEntries.paymentId, pay.id));
    await notify({
      userId: pay.payeeId,
      type: 'payment_received',
      title: `You were paid ${money(pay.amount, { cents: true })}`,
      body: `For ${pay.description ?? 'approved time'} on “${p?.title}”.`,
      href: '/payments',
      projectId: pay.projectId,
    });
  } else {
    await notify({
      userId: pay.payeeId,
      type: 'payment_funded',
      title: `Escrow funded: ${p?.title}`,
      body: `${money(pay.amount, { cents: true })} is held by LexBridge and released to you when the work is marked complete.`,
      href: engagementHref(pay.projectId),
      projectId: pay.projectId,
    });
    // Completed before the payment cleared: pay out right away.
    if (p?.status === 'completed') await releaseEscrow(p.id);
  }
}

async function subscriptionStarted(session: Stripe.Checkout.Session) {
  const projectId = session.metadata?.projectId;
  const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
  if (!projectId || !subId) return;
  const [p] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!p) return;
  if (p.stripeSubscriptionId && p.stripeSubscriptionId !== subId) {
    console.warn('second subscription for project', projectId, subId, '— cancelling it');
    await stripe().subscriptions.cancel(subId);
    return;
  }
  await db.update(projects).set({ stripeSubscriptionId: subId }).where(and(eq(projects.id, p.id), isNull(projects.stripeSubscriptionId)));
  await rememberCustomer(p.clientId, session.customer);
  if (p.termMonths) {
    const end = new Date();
    end.setMonth(end.getMonth() + p.termMonths);
    await stripe().subscriptions.update(subId, { cancel_at: Math.floor(end.getTime() / 1000) });
  }
}

async function rememberCustomer(userId: string, customer: string | Stripe.Customer | Stripe.DeletedCustomer | null) {
  const id = typeof customer === 'string' ? customer : customer?.id;
  if (id) await db.update(user).set({ stripeCustomerId: id }).where(and(eq(user.id, userId), isNull(user.stripeCustomerId)));
}

async function invoicePaid(invoice: Stripe.Invoice) {
  const details = invoice.parent?.subscription_details;
  const subId = typeof details?.subscription === 'string' ? details.subscription : details?.subscription?.id;
  const projectId = details?.metadata?.projectId;
  if (!subId && !projectId) return;
  const [p] = await db
    .select()
    .from(projects)
    .where(projectId ? eq(projects.id, projectId) : eq(projects.stripeSubscriptionId, subId!));
  if (!p?.hiredId || invoice.amount_paid <= 0) return;
  const total = invoice.amount_paid / 100;
  const amount = Number(p.agreedRate ?? p.budget ?? total);
  const share = Math.min(amount, total);
  const inserted = await db
    .insert(payments)
    .values({
      id: uuid(),
      projectId: p.id,
      payerId: p.clientId,
      payeeId: p.hiredId,
      kind: 'subscription',
      amount: String(share),
      fee: String(Math.max(0, Math.round((total - share) * 100) / 100)),
      status: 'held',
      invoiceId: invoice.id,
      description: `Monthly retainer · ${new Date(invoice.created * 1000).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
      paidAt: new Date(),
    })
    .onConflictDoNothing({ target: payments.invoiceId })
    .returning({ id: payments.id });
  // On a replayed event, retry a transfer that hasn't gone out yet.
  const [row] = inserted.length
    ? inserted
    : await db.select({ id: payments.id }).from(payments).where(eq(payments.invoiceId, invoice.id));
  // Throws on a Stripe error, so the webhook fails and Stripe retries it.
  if (row) await transferRetainer(row.id);
}

async function subscriptionEnded(sub: Stripe.Subscription) {
  const [p] = await db.select().from(projects).where(eq(projects.stripeSubscriptionId, sub.id));
  if (!p || !['in_progress', 'matched', 'delivered'].includes(p.status ?? '')) return;
  const done = await db
    .update(projects)
    .set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(projects.id, p.id), eq(projects.status, p.status!)))
    .returning({ id: projects.id });
  if (!done.length) return;
  await notify(
    [p.clientId, p.hiredId].filter(Boolean).map((userId) => ({
      userId: userId!,
      type: 'completed' as const,
      title: `“${p.title}” has ended`,
      body: 'The subscription reached the end of its term. Leave a review while it’s fresh.',
      href: engagementHref(p.id),
      projectId: p.id,
    })),
  );
}

export async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      return checkoutPaid(event.data.object);
    case 'checkout.session.expired':
      if (event.data.object.metadata?.paymentId) await releaseReservation(event.data.object.metadata.paymentId, 'expired');
      return;
    case 'checkout.session.async_payment_failed': {
      const id = event.data.object.metadata?.paymentId;
      if (!id) return;
      const [pay] = await db.select().from(payments).where(eq(payments.id, id));
      await releaseReservation(id, 'failed');
      if (pay)
        await notify({
          userId: pay.payerId,
          type: 'payment_failed',
          title: 'Your payment didn’t go through',
          body: 'Your bank declined the payment. Try again with a card or another account.',
          href: engagementHref(pay.projectId),
          projectId: pay.projectId,
        });
      return;
    }
    case 'invoice.paid':
      return invoicePaid(event.data.object);
    case 'customer.subscription.deleted':
      return subscriptionEnded(event.data.object);
    case 'account.updated':
      await syncAccount(event.data.object);
      return;
    case 'charge.refunded':
      return chargeRefunded(event.data.object);
  }
}

/** A refund issued in the Stripe dashboard: never release refunded escrow. */
async function chargeRefunded(charge: Stripe.Charge) {
  if (!charge.refunded) return; // partial refunds are left to the dashboard
  const pi = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
  await db
    .update(payments)
    .set({ status: 'refunded', updatedAt: new Date() })
    .where(
      and(
        pi ? or(eq(payments.paymentIntentId, pi), eq(payments.chargeId, charge.id)) : eq(payments.chargeId, charge.id),
        inArray(payments.status, ['held', 'paid']),
      ),
    );
}

/** After Checkout redirects back, apply the result without waiting for the webhook. */
export async function syncCheckoutSession(sessionId: string, projectId: string) {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return;
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  const belongs = session.metadata?.projectId === projectId;
  if (belongs && session.status === 'complete') await checkoutPaid(session);
}

// ─── reading ────────────────────────────────────────────────────────────────
export type EngagementPayments = {
  escrow: Payment | null;
  hourly: Payment[];
  subscription: Payment[];
  unpaidApprovedHours: number;
  feePercent: number;
};

export async function getEngagementPayments(p: Project): Promise<EngagementPayments> {
  const [rows, unpaid] = await Promise.all([
    db.select().from(payments).where(eq(payments.projectId, p.id)).orderBy(desc(payments.createdAt)),
    db
      .select({ hours: timeEntries.hours })
      .from(timeEntries)
      .where(and(eq(timeEntries.projectId, p.id), eq(timeEntries.status, 'approved'), isNull(timeEntries.paymentId))),
  ]);
  const live = ['held', 'releasing', 'released', 'pending'];
  return {
    escrow: rows.find((r) => r.kind === 'escrow' && live.includes(r.status)) ?? null,
    hourly: rows.filter((r) => r.kind === 'hourly' && ['paid', 'pending'].includes(r.status)),
    subscription: rows.filter((r) => r.kind === 'subscription'),
    unpaidApprovedHours: Math.round(unpaid.reduce((t, e) => t + Number(e.hours), 0) * 100) / 100,
    feePercent: platformFeePercent(),
  };
}

export async function listUserPayments(userId: string) {
  return db
    .select({ pay: payments, title: projects.title, engagementType: projects.engagementType })
    .from(payments)
    .innerJoin(projects, eq(projects.id, payments.projectId))
    .where(
      and(
        or(eq(payments.payerId, userId), eq(payments.payeeId, userId)),
        inArray(payments.status, ['held', 'releasing', 'released', 'paid', 'refunded']),
      ),
    )
    .orderBy(desc(payments.createdAt))
    .limit(200);
}

export async function canBePaid(userId: string | null) {
  if (!userId) return false;
  const [u] = await db
    .select({ account: user.stripeAccountId, ready: user.payoutsEnabled })
    .from(user)
    .where(eq(user.id, userId));
  return Boolean(u?.account && u.ready);
}
