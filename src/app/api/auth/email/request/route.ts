// POST /api/auth/email/request — 请求邮箱 OTP
import { NextRequest } from 'next/server';
import { requestEmailOtp } from '@/lib/auth';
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

  const result = await requestEmailOtp(email);
  if (!result.ok) return jsonError(result.error || '发送失败', 400);

  // dev 模式回传 OTP 方便测试 (生产关闭)
  const isDev = process.env.NODE_ENV !== 'production';
  return Response.json({
    ok: true,
    devCode: isDev ? result.devCode : undefined,
  });
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
