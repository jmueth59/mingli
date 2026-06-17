// POST /api/auth/wechat/mock — 微信扫码登录 (Mock)
// 真实接入时,改用 code 调 https://api.weixin.qq.com/sns/oauth2/access_token

import { NextRequest } from 'next/server';
import { mockWechatLogin } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  let body: { code?: string };
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }
  const code = (body.code || '').trim();

  const result = await mockWechatLogin(code);
  if (!result.ok || !result.sessionId) {
    return jsonError(result.error || '登录失败', 400);
  }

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
