# HANDOVER - Payment: Freemium + Waffo Pancake Subscription

Date: 2026-07-01
Project: `/Users/chenchao/mingli`
Production domain: `https://mingli.dev`
Vercel project: `svenshop/mingli`
Author: Hermes (consulted, not implementer)

## TL;DR

Replace the current "single-paywall-after-fortune-telling" model with:

- Every new user gets **3 free AI interpretation credits** at sign-up
- Credits are **valid for 30 days** (counted from registration timestamp 00:00)
- Each AI interpretation call (起卦 / 解梦 / 紫微 / 八字 / 奇门 / 测字 / 取名 / 因缘) consumes **1 credit**
- When **credits = 0** OR **credits expired** → user must subscribe
- Subscription = **Waffo Pancake monthly** at **$4.99 USD / month**
- Active subscription = unlimited calls (no credit consumption)
- Free trial = 30 days / 3 credits (whichever runs out first). No separate trial period on Waffo side.

This replaces ALL the existing local payment mock + 付费墙 logic. No single-purchase option, no top-up packs.

## Decisions confirmed by user (2026-07-01)

| # | Question | Answer |
|---|---|---|
| Q1 | Existing ¥29.9 orders handling | Give 3 credits directly. Production mock 404'd since 503c7ea, no real money collected, no refunds. |
| Q2 | Migration pace | A — phased (灰度): add credits system + keep `unlocked` for 1 week, then drop |
| Q3 | UX when credits=0 | Hard paywall: 起卦 button disabled + redirect to `/pricing` |
| Q4 | Trial model | C — 3 free calls / 30 days (the 3-credit window IS the trial) |
| Q5 | Failed payment grace | 3-day grace after `SubscriptionCanceling` event (Vercel-side check) |
| Q6 | Handover vs direct implementation | A — HANDOVER (this document) to Codex |
| Q7 | 30-day countdown starts when | A — registration timestamp 00:00 |

## Current state (verified by Hermes 2026-07-01)

See `HANDOVER-CODEX-2026-07-01-AUTH-OAUTH.md` for the broader production state.

## Codex implementation update (2026-07-02)

Implemented and verified locally:

- Installed `@waffo/pancake-ts`.
- Added `users.credits_remaining` and `users.credits_expires_at`.
- Added `subscriptions`, `ai_credit_events`, and `webhook_events`.
- Added signup credit grant: 3 AI credits, expiring at 00:00 after 30 days.
- Added credit consumption before all AI interpretation SSE routes.
- Added `GET /api/user/credits`.
- Added `POST /api/payment/waffo-checkout`.
- Added `POST /api/payment/webhook` with raw-body Waffo signature verification and webhook deduplication.
- Added `/pricing` and `/account/subscription`.
- Removed old `POST /api/readings/[id]?action=unlock`.
- Stopped the main UI from sending users to local mock checkout.
- Kept old local mock payment files for the one-week grace period; production remains disabled unless `PAYMENT_MOCK_ENABLED=1`.

Waffo test resources created through the SDK:

- Merchant ID: `MER_4NFyr2gxjFui4YfsOUY2OI`
- Store ID: `STO_40wrEEkm4youj5VwsJrWpz`
- Product ID: `PROD_0VB2NTRgtiMTDrphG6e8Cc`
- Product: `Mingli Pro Monthly`, subscription, monthly, USD `4.99`, tax category `saas`
- Webhook ID: `2b3e85fd-b979-46c9-91f2-2ff4740c7278`
- Webhook URL: `https://mingli.dev/api/payment/webhook`
- Webhook mode: test

Vercel production env vars added:

- `WAFFO_MERCHANT_ID`
- `WAFFO_STORE_ID`
- `WAFFO_PRODUCT_ID`
- `WAFFO_ENV=test`
- `WAFFO_PRIVATE_KEY`

Security note:

- The Waffo private key used for this test setup was pasted into chat. Treat it as compromised. Before real production payments, revoke it in Waffo, create a new key, update Vercel, and redeploy.

