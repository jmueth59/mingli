// POST /api/auth/email/verify — 验证 OTP,登录
// P0: dynamic import 避免 Vercel 无 Turso env 时顶层 import 失败
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { checkVerifyLockout, recordVerifyFailure, clearVerifyFailures } from '@/middleware';
import { REFERRAL_COOKIE } from '@/lib/referrals';

export async function POST(req: NextRequest) {
  let body: { email?: string; code?: string };
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }
  const email = (body.email || '').trim().toLowerCase();
  const code = (body.code || '').trim();

  // P1 #9 — 防验证码爆破
  const lock = checkVerifyLockout(email);
  if (lock.locked) {
    return new Response(
      JSON.stringify({ error: '该邮箱验证失败次数过多, 已暂时锁定', retryAfter: lock.retryAfter }),
      { status: 429, headers: { 'content-type': 'application/json', 'retry-after': String(lock.retryAfter) } }
    );
  }

  // Dynamic import: Vercel 无 env 时不 crash
  try {
    const { verifyEmailOtp } = await import('@/lib/auth');
    const cookieStore = await cookies();
    const referralCode = cookieStore.get(REFERRAL_COOKIE)?.value || null;
    const result = await verifyEmailOtp(email, code, referralCode);
    if (!result.ok || !result.sessionId) {
      recordVerifyFailure(email);  // P1 #9: 记录失败
      return jsonError(result.error || '登录失败', 400);
    }
    clearVerifyFailures(email);  // P1 #9: 成功清零

    // 写 cookie
    cookieStore.set('mingli_session', result.sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });
    cookieStore.delete(REFERRAL_COOKIE);

    return Response.json({ ok: true, userId: result.userId });
  } catch (e) {
    console.error('[email/verify] failed:', e);
    return jsonError(
      process.env.NODE_ENV === 'production'
        ? '服务暂时不可用, 请稍后再试'
        : `dev 错误: ${e instanceof Error ? e.message : String(e)}`,
      500
    );
  }
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
