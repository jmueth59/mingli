import { randomUUID } from 'node:crypto';
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm';

import { db, ensureSchema } from '@/db';
import { aiCreditEvents, subscriptions, users, webhookEvents } from '@/db/schema';

export const SIGNUP_CREDITS = 5;
export const CREDIT_TTL_DAYS = 30;

export type CreditEventType =
  | 'signup_bonus'
  | 'reading_consumed'
  | 'reading_refunded'
  | 'subscription_grant'
  | 'subscription_canceling'
  | 'subscription_canceled'
  | 'subscription_past_due'
  | 'referral_signup_bonus'
  | 'referral_subscription_bonus'
  | 'daily_checkin'
  | 'manual_topup'
  | 'expired';

export interface CreditStatus {
  creditsRemaining: number;
  creditsExpiresAt: Date | null;
  hasActiveSubscription: boolean;
  subscriptionStatus: string | null;
  subscriptionCurrentPeriodEnd: Date | null;
  canUseAI: boolean;
}

async function withSqliteBusyRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code !== 'SQLITE_BUSY' || attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 10 * (attempt + 1)));
    }
  }
  throw new Error('Database retry exhausted');
}

export function signupCreditsExpireAt(now = new Date()): Date {
  const expiresAt = new Date(now);
  expiresAt.setDate(expiresAt.getDate() + CREDIT_TTL_DAYS);
  expiresAt.setHours(0, 0, 0, 0);
  return expiresAt;
}

