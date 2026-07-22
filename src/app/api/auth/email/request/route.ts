// POST /api/auth/email/request — 请求邮箱 OTP
// P0: dynamic import 避免 Vercel 无 Turso env 时顶层 import 失败导致整个路由 500
import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  let body: { email?: string };
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }
  const email = (body.email || '').trim().toLowerCase();
  if (!email) return jsonError('邮箱不能为空', 400);

  // Dynamic import: Vercel 无 env 时, 返 500 with clear message (不 crash)
  try {
    const { requestEmailOtp } = await import('@/lib/auth');
    const result = await requestEmailOtp(email);
    if (!result.ok) {
      const status = result.retryAfter ? 429 : 400;
      return Response.json(
        { error: result.error || '发送失败', retryAfter: result.retryAfter },
        {
          status,
          headers: result.retryAfter ? { 'retry-after': String(result.retryAfter) } : undefined,
        },
      );
    }

    // 生产环境绝不回传 OTP; 本地开发可保留调试体验。
    const showDevCode = process.env.NODE_ENV !== 'production' && process.env.EMAIL_OTP_DEBUG !== '0';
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