Local verification:

- `npm run lint` passed.
- `npm run build` passed.

### Files to remove or rewrite

| File | Current | Action |
|---|---|---|
| `src/lib/payment/local.ts` | mock payment engine, hardcodes `PRICING = { full: ¥29.9, tier: ¥9.9 }` | **Delete** (after 1 week grace) |
| `src/app/api/payment/local-checkout/route.ts` | mock checkout | **Delete** |
| `src/app/api/payment/local-verify/[orderId]/route.ts` | mock verify | **Delete** |
| `src/app/pay/[orderId]/page.tsx` | mock pay page | **Delete** |
| `src/app/pay/[orderId]/pay-client.tsx` | mock pay UI | **Delete** |
| `src/app/api/readings/[id]/route.ts:35` (the `?action=unlock` branch) | Day 5 mock unlock, **frontend not calling** | **Delete immediately** (security) |
| `src/db/schema.ts` | has `readings.unlocked/unlockedAt`, `orders` table | **Add** `users.credits_remaining`, `users.credits_expires_at`; **add** `subscriptions` table; **add** `ai_credit_events` table. Keep `readings.unlocked` for 1 week then drop. |
| `src/db/migrate.ts` | SQL mirrors schema | Update to match new schema |
| `src/app/my/my-client.tsx:49` | calls `/api/payment/local-checkout` | Rewrite: call `/api/payment/waffo-checkout` (or credits check) |
| `src/app/hexagram/hexagram-client.tsx:146` | `PaywallBlock` / `PaywallFade` | Rewrite: show "剩余 N 次" badge or "订阅解锁无限次" CTA |
| `src/lib/auth.ts` | sign-up flow | Add: after `users` row created, grant 3 credits + set `credits_expires_at = now + 30 days` |
| `src/lib/server/security.ts` | mock payment gates | Add `isWaffoEnabled()` guard. Keep `isMockPaymentAllowed()` for now (grace period), mark for removal in 1 week |
| `next.config.ts` / `package.json` | — | Add `@waffo/pancake-ts` to dependencies |

### Files to add

| File | Purpose |
|---|---|
| `src/lib/payment/credits.ts` | `consumeCredit(userId, readingId)`, `grantCredits(userId, delta, reason, expiresAt?)`, `hasCredit(userId)`, `expireCredits(userId)` |
| `src/lib/payment/waffo.ts` | WaffoPancake client singleton + `createSubscriptionCheckout()` + helpers |
| `src/app/api/payment/waffo-checkout/route.ts` | Create subscription checkout session, return `checkoutUrl` |
| `src/app/api/payment/webhook/route.ts` | Unified webhook entry, `verifyWebhook()`, dispatches by `eventType` (4 event types) |
| `src/app/api/user/credits/route.ts` | GET current credits + subscription status |
| `src/app/pricing/page.tsx` | Pricing page: "订阅 $4.99/月 无限次" + "或注册免费用 3 次 / 30 天" |
| `src/app/account/subscription/page.tsx` | Manage subscription (cancel / next billing date) — links to Waffo customer portal |

### Files NOT to touch

