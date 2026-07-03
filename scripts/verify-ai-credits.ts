import { randomUUID } from 'node:crypto';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const dbPath = resolve(process.cwd(), '.tmp-verify-ai-credits.db');
if (existsSync(dbPath)) rmSync(dbPath);
process.env.TURSO_DATABASE_URL = `file:${dbPath}`;
delete process.env.TURSO_AUTH_TOKEN;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function main() {
  const { db, ensureSchema } = await import('../src/db');
  const { aiCreditEvents, subscriptions, users } = await import('../src/db/schema');
  const { eq } = await import('drizzle-orm');
  const { consumeAiCredit, getCreditStatus } = await import('../src/lib/payment/credits');
  const { reserveAiEntitlement } = await import('../src/lib/payment/entitlements');

  await ensureSchema();

  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const past = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const freeUserId = `credit-free-${randomUUID()}`;
  await db.insert(users).values({
    id: freeUserId,
    email: `${freeUserId}@example.test`,
    creditsRemaining: 1,
    creditsExpiresAt: future,
  });

  const reservation = await reserveAiEntitlement({
    userId: freeUserId,
    feature: 'verify-credit',
    readingId: 'reading-1',
  });
  assert(reservation.ok, 'free user with 1 credit should reserve AI entitlement');
  assert(reservation.reservation.consumed === true, 'free reservation should consume one credit');
  assert(reservation.reservation.remaining === 0, 'remaining credit should be 0 after reserve');

  const exhausted = await reserveAiEntitlement({
    userId: freeUserId,
    feature: 'verify-credit',
    readingId: 'reading-2',
  });
  assert(!exhausted.ok, 'free user with 0 credits should be blocked');

  await reservation.reservation.refund('verify_failure', { phase: 'first' });
  await reservation.reservation.refund('verify_failure', { phase: 'duplicate' });
  const afterRefund = await getCreditStatus(freeUserId);
  assert(afterRefund.creditsRemaining === 1, 'refund should restore exactly one credit');

  const events = await db.select().from(aiCreditEvents).where(eq(aiCreditEvents.userId, freeUserId));
  assert(events.filter((event) => event.eventType === 'reading_consumed').length === 1, 'one consume event expected');
  assert(events.filter((event) => event.eventType === 'reading_refunded').length === 1, 'duplicate refund should not write twice');

  const concurrentUserId = `credit-concurrent-${randomUUID()}`;
  await db.insert(users).values({
    id: concurrentUserId,
    email: `${concurrentUserId}@example.test`,
    creditsRemaining: 1,
    creditsExpiresAt: future,
  });
  const concurrent = await Promise.all([
    consumeAiCredit({ userId: concurrentUserId, metadata: { case: 'concurrent-a' } }),
    consumeAiCredit({ userId: concurrentUserId, metadata: { case: 'concurrent-b' } }),
  ]);
  assert(concurrent.filter((result) => result.ok).length === 1, 'only one concurrent request may consume the last credit');
  assert(concurrent.filter((result) => !result.ok).length === 1, 'one concurrent request should be rejected');

  const activeUserId = `credit-active-${randomUUID()}`;
  await db.insert(users).values({
    id: activeUserId,
    email: `${activeUserId}@example.test`,
    creditsRemaining: 0,
    creditsExpiresAt: past,
  });
  await db.insert(subscriptions).values({
    id: randomUUID(),
    userId: activeUserId,
    waffoSubscriptionId: `sub-active-${randomUUID()}`,
    status: 'active',
    currentPeriodStart: new Date(),
    currentPeriodEnd: future,
    plan: 'monthly',
    amountCents: 499,
    currency: 'USD',
  });
  const activeConsume = await consumeAiCredit({ userId: activeUserId, metadata: { case: 'active-subscription' } });
  assert(activeConsume.ok && activeConsume.unlimited, 'active subscription should allow unlimited AI');
  const activeStatus = await getCreditStatus(activeUserId);
  assert(activeStatus.creditsRemaining === 0, 'active subscription should not deduct credits');

  const expiredSubUserId = `credit-expired-sub-${randomUUID()}`;
  await db.insert(users).values({
    id: expiredSubUserId,
    email: `${expiredSubUserId}@example.test`,
    creditsRemaining: 0,
    creditsExpiresAt: past,
  });
  await db.insert(subscriptions).values({
    id: randomUUID(),
    userId: expiredSubUserId,
    waffoSubscriptionId: `sub-expired-${randomUUID()}`,
    status: 'active',
    currentPeriodStart: past,
    currentPeriodEnd: past,
    plan: 'monthly',
    amountCents: 499,
    currency: 'USD',
  });
  const expiredSubConsume = await consumeAiCredit({ userId: expiredSubUserId, metadata: { case: 'expired-subscription' } });
  assert(!expiredSubConsume.ok, 'expired active subscription row should not allow unlimited AI');

  console.log(JSON.stringify({
    ok: true,
    checks: {
      reserveConsumesCredit: true,
      refundRestoresOnce: true,
      concurrentLastCreditAtomic: true,
      activeSubscriptionUnlimited: true,
      expiredSubscriptionBlocked: true,
    },
  }, null, 2));
}

main().finally(() => {
  if (existsSync(dbPath)) rmSync(dbPath);
});
