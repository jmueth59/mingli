import { randomUUID } from 'node:crypto';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const dbPath = resolve(process.cwd(), '.tmp-verify-account.db');
if (existsSync(dbPath)) rmSync(dbPath);
process.env.TURSO_DATABASE_URL = `file:${dbPath}`;
delete process.env.TURSO_AUTH_TOKEN;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

async function main() {
  const { db, ensureSchema } = await import('../src/db');
  const { aiCreditEvents, dailyCheckins, referrals, subscriptions, users } = await import('../src/db/schema');
  const { eq } = await import('drizzle-orm');
  const { loginWithSocialProfile } = await import('../src/lib/auth');
  const { getCreditStatus, upsertSubscriptionFromWaffo } = await import('../src/lib/payment/credits');
  const { reserveAiEntitlement } = await import('../src/lib/payment/entitlements');
  const { claimDailyCheckin, ensureReferralCode, grantSubscriptionReferralReward } = await import('../src/lib/referrals');

  await ensureSchema();
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const referrerEmail = `referrer-${randomUUID()}@example.test`;
  const referrerLogin = await loginWithSocialProfile({
    provider: 'google',
    providerUserId: `google-referrer-${randomUUID()}`,
    email: referrerEmail,
    emailVerified: true,
    nickname: 'Referrer',
  });
  assert(referrerLogin.ok && referrerLogin.userId, 'referrer signup should succeed');
  const referrerId = referrerLogin.userId;
  const referrerCode = await ensureReferralCode(referrerId);
  assert(referrerCode.length > 0, 'referrer should have referral code');

  const codeRaceUserId = `code-race-${randomUUID()}`;
  await db.insert(users).values({
    id: codeRaceUserId,
    email: `${codeRaceUserId}@example.test`,
    creditsRemaining: 3,
    creditsExpiresAt: future,
  });
  const codeRaceResults = await Promise.all([
    ensureReferralCode(codeRaceUserId),
    ensureReferralCode(codeRaceUserId),
    ensureReferralCode(codeRaceUserId),
  ]);
  assertEqual('concurrent referral code generation returns one code', new Set(codeRaceResults).size, 1);
  const [codeRaceUser] = await db.select({ referralCode: users.referralCode }).from(users).where(eq(users.id, codeRaceUserId)).limit(1);
  assertEqual('stored referral code matches concurrent callers', codeRaceUser.referralCode, codeRaceResults[0]);

  let referrerStatus = await getCreditStatus(referrerId);
  assertEqual('new registered referrer credits', referrerStatus.creditsRemaining, 3);
  assert(referrerStatus.creditsExpiresAt && referrerStatus.creditsExpiresAt > new Date(), 'signup credits should have future expiry');

  const refereeProviderId = `google-referee-${randomUUID()}`;
  const refereeEmail = `referee-${randomUUID()}@example.test`;
  const refereeLogin = await loginWithSocialProfile({
    provider: 'google',
    providerUserId: refereeProviderId,
    email: refereeEmail,
    emailVerified: true,
    nickname: 'Referee',
  }, referrerCode);
  assert(refereeLogin.ok && refereeLogin.userId, 'referee signup should succeed');
  const refereeId = refereeLogin.userId;

  const [referralRow] = await db.select().from(referrals).where(eq(referrals.refereeUserId, refereeId)).limit(1);
  assert(referralRow, 'referral row should be created for referred signup');
  assertEqual('referral referrer id', referralRow.referrerUserId, referrerId);
  assert(referralRow.signupRewardedAt, 'signup referral should be marked rewarded');

  referrerStatus = await getCreditStatus(referrerId);
  assertEqual('referrer gets 10 signup credits', referrerStatus.creditsRemaining, 13);

  const duplicateLogin = await loginWithSocialProfile({
    provider: 'google',
    providerUserId: refereeProviderId,
    email: refereeEmail,
    emailVerified: true,
    nickname: 'Referee again',
  }, referrerCode);
  assert(duplicateLogin.ok && duplicateLogin.userId === refereeId, 'same social account should log into existing referee');
  referrerStatus = await getCreditStatus(referrerId);
  assertEqual('duplicate login does not grant referral credits again', referrerStatus.creditsRemaining, 13);

  const beforeCheckin = await getCreditStatus(refereeId);
  const firstCheckin = await claimDailyCheckin(refereeId);
  const secondCheckin = await claimDailyCheckin(refereeId);
  const afterCheckin = await getCreditStatus(refereeId);
  assertEqual('first checkin grants one credit', firstCheckin.creditsGranted, 1);
  assertEqual('duplicate same-day checkin grants zero', secondCheckin.creditsGranted, 0);
  assertEqual('daily checkin increments by one only', afterCheckin.creditsRemaining, beforeCheckin.creditsRemaining + 1);
  const checkinRows = await db.select().from(dailyCheckins).where(eq(dailyCheckins.userId, refereeId));
  assertEqual('only one daily checkin row per day', checkinRows.length, 1);

  const checkinRaceUserId = `checkin-race-${randomUUID()}`;
  await db.insert(users).values({
    id: checkinRaceUserId,
    email: `${checkinRaceUserId}@example.test`,
    creditsRemaining: 3,
    creditsExpiresAt: future,
  });
  const checkinRace = await Promise.all([
    claimDailyCheckin(checkinRaceUserId),
    claimDailyCheckin(checkinRaceUserId),
    claimDailyCheckin(checkinRaceUserId),
  ]);
  assertEqual('concurrent checkin grants once', checkinRace.reduce((sum, item) => sum + item.creditsGranted, 0), 1);
  const checkinRaceRows = await db.select().from(dailyCheckins).where(eq(dailyCheckins.userId, checkinRaceUserId));
  assertEqual('concurrent checkin creates one row', checkinRaceRows.length, 1);

  const subscription = await upsertSubscriptionFromWaffo({
    userId: refereeId,
    waffoSubscriptionId: `sub-${randomUUID()}`,
    waffoCustomerId: 'buyer@example.test',
    status: 'active',
    currentPeriodStart: new Date(),
    currentPeriodEnd: future,
    amountCents: 499,
    currency: 'USD',
  });
  const rewarded = await grantSubscriptionReferralReward({
    refereeUserId: refereeId,
    subscriptionId: subscription.subscriptionId,
    metadata: { source: 'verify-account' },
  });
  const rewardedAgain = await grantSubscriptionReferralReward({
    refereeUserId: refereeId,
    subscriptionId: subscription.subscriptionId,
    metadata: { source: 'verify-account-duplicate' },
  });
  assert(rewarded, 'first subscription referral reward should be granted');
  assert(!rewardedAgain, 'duplicate subscription referral reward should be blocked');
  referrerStatus = await getCreditStatus(referrerId);
  assertEqual('referrer gets one 20-credit subscription bonus', referrerStatus.creditsRemaining, 33);

  const concurrentRefereeLogin = await loginWithSocialProfile({
    provider: 'google',
    providerUserId: `google-concurrent-referee-${randomUUID()}`,
    email: `concurrent-referee-${randomUUID()}@example.test`,
    emailVerified: true,
    nickname: 'Concurrent referee',
  }, referrerCode);
  assert(concurrentRefereeLogin.ok && concurrentRefereeLogin.userId, 'concurrent reward referee signup should succeed');
  const concurrentRefereeId = concurrentRefereeLogin.userId;
  const concurrentSubscription = await upsertSubscriptionFromWaffo({
    userId: concurrentRefereeId,
    waffoSubscriptionId: `sub-concurrent-${randomUUID()}`,
    waffoCustomerId: 'concurrent-buyer@example.test',
    status: 'active',
    currentPeriodStart: new Date(),
    currentPeriodEnd: future,
    amountCents: 499,
    currency: 'USD',
  });
  const concurrentRewards = await Promise.all([
    grantSubscriptionReferralReward({
      refereeUserId: concurrentRefereeId,
      subscriptionId: concurrentSubscription.subscriptionId,
      metadata: { source: 'verify-account-concurrent-a' },
    }),
    grantSubscriptionReferralReward({
      refereeUserId: concurrentRefereeId,
      subscriptionId: concurrentSubscription.subscriptionId,
      metadata: { source: 'verify-account-concurrent-b' },
    }),
  ]);
  assertEqual('concurrent subscription referral reward grants once', concurrentRewards.filter(Boolean).length, 1);
  referrerStatus = await getCreditStatus(referrerId);
  assertEqual('referrer gets one concurrent 20-credit subscription bonus', referrerStatus.creditsRemaining, 63);

  const beforeUnlimited = await getCreditStatus(refereeId);
  const unlimited = await reserveAiEntitlement({
    userId: refereeId,
    feature: 'verify-account-unlimited',
    readingId: 'account-reading-1',
  });
  assert(unlimited.ok, 'active subscriber should reserve AI entitlement');
  assert(unlimited.reservation.unlimited, 'active subscriber should be unlimited');
  const afterUnlimited = await getCreditStatus(refereeId);
  assertEqual('active subscriber does not spend banked credits', afterUnlimited.creditsRemaining, beforeUnlimited.creditsRemaining);

  const exhaustedId = `exhausted-${randomUUID()}`;
  await db.insert(users).values({
    id: exhaustedId,
    email: `${exhaustedId}@example.test`,
    creditsRemaining: 0,
    creditsExpiresAt: future,
  });
  const exhausted = await reserveAiEntitlement({
    userId: exhaustedId,
    feature: 'verify-account-blocked',
    readingId: 'account-reading-2',
  });
  assert(!exhausted.ok, 'free user with no credits should be blocked');
  assertEqual('blocked user gets 402', exhausted.response.status, 402);
  const exhaustedPayload = await exhausted.response.json();
  assertEqual('blocked response points to pricing', exhaustedPayload.pricingUrl, '/pricing');

  const events = await db.select().from(aiCreditEvents);
  assert(events.some((event) => event.userId === referrerId && event.eventType === 'referral_signup_bonus'), 'signup referral event should be logged');
  assert(events.some((event) => event.userId === referrerId && event.eventType === 'referral_subscription_bonus'), 'subscription referral event should be logged');
  assert(events.some((event) => event.userId === refereeId && event.eventType === 'daily_checkin'), 'daily checkin event should be logged');

  const subRows = await db.select().from(subscriptions).where(eq(subscriptions.userId, refereeId));
  assertEqual('one subscription row for referee', subRows.length, 1);

  console.log(JSON.stringify({
    ok: true,
    checks: {
      signupCredits: true,
      concurrentReferralCodeGeneration: true,
      referralSignupBonus: {
        referrerCreditsAfterSignupReward: 13,
      },
      dailyCheckinSingleGrant: true,
      concurrentDailyCheckinSingleGrant: true,
      referralSubscriptionBonusOnce: true,
      concurrentReferralSubscriptionBonusOnce: true,
      activeSubscriptionUnlimited: true,
      exhaustedUserBlockedWithPricing: true,
      eventsLogged: true,
    },
  }, null, 2));
}

main().finally(() => {
  if (existsSync(dbPath)) rmSync(dbPath);
});
