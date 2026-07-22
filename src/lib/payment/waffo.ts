import {
  Environment,
  SubscriptionOrderStatus,
  WaffoPancake,
  WebhookEventType,
  type WebhookEvent,
  type WebhookEventData,
} from '@waffo/pancake-ts';

export const WAFFO_MONTHLY_AMOUNT_CENTS = 499;
export const WAFFO_MONTHLY_AMOUNT_DISPLAY = '4.99';
export const WAFFO_CURRENCY = 'USD';

export type WaffoMode = 'test' | 'prod';
export type SubscriptionStatus = 'active' | 'canceling' | 'canceled' | 'past_due';

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev').replace(/\/+$/, '');
}

function privateKey(): string | null {
  if (process.env.WAFFO_PRIVATE_KEY_BASE64) {
    return Buffer.from(process.env.WAFFO_PRIVATE_KEY_BASE64, 'base64').toString('utf8');
  }
  return process.env.WAFFO_PRIVATE_KEY || null;
}

export function waffoMode(): WaffoMode {
  return process.env.WAFFO_ENV === 'prod' ? 'prod' : 'test';
}

export function isWaffoConfigured(): boolean {
  if (process.env.NODE_ENV === 'production' && waffoMode() !== 'prod') return false;

  return Boolean(
    process.env.WAFFO_MERCHANT_ID &&
      privateKey() &&
      process.env.WAFFO_STORE_ID &&
      process.env.WAFFO_PRODUCT_ID,
  );
}

export function getWaffoClient(): WaffoPancake {
  const merchantId = process.env.WAFFO_MERCHANT_ID;
  const key = privateKey();
  if (!merchantId || !key) {
    throw new Error('Waffo merchant credentials are not configured');
  }
  return new WaffoPancake({
    merchantId,
    privateKey: key,
  });
}

export async function createSubscriptionCheckout(input: {
  userId: string;
  email?: string | null;
}) {
  const productId = process.env.WAFFO_PRODUCT_ID;
  if (!productId) throw new Error('Waffo product is not configured');

  const client = getWaffoClient();
  return client.checkout.createSession({
    productId,
    currency: WAFFO_CURRENCY,
    buyerEmail: input.email || undefined,
    orderMerchantExternalId: `mingli-sub-${input.userId}`,
    successUrl: `${siteUrl()}/account/subscription?status=success`,
    darkMode: true,
    metadata: {
      userId: input.userId,
      plan: 'monthly',
      source: 'mingli',
    },
  });
}

export function webhookEnvironment(): `${Environment}` {
  return waffoMode() === 'prod' ? Environment.Prod : Environment.Test;
}

export function isExpectedWaffoWebhook(event: WebhookEvent<WebhookEventData>): boolean {
  return event.mode === waffoMode() && event.storeId === process.env.WAFFO_STORE_ID;
}

function statusFromOrderStatus(value?: string): SubscriptionStatus | null {
  const status = value?.trim().toLowerCase();
  if (status === SubscriptionOrderStatus.Active) return 'active';
  if (status === SubscriptionOrderStatus.Canceling) return 'canceling';
  if (
    status === SubscriptionOrderStatus.Canceled
    || status === SubscriptionOrderStatus.Closed
    || status === SubscriptionOrderStatus.Expired
    || status === 'cancelled'
  ) return 'canceled';
  if (status === SubscriptionOrderStatus.PastDue || status === 'past-due') return 'past_due';
  return null;
}

export function subscriptionStatusFromWebhook(
  eventType: string,
  orderStatus?: string,
): SubscriptionStatus | null {
  const reportedStatus = statusFromOrderStatus(orderStatus);

  switch (eventType) {
    case WebhookEventType.SubscriptionActivated:
    case WebhookEventType.SubscriptionPaymentSucceeded:
    case WebhookEventType.SubscriptionUncanceled:
      return reportedStatus || 'active';
    case WebhookEventType.SubscriptionCanceling:
      return 'canceling';
    case WebhookEventType.SubscriptionCanceled:
      return 'canceled';
    case WebhookEventType.SubscriptionPastDue:
      return 'past_due';
    case WebhookEventType.SubscriptionUpdated:
      return reportedStatus;
    case WebhookEventType.RefundSucceeded:
      return reportedStatus === 'canceled' ? 'canceled' : null;
    default:
      return null;
  }
}

export function userIdFromWebhook(data: WebhookEventData): string | null {
  return data.merchantProvidedBuyerIdentity || data.orderMetadata?.userId || null;
}

export function dateFromIso(value?: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function centsFromDisplayAmount(value?: string): number {
  if (!value) return WAFFO_MONTHLY_AMOUNT_CENTS;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return WAFFO_MONTHLY_AMOUNT_CENTS;
  return Math.round(parsed * 100);
}
