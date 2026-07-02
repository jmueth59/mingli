import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

import { REFERRAL_COOKIE } from '@/lib/referrals';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function normalizeReferralCode(value?: string | null): string | null {
  const code = (value || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return code || null;
}

export async function POST(req: NextRequest) {
  let body: { ref?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const ref = normalizeReferralCode(body.ref);
  if (!ref) return NextResponse.json({ error: 'Invalid referral code' }, { status: 400 });

  const cookieStore = await cookies();
  cookieStore.set(REFERRAL_COOKIE, ref, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  });

  return NextResponse.json({ ok: true });
}

