import { randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { db, ensureSchema } from '@/db';
import { aiCreditEvents, dailyCheckins, referrals, users } from '@/db/schema';
import { signupCreditsExpireAt } from '@/lib/payment/credits';

export const REFERRAL_COOKIE = 'mingli_ref';
export const REFERRAL_SIGNUP_CREDITS = 10;
export const REFERRAL_SUBSCRIPTION_CREDITS = 20;
export const DAILY_CHECKIN_CREDITS = 2;
let mutationQueue: Promise<void> = Promise.resolve();

async function withBusyRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code !== 'SQLITE_BUSY' || attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 10 * (attempt + 1)));
    }
  }
  throw new Error('Transaction retry exhausted');
}

async function withMutationLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = mutationQueue.then(
    () => withBusyRetry(operation),
    () => withBusyRetry(operation),
  );
  mutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

function normalizeReferralCode(value?: string | null): string | null {
  const code = (value || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return code || null;
}

function newReferralCode(): string {
  return randomBytes(5).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
}

function todayInShanghai(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function ensureReferralCode(userId: string): Promise<string> {
  await ensureSchema();
  const [user] = await db.select({
    id: users.id,
    referralCode: users.referralCode,
  }).from(users).where(eq(users.id, userId)).limit(1);

  if (!user) throw new Error('User not found');
  if (user.referralCode) return user.referralCode;

  for (let i = 0; i < 8; i += 1) {
    const referralCode = newReferralCode();
    try {
      const [updated] = await db.update(users)
        .set({ referralCode })
        .where(and(eq(users.id, userId), isNull(users.referralCode)))
        .returning({ referralCode: users.referralCode });
      if (updated?.referralCode) return updated.referralCode;

      const [current] = await db.select({ referralCode: users.referralCode })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      if (current?.referralCode) return current.referralCode;
    } catch {
      // Retry on rare unique collisions.
    }
  }

  throw new Error('Failed to generate referral code');
}

export async function attachReferralForNewUser(refereeUserId: string, rawCode?: string | null): Promise<void> {
  await ensureSchema();
  const referralCode = normalizeReferralCode(rawCode);
  if (!referralCode) return;

  const [referee] = await db.select({
    id: users.id,
    referredByUserId: users.referredByUserId,
  }).from(users).where(eq(users.id, refereeUserId)).limit(1);
  if (!referee || referee.referredByUserId) return;

  const [referrer] = await db.select({
    id: users.id,
  }).from(users).where(eq(users.referralCode, referralCode)).limit(1);
  if (!referrer || referrer.id === refereeUserId) return;

  const now = new Date();
  await withMutationLock(() => db.transaction(async (tx) => {
    const [inserted] = await tx.insert(referrals).values({
      id: randomUUID(),
      referrerUserId: referrer.id,
      refereeUserId,
      referralCode,
      signupRewardedAt: now,
      subscriptionRewardedAt: null,
      createdAt: now,
    }).onConflictDoNothing().returning({ id: referrals.id });
    if (!inserted) return;

    const [linked] = await tx.update(users)
      .set({ referredByUserId: referrer.id })
      .where(and(eq(users.id, refereeUserId), isNull(users.referredByUserId)))
      .returning({ id: users.id });
    if (!linked) throw new Error('Referral user link could not be created');

    const nextExpiry = signupCreditsExpireAt(now);
    const [creditOwner] = await tx.select({ creditsExpiresAt: users.creditsExpiresAt })
      .from(users)
      .where(eq(users.id, referrer.id))
      .limit(1);
    const creditsExpiresAt = creditOwner?.creditsExpiresAt && creditOwner.creditsExpiresAt > nextExpiry
      ? creditOwner.creditsExpiresAt
      : nextExpiry;
    await tx.update(users).set({
      creditsRemaining: sql`${users.creditsRemaining} + ${REFERRAL_SIGNUP_CREDITS}`,
      creditsExpiresAt,
    }).where(eq(users.id, referrer.id));
    await tx.insert(aiCreditEvents).values({
      id: randomUUID(),
      userId: referrer.id,
      eventType: 'referral_signup_bonus',
      creditsDelta: REFERRAL_SIGNUP_CREDITS,
      readingId: null,
      subscriptionId: null,
      metadata: JSON.stringify({
        refereeUserId,
        referralCode,
        creditsExpiresAt: creditsExpiresAt.toISOString(),
      }),
      createdAt: now,
    });
  }));
}

export async function grantSubscriptionReferralReward(input: {
  refereeUserId: string;
  subscriptionId: string;
  metadata?: Record<string, unknown> | null;
}): Promise<boolean> {
  await ensureSchema();
  const now = new Date();
  return withMutationLock(() => db.transaction(async (tx) => {
    const [referral] = await tx.update(referrals)
      .set({ subscriptionRewardedAt: now })
      .where(and(
        eq(referrals.refereeUserId, input.refereeUserId),
        isNull(referrals.subscriptionRewardedAt),
      ))
      .returning({
        referrerUserId: referrals.referrerUserId,
        referralCode: referrals.referralCode,
      });
    if (!referral) return false;

    const nextExpiry = signupCreditsExpireAt(now);
    const [creditOwner] = await tx.select({ creditsExpiresAt: users.creditsExpiresAt })
      .from(users)
      .where(eq(users.id, referral.referrerUserId))
      .limit(1);
    const creditsExpiresAt = creditOwner?.creditsExpiresAt && creditOwner.creditsExpiresAt > nextExpiry
      ? creditOwner.creditsExpiresAt
      : nextExpiry;
    await tx.update(users).set({
      creditsRemaining: sql`${users.creditsRemaining} + ${REFERRAL_SUBSCRIPTION_CREDITS}`,
      creditsExpiresAt,
    }).where(eq(users.id, referral.referrerUserId));
    await tx.insert(aiCreditEvents).values({
      id: randomUUID(),
      userId: referral.referrerUserId,
      eventType: 'referral_subscription_bonus',
      creditsDelta: REFERRAL_SUBSCRIPTION_CREDITS,
      readingId: null,
      subscriptionId: input.subscriptionId,
      metadata: JSON.stringify({
        ...(input.metadata || {}),
        refereeUserId: input.refereeUserId,
        referralCode: referral.referralCode,
        creditsExpiresAt: creditsExpiresAt.toISOString(),
      }),
      createdAt: now,
    });
    return true;
  }));
}

export async function checkDailyCheckinStatus(userId: string): Promise<{
  checkedToday: boolean;
  checkinDate: string;
}> {
  await ensureSchema();
  const checkinDate = todayInShanghai();
  const [row] = await db.select({ id: dailyCheckins.id }).from(dailyCheckins)
    .where(sql`${dailyCheckins.userId} = ${userId} AND ${dailyCheckins.checkinDate} = ${checkinDate}`)
    .limit(1);
  return { checkedToday: Boolean(row), checkinDate };
}

export async function claimDailyCheckin(userId: string): Promise<{
  ok: boolean;
  checkedToday: boolean;
  checkinDate: string;
  creditsGranted: number;
}> {
  await ensureSchema();
  const checkinDate = todayInShanghai();
  const now = new Date();
  return withMutationLock(() => db.transaction(async (tx) => {
    const [inserted] = await tx.insert(dailyCheckins).values({
      id: randomUUID(),
      userId,
      checkinDate,
      creditsGranted: DAILY_CHECKIN_CREDITS,
      createdAt: now,
    }).onConflictDoNothing().returning({ id: dailyCheckins.id });
    if (!inserted) {
      return { ok: true, checkedToday: true, checkinDate, creditsGranted: 0 };
    }

    const nextExpiry = signupCreditsExpireAt(now);
    const [creditOwner] = await tx.select({ creditsExpiresAt: users.creditsExpiresAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const creditsExpiresAt = creditOwner?.creditsExpiresAt && creditOwner.creditsExpiresAt > nextExpiry
      ? creditOwner.creditsExpiresAt
      : nextExpiry;
    await tx.update(users).set({
      creditsRemaining: sql`${users.creditsRemaining} + ${DAILY_CHECKIN_CREDITS}`,
      creditsExpiresAt,
    }).where(eq(users.id, userId));
    await tx.insert(aiCreditEvents).values({
      id: randomUUID(),
      userId,
      eventType: 'daily_checkin',
      creditsDelta: DAILY_CHECKIN_CREDITS,
      readingId: null,
      subscriptionId: null,
      metadata: JSON.stringify({ checkinDate, creditsExpiresAt: creditsExpiresAt.toISOString() }),
      createdAt: now,
    });

    return { ok: true, checkedToday: true, checkinDate, creditsGranted: DAILY_CHECKIN_CREDITS };
  }));
}
