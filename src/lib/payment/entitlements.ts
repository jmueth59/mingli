import { consumeAiCredit, refundAiCredit } from '@/lib/payment/credits';

export interface AiCreditReservation {
  consumed: boolean;
  unlimited: boolean;
  remaining: number;
  refund: (reason?: string, metadata?: Record<string, unknown> | null) => Promise<void>;
}

export type AiEntitlementReservationResult =
  | { ok: true; reservation: AiCreditReservation }
  | { ok: false; response: Response };

export async function requireAiEntitlement(input: {
  userId: string;
  feature: string;
  readingId?: string | null;
  charge?: boolean;
  language?: 'zh-CN' | 'zh-TW' | 'en';
}): Promise<Response | null> {
  const result = await reserveAiEntitlement(input);
  if (result.ok) return null;
  return result.response;
}

export async function reserveAiEntitlement(input: {
  userId: string;
  feature: string;
  readingId?: string | null;
  charge?: boolean;
  language?: 'zh-CN' | 'zh-TW' | 'en';
}): Promise<AiEntitlementReservationResult> {
  if (input.charge === false) {
    return {
      ok: true,
      reservation: {
        consumed: false,
        unlimited: false,
        remaining: 0,
        refund: async () => {},
      },
    };
  }

  const result = await consumeAiCredit({
    userId: input.userId,
    readingId: input.readingId || null,
    metadata: { feature: input.feature },
  });
  if (result.ok) {
    let refunded = false;
    return {
      ok: true,
      reservation: {
        consumed: !result.unlimited,
        unlimited: result.unlimited,
        remaining: result.remaining,
        refund: async (reason = 'ai_failed', metadata = null) => {
          if (result.unlimited || refunded) return;
          refunded = true;
          try {
            await refundAiCredit({
              userId: input.userId,
              readingId: input.readingId || null,
              consumedEventId: result.eventId || null,
              reason,
              metadata: {
                feature: input.feature,
                ...(metadata || {}),
              },
            });
          } catch (e) {
            console.error('[credits] refund failed:', e);
          }
        },
      },
    };
  }

  return {
    ok: false,
    response: Response.json({
      error: 'subscription_required',
      message: input.language === 'en'
        ? 'Your free AI credits are exhausted or expired. Subscribe to continue.'
        : input.language === 'zh-TW'
          ? '免費 AI 解讀額度已用完或已過期，請訂閱後繼續使用。'
          : '免费 AI 解读次数已用完或已过期，请订阅后继续使用。',
      pricingUrl: '/pricing',
      creditsRemaining: result.status.creditsRemaining,
      creditsExpiresAt: result.status.creditsExpiresAt?.toISOString() || null,
    }, { status: 402 }),
  };
}
