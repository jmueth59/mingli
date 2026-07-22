import { NextResponse } from 'next/server';
import type { WebhookEventData } from '@waffo/pancake-ts';

import {
  centsFromDisplayAmount,
  dateFromIso,
  getWaffoClient,
  isExpectedWaffoWebhook,
  isWaffoConfigured,
  subscriptionStatusFromWebhook,
  userIdFromWebhook,
  webhookEnvironment,
} from '@/lib/payment/waffo';
import { hasWebhookBeenProcessed, markWebhookProcessed, upsertSubscriptionFromWaffo } from '@/lib/payment/credits';
import { grantSubscriptionReferralReward } from '@/lib/referrals';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isWaffoConfigured()) {
    console.error('[waffo-webhook] payment configuration is incomplete');
    return new Response('Payment service unavailable', { status: 503 });
  }

  const body = await req.text();
  const signature = req.headers.get('x-waffo-signature');

  let event;
  try {
    event = getWaffoClient().webhooks.verify<WebhookEventData>(body, signature, {
      environment: webhookEnvironment(),
    });
  } catch (e) {
    console.error('[waffo-webhook] invalid signature:', e);
    return new Response('Invalid signature', { status: 401 });
  }

  if (!isExpectedWaffoWebhook(event)) {
    console.warn('[waffo-webhook] unexpected event source:', {
      mode: event.mode,
      storeId: event.storeId,
    });
    return new Response('Unexpected webhook source', { status: 400 });
  }

  if (await hasWebhookBeenProcessed(event.id)) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const eventAt = dateFromIso(event.timestamp);
  if (!eventAt) return new Response('Invalid event timestamp', { status: 400 });

  const status = subscriptionStatusFromWebhook(event.eventType, event.data.orderStatus);
  const userId = userIdFromWebhook(event.data);
  if (status && userId) {
    const subscription = await upsertSubscriptionFromWaffo({
      userId,
      waffoSubscriptionId: event.data.orderId,
      waffoCustomerId: event.data.buyerEmail || null,
      status,
      currentPeriodStart: dateFromIso(event.data.currentPeriodStart),
      currentPeriodEnd: dateFromIso(event.data.currentPeriodEnd),
      amountCents: centsFromDisplayAmount(event.data.total || event.data.amount),
      currency: event.data.currency || 'USD',
      cancelAtPeriodEnd: status === 'canceling',
      canceledAt: dateFromIso(event.data.canceledAt),
      eventAt,
      metadata: {
        eventId: event.eventId,
        eventType: event.eventType,
        mode: event.mode,
        storeId: event.storeId,
        productName: event.data.productName,
      },
    });
    if (status === 'active' && subscription.applied) {
      await grantSubscriptionReferralReward({
        refereeUserId: userId,
        subscriptionId: subscription.subscriptionId,
        metadata: {
          eventId: event.eventId,
          eventType: event.eventType,
          waffoSubscriptionId: event.data.orderId,
        },
      });
    }
  } else {
    console.warn('[waffo-webhook] event ignored:', {
      eventType: event.eventType,
      hasUserId: Boolean(userId),
    });
  }

  const isNew = await markWebhookProcessed({
    id: event.id,
    eventType: event.eventType,
    eventId: event.eventId,
    payload: event,
  });

  return NextResponse.json({ received: true, duplicate: !isNew });
}
