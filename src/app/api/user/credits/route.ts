import { NextResponse } from 'next/server';

import { getCreditStatus } from '@/lib/payment/credits';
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
  return NextResponse.json({
    ok: true,
    ...status,
    creditsExpiresAt: status.creditsExpiresAt?.toISOString() || null,
    subscriptionCurrentPeriodEnd: status.subscriptionCurrentPeriodEnd?.toISOString() || null,
  });
}
