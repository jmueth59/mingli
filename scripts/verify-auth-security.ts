import { strict as assert } from 'node:assert';
import { rm } from 'node:fs/promises';

const databasePath = '.tmp-verify-auth-security.db';
process.env.TURSO_DATABASE_URL = `file:${databasePath}`;
process.env.RESEND_API_KEY = 'mock';
process.env.EMAIL_OTP_DEBUG = '1';

async function main() {
  const [{ requestEmailOtp, verifyEmailOtp }, { db, client }, { otps }, { eq, desc }] = await Promise.all([
    import('../src/lib/auth'),
    import('../src/db'),
    import('../src/db/schema'),
    import('drizzle-orm'),
  ]);

  try {
    const replayEmail = `auth-replay-${Date.now()}@example.test`;
    const requested = await requestEmailOtp(replayEmail);
    assert.equal(requested.ok, true);
    assert.match(requested.devCode || '', /^\d{6}$/);

    const [stored] = await db
      .select()
      .from(otps)
      .where(eq(otps.email, replayEmail))
      .orderBy(desc(otps.createdAt))
      .limit(1);
    assert.ok(stored);
    assert.match(stored.code, /^h1:[A-Za-z0-9_-]{43}$/);
    assert.notEqual(stored.code, requested.devCode);

    const wrong = await verifyEmailOtp(replayEmail, '999999');
    assert.equal(wrong.ok, false);
    const [afterWrong] = await db.select().from(otps).where(eq(otps.id, stored.id)).limit(1);
    assert.equal(afterWrong.attempts, 1);

    const verified = await verifyEmailOtp(replayEmail, requested.devCode || '');
    assert.equal(verified.ok, true);
    assert.ok(verified.sessionId);
    const replayed = await verifyEmailOtp(replayEmail, requested.devCode || '');
    assert.equal(replayed.ok, false);

    const lockEmail = `auth-lock-${Date.now()}@example.test`;
    const lockRequest = await requestEmailOtp(lockEmail);
    assert.equal(lockRequest.ok, true);
    for (let index = 0; index < 5; index += 1) {
      const result = await verifyEmailOtp(lockEmail, '999999');
      assert.equal(result.ok, false);
    }
    const lockedCorrectCode = await verifyEmailOtp(lockEmail, lockRequest.devCode || '');
    assert.equal(lockedCorrectCode.ok, false);

    const concurrentEmail = `auth-concurrent-${Date.now()}@example.test`;
    const concurrentRequest = await requestEmailOtp(concurrentEmail);
    assert.equal(concurrentRequest.ok, true);
    const concurrentResults = await Promise.all([
      verifyEmailOtp(concurrentEmail, concurrentRequest.devCode || ''),
      verifyEmailOtp(concurrentEmail, concurrentRequest.devCode || ''),
    ]);
    assert.equal(concurrentResults.filter((result) => result.ok).length, 1);

    const limitedEmail = `auth-limit-${Date.now()}@example.test`;
    for (let index = 0; index < 5; index += 1) {
      const result = await requestEmailOtp(limitedEmail);
      assert.equal(result.ok, true);
    }
    const limited = await requestEmailOtp(limitedEmail);
    assert.equal(limited.ok, false);
    assert.equal(limited.retryAfter, 60 * 60);

    console.log(JSON.stringify({
      ok: true,
      checks: {
        otpStoredAsHmac: true,
        failedAttemptRecorded: true,
        failedAttemptLockout: true,
        otpSingleUse: true,
        concurrentReplayBlocked: true,
        durableEmailRequestLimit: true,
      },
    }, null, 2));
  } finally {
    client.close();
    await Promise.allSettled([
      rm(databasePath, { force: true }),
      rm(`${databasePath}-shm`, { force: true }),
      rm(`${databasePath}-wal`, { force: true }),
    ]);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