- `src/middleware.ts` (rate limit, CSRF) — should still apply to new routes
- `next.config.ts` security headers / CSP — DO NOT delete, this will break the Waffo connect-src
- Auth routes (Google, Email) — leave them alone, sign-up hook is added in `auth.ts`
- All other tool pages (bazi / qian / ziwei / naming / dream / yinyuan) — they just need to call `consumeCredit` instead of their current logic (which I haven't traced, may or may not exist)

## New data model

### Schema changes (Drizzle / Turso SQLite)

```ts
// ADD to users table
users.credits_remaining INTEGER NOT NULL DEFAULT 3
users.credits_expires_at INTEGER  // unix ms, null if user has active sub or never registered

// NEW table
subscriptions {
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,           // 1 sub per user
  waffo_subscription_id TEXT NOT NULL,    // from Waffo webhook
  waffo_customer_id TEXT,
  status TEXT NOT NULL,                    // 'trialing' | 'active' | 'canceling' | 'canceled' | 'past_due'
  current_period_start INTEGER,
  current_period_end INTEGER,
  trial_end INTEGER,                       // null since we don't use Waffo trial (3-credit IS our trial)
  plan TEXT NOT NULL DEFAULT 'monthly',    // future-proof for annual etc.
  amount_cents INTEGER NOT NULL DEFAULT 499,
  currency TEXT NOT NULL DEFAULT 'USD',
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,  // bool
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  canceled_at INTEGER
}

// NEW table (audit log, append-only)
ai_credit_events {
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,                // 'signup_bonus' | 'reading_consumed' | 'subscription_grant' | 'manual_topup' | 'expired'
  credits_delta INTEGER NOT NULL,          // can be negative
  reading_id TEXT,                         // nullable
  subscription_id TEXT,                    // nullable
  metadata TEXT,                           // JSON, for debugging
  created_at INTEGER NOT NULL
}
```

### DON'T drop yet (1 week grace)

- `readings.unlocked`, `readings.unlocked_at` — keep, but stop writing to them
- `orders` table — keep, but no new rows after 1 week

After 1 week of production data showing credits work, write a migration to drop `readings.unlocked` and archive `orders` (export + DROP TABLE).

## Business logic: credits

### Sign-up bonus

In `src/lib/auth.ts` wherever new user is created, after the `db.insert(users)` call:

```ts
import { grantCredits } from "@/lib/payment/credits"
await grantCredits({
  userId: newUser.id,
  delta: 3,
  eventType: "signup_bonus",
  expiresAt: startOfDay(addDays(now(), 30)),  // Q7 answer A
})
```

### Per-AI-call consumption

In every AI call endpoint (hexagram / bazi / etc.):

```ts
import { hasCredit, consumeCredit, expireCreditsIfDue } from "@/lib/payment/credits"
import { getActiveSubscription } from "@/lib/payment/subscription"

// 1. Expire if past 30 days (Q7 A)
await expireCreditsIfDue(userId)

// 2. Check subscription (priority over credits)
const sub = await getActiveSubscription(userId)
if (sub) {
  // unlimited, proceed
} else {
  // 3. Check credits
  const remaining = await hasCredit(userId)
  if (!remaining) {
    return new Response("subscription_required", { status: 402 })
  }
  await consumeCredit(userId, readingId)
}

// 4. Generate the reading (existing code)
```

### Webhook → grant unlimited (no credit consumption)

`/api/payment/webhook/route.ts`:

```ts
import { verifyWebhook, WebhookEventType } from "@waffo/pancake-ts"
import { db } from "@/db"
import { subscriptions } from "@/db/schema"

export async function POST(request: Request) {
  const body = await request.text()  // CRITICAL: raw bytes, not .json()
  const sig = request.headers.get("x-waffo-signature")
  
  try {
    const event = verifyWebhook(body, sig)
    switch (event.eventType) {
      case WebhookEventType.SubscriptionActivated:
      case WebhookEventType.OrderCompleted:
        // upsert subscription row
        // (also: handle re-activation, period extension)
        break
      case WebhookEventType.SubscriptionCanceling:
        // mark cancel_at_period_end = true
        // grace period logic here
        break
      case WebhookEventType.SubscriptionCanceled:
        // mark status='canceled', subscription no longer active
        break
      case WebhookEventType.RefundSucceeded:
        // mark status='canceled' + audit
        break
    }
    return NextResponse.json({ received: true })
  } catch {
    return new Response("Invalid signature", { status: 401 })
  }
}
```

## Waffo Pancake integration

### SDK

```
npm install @waffo/pancake-ts
```

- Server-side only
- Node 18+
- Zero dependencies
- Source: https://docs.waffo.ai/zh/integrate/nextjs

### Env vars

| Var | Source | Example (test) | Example (prod) |
|---|---|---|---|
| `WAFFO_MERCHANT_ID` | Dashboard → Merchant → API & Development | `MER_4NFyr2gxjFui4YfsOUY2OI` | TBD |
| `WAFFO_PRIVATE_KEY` | Same place, generate RSA key (or paste existing) | RSA PEM, base64, or `\n`-escaped | different from test |
| `WAFFO_STORE_ID` | After creating a Store in Dashboard | `store_xxx` | same format |
| `WAFFO_PRODUCT_ID` | After creating monthly subscription Product in Dashboard | `prod_xxx` | same format |

**CRITICAL:** The `WAFFO_PRIVATE_KEY` that user pasted in chat on 2026-07-01 (`MER_4NFyr2gxjFui4YfsOUY2OI` + the giant RSA blob) **MUST be revoked in Waffo Dashboard** and re-generated. Treat as compromised because it lived in chat history. Generate a new key before going to production.

### Waffo Dashboard setup checklist (Codex's first task)

1. Login to https://waffo.ai
2. **Stores** → create "Mingli" store → save `storeId`
3. **Products** → create "Mingli Pro Monthly" subscription product:
   - Price: USD 4.99
   - Billing period: monthly
   - Currency: USD
   - Tax category: saas
4. Save `productId`
5. **API Keys** → create key → copy Merchant ID + private key (download .pem or copy the base64)
6. **Revoke the key that was pasted in chat** (the one with `MER_4NFyr2gxjFui4YfsOUY2OI` and the giant blob)
7. **Webhooks** → create endpoint:
   - URL: `https://mingli.dev/api/payment/webhook`
   - Events: `order.completed`, `subscription.activated`, `subscription.canceling`, `subscription.canceled`, `refund.succeeded`
8. **Publish** the product (call `client.subscriptionProducts.publish({ id })` or use Dashboard UI). Without this, prod checkout silently fails.

### Create checkout (waffo.ts)

```ts
import { WaffoPancake, CheckoutSessionProductType } from "@waffo/pancake-ts"

const client = new WaffoPancake({
  merchantId: process.env.WAFFO_MERCHANT_ID!,
  privateKey: process.env.WAFFO_PRIVATE_KEY!,
})

export async function createSubscriptionCheckout({
  userId, email,
}: { userId: string; email: string }) {
  const session = await client.checkout.createSession({
    storeId: process.env.WAFFO_STORE_ID!,
    productId: process.env.WAFFO_PRODUCT_ID!,
    productType: CheckoutSessionProductType.Subscription,
    currency: "USD",
    buyerEmail: email,
    metadata: { userId },
    successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/account/subscription?status=success`,
  })
  return session.checkoutUrl
}
```

### Test mode

- Test card: `4576 7500 0000 0110` (success), `4576 7500 0000 0220` (decline)
- Waffo products default to test mode until `publish()` is called
- Use `cloudflared tunnel --url http://localhost:3000` for local webhook testing. **DO NOT use localtunnel** (it strips `X-Waffo-Signature` header)

