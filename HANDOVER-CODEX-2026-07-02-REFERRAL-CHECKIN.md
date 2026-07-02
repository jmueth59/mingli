# HANDOVER - Referral, Check-in, Patron Identity

Date: 2026-07-02
Owner: Codex
Project: `/Users/chenchao/mingli`

## Summary

Implemented and shipped the freemium growth layer:

- Referral capture via `/?ref=CODE`, `/?invite=CODE`, or `/?r=CODE`.
- Referrer gets `+10 credits` after a referred user completes registration.
- Referrer gets `+20 credits` after the referred user activates a monthly subscription.
- Daily check-in grants `+1 credit` once per Asia/Shanghai calendar day.
- Active monthly subscribers can use AI without consuming credits.
- Header account identity now distinguishes:
  - Free registered user: `问友{用户名}` / English `Friend{name}`
  - Paid subscriber: `尊友{用户名}` / English `Patron{name}`
- Free account subline shows `订阅为尊友`; paid account subline shows subscription expiry.
- Header account hover state has been brightened for stronger discoverability.
- Referral menu button copy changed from `复制推广链接` to `推广得10credit`.

## Key Files

- `src/lib/referrals.ts`
  - Referral code generation.
  - Referral attachment on new user registration.
  - Signup/subscription reward grant logic.
  - Daily check-in status and claim logic.

- `src/lib/payment/credits.ts`
  - Added credit event types:
    - `referral_signup_bonus`
    - `referral_subscription_bonus`
    - `daily_checkin`
  - Added `grantCredits`.
  - `consumeAiCredit` already returns unlimited usage for active subscriptions.

- `src/db/schema.ts`
  - Added `users.referralCode`, `users.referredByUserId`.
  - Added `referrals`.
  - Added `dailyCheckins`.

- `src/db/migrate.ts`
  - Adds new columns/tables.
  - Important: referral indexes are created after `addColumnIfMissing`, so existing production DBs can migrate safely.

- `src/app/api/referral/capture/route.ts`
  - Captures referral code into `mingli_ref` httpOnly cookie for 30 days.

- `src/app/api/user/checkin/route.ts`
  - Authenticated daily check-in endpoint.

- `src/app/api/user/credits/route.ts`
  - Returns credits, subscription state, referral code/url, and daily check-in state.

- `src/lib/auth.ts`
  - Email, Google, WeChat mock, and Apple callback paths accept referral cookie during new-user registration.

- `src/app/api/payment/webhook/route.ts`
  - Grants subscription referral reward when Waffo webhook marks the referred user active.

- `src/components/app-chrome.tsx`
  - Captures `ref`, `invite`, or `r` query params and removes them from URL.

- `src/components/site-header.tsx`
  - Header credit badge.
  - Account dropdown.
  - `问友/尊友` identity display.
  - Daily check-in button.
  - Referral link copy button, now displayed as `推广得10credit`.

## Acceptance Checks Already Run

- `npm run lint` passed.
- `npm run build` passed.
- Local API checks:
  - First daily check-in increments credits by 1.
  - Repeated same-day check-in grants 0.
  - Referred signup grants referrer 10 credits.
  - Referred subscription grants referrer 20 credits once only.
  - Active subscriber AI consumption returns `unlimited: true` and does not decrement credits.
- Production route checks after push:
  - `https://mingli.dev/api/referral/capture` returns 200 for valid POST.
  - `https://mingli.dev/api/user/checkin` returns 401 when not logged in, confirming route is live and protected.

## Follow-up Notes for Hermes

- Verify Waffo production webhook event names still map to `active` in `statusFromEvent`.
- Confirm Turso production DB has run through `ensureSchema` after deploy.
- Consider adding a visible toast after:
  - daily check-in success
  - referral link copied
- Consider adding a referral history page later:
  - referred users count
  - signup reward count
  - subscription reward count
  - total referral credits earned
- If product copy is fully localized later, add dictionary keys for:
  - `推广得10credit`
  - `订阅为尊友`
  - `问友`
  - `尊友`

