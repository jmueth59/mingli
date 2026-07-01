import { consumeAiCredit } from '@/lib/payment/credits';

export async function requireAiEntitlement(input: {
  userId: string;
  feature: string;
  readingId?: string | null;
}): Promise<Response | null> {
  const result = await consumeAiCredit({
    userId: input.userId,
    readingId: input.readingId || null,
    metadata: { feature: input.feature },
  });
  if (result.ok) return null;

  return Response.json({
    error: 'subscription_required',
    message: '免费 AI 解读次数已用完或已过期，请订阅后继续使用。',
    pricingUrl: '/pricing',
    creditsRemaining: result.status.creditsRemaining,
    creditsExpiresAt: result.status.creditsExpiresAt?.toISOString() || null,
  }, { status: 402 });
}