## Phased rollout (recommended)

### Week 0: Build + ship (Codex executes)

1. Install SDK
2. Add schema (users.credits_*, new tables, keep readings.unlocked for now)
3. Write credits.ts + waffo.ts
4. Write new API routes
5. Wire sign-up bonus into auth.ts
6. Wire consumeCredit into AI call endpoints
7. Update UI: credits badge, /pricing page, /account/subscription page
8. **Keep** old payment files but make them no-op (don't delete yet)
9. **Keep** `readings.unlocked` writes for old users' existing readings
10. Lint + build + push to Vercel preview
11. User review + test on preview URL
12. Deploy to prod with Waffo test mode (still safe, no real money)
13. Verify webhook receives events on prod

### Week 1: Cleanup

1. Confirm credits system working in prod for 7 days
2. Write migration to drop `readings.unlocked` columns
3. Drop `readings.unlocked_at` column
4. Stop writing to `orders` table
5. Archive `orders` rows (export to backup) but don't drop
6. Remove `local.ts` and `local-*` routes
7. Remove `pay-client.tsx`
8. Remove `isMockPaymentAllowed` from security.ts
9. Remove `PAYMENT_MOCK_ENABLED` env from Vercel

## Security checklist

- [ ] Webhook handler uses `request.text()` (raw bytes), NOT `request.json()` (SDK signature will fail otherwise)
- [ ] Waffo SDK includes replay-attack protection by default
- [ ] Every new credit deduction writes an `ai_credit_events` row (audit)
- [ ] Every webhook event writes an `ai_credit_events` row (for subscription changes)
- [ ] The private key pasted in chat is REVOKED and a new one generated
- [ ] `WAFFO_PRIVATE_KEY` is in Vercel env, NOT in code
- [ ] No `.env*` files committed
- [ ] Waffo webhook URL is HTTPS and points to `https://mingli.dev/api/payment/webhook`
- [ ] `?action=unlock` route in `src/app/api/readings/[id]/route.ts:35` is DELETED before shipping (security)

## Verification commands

```bash
# Local
cd /Users/chenchao/mingli
npm run lint
npm run build

# Test webhook locally
cloudflared tunnel --url http://localhost:3000
# Copy the *.trycloudflare.com URL
# In Waffo Dashboard → Webhooks → set URL to https://<random>.trycloudflare.com/api/payment/webhook
# Trigger a test checkout, watch logs

# Production smoke
curl -sS https://mingli.dev/api/payment/waffo-checkout -X POST -d '{}' -H 'Content-Type: application/json'
# Expected: 401 (no auth) — confirms route exists, is gated by requireApiSession
```

## Out of scope (defer)

- Apple Pay / Google Pay button integration (Waffo handles this on their checkout page automatically if user is on a supported device)
- Annual subscription plan (only monthly for now)
- Coupon codes / promo codes
- Multiple tiers (we only have 1 plan)
- Resubscribe flow (cancel + re-subscribe)
- Email notifications for "X days left in trial" (can add later via Resend)
- Migration of historical `orders` data (preserve for now, archive later)

## Do not change without explicit decision

- Don't add a single-purchase / top-up option. Decision: subscription only.
- Don't add a free trial period on Waffo side. Decision: 3 credits / 30 days IS the trial.
- Don't reduce grace period below 3 days. User policy: "少即是多 + 不要严苛".
- Don't drop `readings.unlocked` until 7 days of production data confirms credits work.
- Don't commit `.env*` or any secret values.
- Don't paste new Waffo private keys in chat (use Vercel env / direct file).

## Open questions for Codex

1. Waffo env vars: are they obtained and in Vercel? (`WAFFO_MERCHANT_ID`, `WAFFO_PRIVATE_KEY`, `WAFFO_STORE_ID`, `WAFFO_PRODUCT_ID`)
2. User verified that the leaked test key has been revoked in Waffo Dashboard?
3. AI call endpoints: please trace which endpoints actually invoke LLM (I see `hexagram-client.tsx` but not sure about bazi / qian / ziwei / naming / dream / yinyuan). Add `consumeCredit` to all of them.
4. Is there existing "first 3 calls free" logic anywhere that we should replace (vs. add)?

## Handoff checklist

- [ ] Codex reads this file + the AUTH-OAUTH HANDOVER
- [ ] Codex reads Waffo docs: https://docs.waffo.ai/zh/integrate/nextjs
- [ ] Codex creates Waffo Dashboard setup (store, product, key, webhook)
- [ ] Codex revokes the leaked test key
- [ ] Codex creates 5 commits:
  1. `feat(schema): add credits + subscription tables (keep readings.unlocked)`
  2. `feat(payment): add credits.ts + waffo.ts helpers`
  3. `feat(api): add waffo-checkout + webhook routes`
  4. `feat(auth): grant 3 credits on sign-up`
  5. `feat(ai): consume credit on every AI call; add credits badge UI; /pricing page; /account/subscription page`
- [ ] After 7 days: `chore(schema): drop readings.unlocked columns + archive orders`
- [ ] Update HANDOVER with: "Freemium + Waffo subscription shipped on YYYY-MM-DD"
