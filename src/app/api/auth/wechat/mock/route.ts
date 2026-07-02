// POST /api/auth/wechat/mock — 微信扫码登录 (Mock)
// 真实接入时,改用 code 调 https://api.weixin.qq.com/sns/oauth2/access_token
// P0: dynamic import 避免 Vercel 无 Turso env 时顶层 import 失败
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { isMockAuthAllowed, productionNotFound } from '@/lib/server/security';
import { REFERRAL_COOKIE } from '@/lib/referrals';

export async function POST(req: NextRequest) {
  if (!isMockAuthAllowed()) return productionNotFound();

  let body: { code?: string };
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }
  const code = (body.code || '').trim();

  // Dynamic import: Vercel 无 env 时不 crash
  try {
    const { mockWechatLogin } = await import('@/lib/auth');
    const cookieStore = await cookies();
    const referralCode = cookieStore.get(REFERRAL_COOKIE)?.value || null;
    const result = await mockWechatLogin(code, referralCode);
    if (!result.ok || !result.sessionId) {
      return jsonError(result.error || '登录失败', 400);
    }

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
    console.error('[wechat/mock] failed:', e);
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
