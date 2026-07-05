import { randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { db, ensureSchema } from '@/db';
import { dailyCheckins, referrals, users } from '@/db/schema';
import { grantCredits } from '@/lib/payment/credits';

export const REFERRAL_COOKIE = 'mingli_ref';
export const REFERRAL_SIGNUP_CREDITS = 10;
export const REFERRAL_SUBSCRIPTION_CREDITS = 20;
export const DAILY_CHECKIN_CREDITS = 1;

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
  try {
    await db.insert(referrals).values({
      id: randomUUID(),
      referrerUserId: referrer.id,
      refereeUserId,
      referralCode,
      signupRewardedAt: now,
      subscriptionRewardedAt: null,
      createdAt: now,
    });
    await db.update(users).set({ referredByUserId: referrer.id }).where(eq(users.id, refereeUserId));
    await grantCredits({
      userId: referrer.id,
      credits: REFERRAL_SIGNUP_CREDITS,
      eventType: 'referral_signup_bonus',
      metadata: { refereeUserId, referralCode },
    });
  } catch (e) {
    console.warn('[referral] attach failed or already exists:', e);
  }
}

export async function grantSubscriptionReferralReward(input: {
  refereeUserId: string;
  subscriptionId: string;
  metadata?: Record<string, unknown> | null;
}): Promise<boolean> {
  await ensureSchema();
  const now = new Date();
  const [referral] = await db.update(referrals)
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

  await grantCredits({
    userId: referral.referrerUserId,
    credits: REFERRAL_SUBSCRIPTION_CREDITS,
    eventType: 'referral_subscription_bonus',
    subscriptionId: input.subscriptionId,
    metadata: {
      ...(input.metadata || {}),
      refereeUserId: input.refereeUserId,
      referralCode: referral.referralCode,
    },
  });

  return true;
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
  const id = randomUUID();
  try {
    await db.insert(dailyCheckins).values({
      id,
      userId,
      checkinDate,
      creditsGranted: DAILY_CHECKIN_CREDITS,
      createdAt: new Date(),
    });
  } catch {
    return { ok: true, checkedToday: true, checkinDate, creditsGranted: 0 };
  }

  await grantCredits({
    userId,
    credits: DAILY_CHECKIN_CREDITS,
    eventType: 'daily_checkin',
    metadata: { checkinDate },
  });

  return { ok: true, checkedToday: true, checkinDate, creditsGranted: DAILY_CHECKIN_CREDITS };
}
