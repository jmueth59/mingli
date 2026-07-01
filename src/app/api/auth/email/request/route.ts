// POST /api/auth/email/request — 请求邮箱 OTP
// P0: dynamic import 避免 Vercel 无 Turso env 时顶层 import 失败导致整个路由 500
import { NextRequest } from 'next/server';
import { rateLimitEmailOtp } from '@/middleware';

export async function POST(req: NextRequest) {
  let body: { email?: string };
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }
  const email = (body.email || '').trim().toLowerCase();
  if (!email) return jsonError('邮箱不能为空', 400);

  // P1 #8 — 按 email 限流 (5/小时/email, 防同 email 暴力收件箱)
  const limit = rateLimitEmailOtp(email);
  if (!limit.ok) {
    return new Response(
      JSON.stringify({ error: '该邮箱请求过于频繁, 请稍后再试', retryAfter: limit.retryAfter }),
      { status: 429, headers: { 'content-type': 'application/json', 'retry-after': String(limit.retryAfter) } }
    );
  }

  // Dynamic import: Vercel 无 env 时, 返 500 with clear message (不 crash)
  try {
    const { requestEmailOtp } = await import('@/lib/auth');
    const result = await requestEmailOtp(email);
    if (!result.ok) return jsonError(result.error || '发送失败', 400);

    // dev/mock 模式回传 OTP 方便测试; 配真实 RESEND_API_KEY 后生产不会回传
    const showDevCode = process.env.NODE_ENV !== 'production'
      || process.env.RESEND_API_KEY === 'mock'
      || process.env.EMAIL_OTP_DEBUG === '1';
    return Response.json({
      ok: true,
      devCode: showDevCode ? result.devCode : undefined,
    });
  } catch (e) {
    console.error('[email/request] failed:', e);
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
