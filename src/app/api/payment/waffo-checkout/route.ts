import { NextResponse } from 'next/server';

import { getActiveSubscription } from '@/lib/payment/credits';
import { createSubscriptionCheckout, isWaffoConfigured } from '@/lib/payment/waffo';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) {
    return NextResponse.json({ error: '请先注册或登录' }, { status: 401 });
  }

  if (!isWaffoConfigured()) {
    return NextResponse.json({ error: '支付服务未配置' }, { status: 503 });
  }

  if (await getActiveSubscription(auth.user.id)) {
    return NextResponse.json({ error: '当前订阅仍有效，无需重复订阅' }, { status: 409 });
  }

  try {
    const session = await createSubscriptionCheckout({
      userId: auth.user.id,
      email: auth.user.email,
    });
    return NextResponse.json({
      ok: true,
      checkoutUrl: session.checkoutUrl,
      sessionId: session.sessionId,
      expiresAt: session.expiresAt,
    });
  } catch (e) {
    console.error('[waffo-checkout] failed:', e);
    return NextResponse.json({ error: '创建支付会话失败' }, { status: 502 });
  }
}
