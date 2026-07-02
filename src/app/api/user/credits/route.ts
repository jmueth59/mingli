import { NextResponse } from 'next/server';

import { getCreditStatus } from '@/lib/payment/credits';
import { checkDailyCheckinStatus, ensureReferralCode } from '@/lib/referrals';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) {
    return NextResponse.json({ error: '请先注册或登录' }, { status: 401 });
  }

  const status = await getCreditStatus(auth.user.id);
  const referralCode = await ensureReferralCode(auth.user.id);
  const checkin = await checkDailyCheckinStatus(auth.user.id);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev').replace(/\/+$/, '');
  return NextResponse.json({
    ok: true,
    ...status,
    referralCode,
    referralUrl: `${siteUrl}/?ref=${encodeURIComponent(referralCode)}`,
    dailyCheckin: checkin,
    creditsExpiresAt: status.creditsExpiresAt?.toISOString() || null,
    subscriptionCurrentPeriodEnd: status.subscriptionCurrentPeriodEnd?.toISOString() || null,
  });
}
