import { NextResponse } from 'next/server';

import { getCreditStatus } from '@/lib/payment/credits';
import { claimDailyCheckin } from '@/lib/referrals';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) {
    return NextResponse.json({ error: '请先注册或登录' }, { status: 401 });
  }

  const checkin = await claimDailyCheckin(auth.user.id);
  const status = await getCreditStatus(auth.user.id);
  return NextResponse.json({
    ok: true,
    checkin,
    creditsRemaining: status.creditsRemaining,
    creditsExpiresAt: status.creditsExpiresAt?.toISOString() || null,
  });
}