async function logCreditEvent(input: {
  userId: string;
  eventType: CreditEventType;
  creditsDelta: number;
  readingId?: string | null;
  subscriptionId?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<string> {
  const id = randomUUID();
  await db.insert(aiCreditEvents).values({
    id,
    userId: input.userId,
    eventType: input.eventType,
    creditsDelta: input.creditsDelta,
    readingId: input.readingId || null,
    subscriptionId: input.subscriptionId || null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    createdAt: new Date(),
  });
  return id;
}

export async function grantCredits(input: {
  userId: string;
  credits: number;
  eventType: CreditEventType;
  readingId?: string | null;
  subscriptionId?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  await ensureSchema();
  if (!Number.isFinite(input.credits) || input.credits <= 0) return;

  const nextExpiry = signupCreditsExpireAt();
  const [user] = await db.select({
    creditsExpiresAt: users.creditsExpiresAt,
  }).from(users).where(eq(users.id, input.userId)).limit(1);

  const currentExpiry = user?.creditsExpiresAt || null;
  const creditsExpiresAt = currentExpiry && currentExpiry > nextExpiry ? currentExpiry : nextExpiry;

  await db.update(users).set({
    creditsRemaining: sql`${users.creditsRemaining} + ${input.credits}`,
    creditsExpiresAt,
  }).where(eq(users.id, input.userId));

  await logCreditEvent({
    userId: input.userId,
    eventType: input.eventType,
    creditsDelta: input.credits,
    readingId: input.readingId || null,
    subscriptionId: input.subscriptionId || null,
    metadata: {
      ...(input.metadata || {}),
      creditsExpiresAt: creditsExpiresAt.toISOString(),
    },
  });
}

export async function grantSignupCredits(userId: string): Promise<void> {
  await ensureSchema();
  const expiresAt = signupCreditsExpireAt();
  await db.update(users).set({
    creditsRemaining: SIGNUP_CREDITS,
    creditsExpiresAt: expiresAt,
  }).where(eq(users.id, userId));
  await logCreditEvent({
    userId,
    eventType: 'signup_bonus',
    creditsDelta: SIGNUP_CREDITS,
    metadata: { expiresAt: expiresAt.toISOString() },
  });
}

export async function expireCreditsIfDue(userId: string): Promise<void> {
  await ensureSchema();
  const [user] = await db.select({
    id: users.id,
    creditsRemaining: users.creditsRemaining,
    creditsExpiresAt: users.creditsExpiresAt,
  }).from(users).where(eq(users.id, userId)).limit(1);

  if (!user?.creditsExpiresAt || user.creditsRemaining <= 0) return;
  if (user.creditsExpiresAt > new Date()) return;

  const [updated] = await withSqliteBusyRetry(() => db.update(users).set({
    creditsRemaining: 0,
  }).where(and(
    eq(users.id, userId),
    gt(users.creditsRemaining, 0),
    lte(users.creditsExpiresAt, new Date()),
  )).returning({ id: users.id }));
  if (!updated) return;
  await logCreditEvent({
    userId,
    eventType: 'expired',
    creditsDelta: -user.creditsRemaining,
    metadata: { expiredAt: user.creditsExpiresAt.toISOString() },
  });
}

export async function getActiveSubscription(userId: string) {
  await ensureSchema();
  const now = new Date();

  const [active] = await db.select().from(subscriptions)
    .where(and(
      eq(subscriptions.userId, userId),
      eq(subscriptions.status, 'active'),
      or(isNull(subscriptions.currentPeriodEnd), gt(subscriptions.currentPeriodEnd, now))
    ))
    .limit(1);
  if (active) return active;

  const [canceling] = await db.select().from(subscriptions)
    .where(and(
      eq(subscriptions.userId, userId),
      eq(subscriptions.status, 'canceling'),
      gt(subscriptions.currentPeriodEnd, now)
    ))
    .limit(1);
  return canceling || null;
}

export async function getCreditStatus(userId: string): Promise<CreditStatus> {
  await expireCreditsIfDue(userId);
  const [user] = await db.select({
    creditsRemaining: users.creditsRemaining,
    creditsExpiresAt: users.creditsExpiresAt,
  }).from(users).where(eq(users.id, userId)).limit(1);

  const sub = await getActiveSubscription(userId);
  const creditsRemaining = user?.creditsRemaining || 0;
  const creditsExpiresAt = user?.creditsExpiresAt || null;
  const hasValidCredits = creditsRemaining > 0 && (!creditsExpiresAt || creditsExpiresAt > new Date());

  return {
    creditsRemaining,
    creditsExpiresAt,
    hasActiveSubscription: Boolean(sub),
    subscriptionStatus: sub?.status || null,
    subscriptionCurrentPeriodEnd: sub?.currentPeriodEnd || null,
    canUseAI: Boolean(sub) || hasValidCredits,
  };
}

export async function consumeAiCredit(input: {
  userId: string;
  readingId?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<{ ok: true; unlimited: boolean; remaining: number; eventId?: string } | { ok: false; status: CreditStatus }> {
  await ensureSchema();
  const status = await getCreditStatus(input.userId);
  if (status.hasActiveSubscription) {
    return { ok: true, unlimited: true, remaining: status.creditsRemaining };
  }
  if (!status.canUseAI || status.creditsRemaining <= 0) {
    return { ok: false, status };
  }

  const [updated] = await db.update(users)
    .set({ creditsRemaining: sql`${users.creditsRemaining} - 1` })
    .where(and(eq(users.id, input.userId), gt(users.creditsRemaining, 0)))
    .returning({ creditsRemaining: users.creditsRemaining });

  if (!updated) {
    return { ok: false, status: await getCreditStatus(input.userId) };
  }

  const eventId = await logCreditEvent({
    userId: input.userId,
    eventType: 'reading_consumed',
    creditsDelta: -1,
    readingId: input.readingId || null,
    metadata: input.metadata || null,
  });

  return { ok: true, unlimited: false, remaining: updated.creditsRemaining, eventId };
}

export async function refundAiCredit(input: {
  userId: string;
  readingId?: string | null;
  consumedEventId?: string | null;
  reason: string;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  await ensureSchema();
  await db.update(users)
    .set({ creditsRemaining: sql`${users.creditsRemaining} + 1` })
    .where(eq(users.id, input.userId));

  await logCreditEvent({
    userId: input.userId,
    eventType: 'reading_refunded',
    creditsDelta: 1,
    readingId: input.readingId || null,
    metadata: {
      ...(input.metadata || {}),
      reason: input.reason,
      consumedEventId: input.consumedEventId || null,
    },
  });
}

export async function upsertSubscriptionFromWaffo(input: {
  userId: string;
  waffoSubscriptionId: string;
  waffoCustomerId?: string | null;
  status: 'active' | 'canceling' | 'canceled' | 'past_due';
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  amountCents?: number;
  currency?: string;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: Date | null;
  eventAt?: Date | null;
  metadata?: Record<string, unknown> | null;
}): Promise<{ subscriptionId: string; applied: boolean }> {
  await ensureSchema();
  const now = new Date();
  const [existing] = await db.select().from(subscriptions)
    .where(eq(subscriptions.userId, input.userId))
    .limit(1);

  if (existing?.waffoEventAt && input.eventAt && existing.waffoEventAt > input.eventAt) {
    return { subscriptionId: existing.id, applied: false };
  }

  const row = {
    waffoSubscriptionId: input.waffoSubscriptionId,
    waffoCustomerId: input.waffoCustomerId ?? existing?.waffoCustomerId ?? null,
    status: input.status,
    currentPeriodStart: input.currentPeriodStart ?? existing?.currentPeriodStart ?? null,
    currentPeriodEnd: input.currentPeriodEnd ?? existing?.currentPeriodEnd ?? null,
    amountCents: input.amountCents ?? existing?.amountCents ?? 499,
    currency: input.currency ?? existing?.currency ?? 'USD',
    cancelAtPeriodEnd: input.cancelAtPeriodEnd || input.status === 'canceling',
    updatedAt: now,
    waffoEventAt: input.eventAt || existing?.waffoEventAt || null,
    canceledAt: input.canceledAt || null,
  };

  let subscriptionId: string;
  if (existing) {
    subscriptionId = existing.id;
    const [updated] = await db.update(subscriptions).set(row).where(and(
      eq(subscriptions.id, existing.id),
      input.eventAt
        ? or(isNull(subscriptions.waffoEventAt), lte(subscriptions.waffoEventAt, input.eventAt))
        : sql`1 = 1`,
    )).returning({ id: subscriptions.id });
    if (!updated) return { subscriptionId, applied: false };
  } else {
    subscriptionId = randomUUID();
    await db.insert(subscriptions).values({
      id: subscriptionId,
      userId: input.userId,
      ...row,
      trialEnd: null,
      plan: 'monthly',
      createdAt: now,
    });
  }

  await logCreditEvent({
    userId: input.userId,
    eventType: input.status === 'active' ? 'subscription_grant' : `subscription_${input.status}` as CreditEventType,
    creditsDelta: 0,
    subscriptionId,
    metadata: input.metadata || null,
  });

  return { subscriptionId, applied: true };
}

export async function markWebhookProcessed(input: {
  id: string;
  eventType: string;
  eventId?: string | null;
  payload: unknown;
}): Promise<boolean> {
  await ensureSchema();
  const [inserted] = await withSqliteBusyRetry(() => db.insert(webhookEvents).values({
    id: input.id,
    provider: 'waffo',
    eventType: input.eventType,
    eventId: input.eventId || null,
    payload: JSON.stringify(input.payload),
    createdAt: new Date(),
  }).onConflictDoNothing().returning({ id: webhookEvents.id }));
  return Boolean(inserted);
}

export async function hasWebhookBeenProcessed(id: string): Promise<boolean> {
  await ensureSchema();
  const [existing] = await db.select({ id: webhookEvents.id }).from(webhookEvents)
    .where(eq(webhookEvents.id, id))
    .limit(1);
  return Boolean(existing);
}
