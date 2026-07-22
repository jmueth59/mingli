import { NextResponse } from 'next/server';

import { getActiveSubscription } from '@/lib/payment/credits';
import { createSubscriptionCheckout, isWaffoConfigured } from '@/lib/payment/waffo';
import { getCurrentUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CheckoutLanguage = 'zh' | 'zh-TW' | 'en';

function message(language: CheckoutLanguage, key: 'login' | 'unconfigured' | 'active' | 'failed') {
  const copy = {
    login: { zh: '请先注册或登录', 'zh-TW': '請先註冊或登入', en: 'Please register or sign in first' },
    unconfigured: { zh: '支付服务未配置', 'zh-TW': '付款服務尚未設定', en: 'Payment service is unavailable' },
    active: { zh: '当前订阅仍有效，无需重复订阅', 'zh-TW': '目前訂閱仍有效，無需重複訂閱', en: 'Your current subscription is still active' },
    failed: { zh: '创建支付会话失败', 'zh-TW': '建立付款頁面失敗', en: 'Unable to start checkout' },
  } as const;
  return copy[key][language];
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const language: CheckoutLanguage = body.language === 'en' || body.language === 'zh-TW' ? body.language : 'zh';
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: message(language, 'login') }, { status: 401 });
  }

  if (!isWaffoConfigured()) {
    return NextResponse.json({ error: message(language, 'unconfigured') }, { status: 503 });
  }

  if (await getActiveSubscription(user.id)) {
    return NextResponse.json({ error: message(language, 'active') }, { status: 409 });
  }

  try {
    const session = await createSubscriptionCheckout({
      userId: user.id,
      email: user.email,
    });
    return NextResponse.json({
      ok: true,
      checkoutUrl: session.checkoutUrl,
      sessionId: session.sessionId,
      expiresAt: session.expiresAt,
    });
  } catch (e) {
    console.error('[waffo-checkout] failed:', e);
    return NextResponse.json({ error: message(language, 'failed') }, { status: 502 });
  }
}
