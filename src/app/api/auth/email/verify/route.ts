// POST /api/auth/email/verify — 验证 OTP,登录
import { NextRequest } from 'next/server';
import { verifyEmailOtp } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  let body: { email?: string; code?: string };
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }
  const email = (body.email || '').trim().toLowerCase();
  const code = (body.code || '').trim();

  const result = await verifyEmailOtp(email, code);
  if (!result.ok || !result.sessionId) {
    return jsonError(result.error || '登录失败', 400);
  }

  // 写 cookie
  const cookieStore = await cookies();
  cookieStore.set('mingli_session', result.sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  });

  return Response.json({ ok: true, userId: result.userId });
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
