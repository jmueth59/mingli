# Codex Handoff: Bazi Review, AI Credits, Ziwei Baseline

Date: 2026-07-04 04:17 CST
Repo: `/Users/chenchao/mingli`
Target: prepare deploy for current working tree changes.

## Summary

This handoff covers three connected batches that should be deployed together:

1. AI credit accounting hardening.
2. Bazi module first-round correctness fixes.
3. Ziwei / ziwei-skill baseline fixes and regression script from the previous review round.

The local checks have passed:

```bash
npx tsc --noEmit
npm run lint
npm run verify:bazi
npm run verify:ziwei
npm run verify:credits
npm run build
```

Build still shows the existing Next warning:

```text
The "middleware" file convention is deprecated. Please use "proxy" instead.
```

This is not caused by this batch and does not block deploy.

## Deploy Scope

Deploy the full current working tree. Do not cherry-pick only one file group, because the API routes, shared libraries, and regression scripts were changed together.

Important modified/new files:

### Package Scripts

- `package.json`
  - Adds:
    - `verify:credits`
    - `verify:bazi`
    - existing `verify:ziwei` should also remain.

### AI Credit / Freemium

- `src/lib/payment/credits.ts`
- `src/lib/payment/entitlements.ts`
- `src/lib/interpret/client.ts`
- AI route integrations:
  - `src/app/api/interpret/route.ts`
  - `src/app/api/bazi/interpret/route.ts`
  - `src/app/api/dream/interpret/route.ts`
  - `src/app/api/naming/interpret/route.ts`
  - `src/app/api/qian/interpret/route.ts`
  - `src/app/api/yinyuan/red/route.ts`
  - `src/app/api/fengshui/sha/route.ts`
  - `src/app/api/fengshui/bazi/route.ts`
  - `src/app/api/fengshui/bazhai/route.ts`
  - `src/app/api/fengshui/date/route.ts`
  - `src/app/api/fengshui/house/route.ts`
  - `src/app/api/ziwei-skill/analyze/route.ts`

### Bazi First-Round Review

- `src/lib/bazi/bazi.ts`
- `src/app/api/bazi/cast/route.ts`
- `src/lib/interpret/prompts.ts`
- `src/lib/naming/suggest.ts`
- `src/app/api/naming/suggest/route.ts`
- `src/lib/yinyuan/red.ts`
- `src/app/api/yinyuan/red/route.ts`
- `src/lib/fengshui/bazi.ts`
- `src/app/api/fengshui/bazi/route.ts`
- `scripts/verify-bazi-baseline.ts`

### Ziwei / Ziwei-Skill Baseline

- `src/app/api/ziwei/cast/route.ts`
- `src/app/api/ziwei-skill/analyze/route.ts`
- `src/app/ziwei/ziwei-client.tsx`
- `src/app/ziwei-deep/page.tsx`
- `src/app/ziwei-deep/ziwei-deep-client.tsx`
- `src/lib/ziwei/algorithm.ts`
- `src/lib/ziwei/constants.ts`
- `src/lib/ziwei/types.ts`
- `src/lib/ziwei-skill/index.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/time.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/daxian.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/index.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/jieqi.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/types.ts`
- `src/lib/ziwei-skill/calculator/yiqi-core/ziwei-standard.ts`
- `src/lib/ziwei-skill/calculator/bazi-enrich/wang-shuai.ts`
- `src/lib/ziwei-skill/calculator/bazi-enrich/wu-xing.ts`
- `src/lib/ziwei-skill/calculator/bazi-enrich/zhi-relations.ts`
- `src/lib/ziwei-skill/prompts/bazi-prompt.md`
- `src/lib/ziwei-skill/prompts/ziwei-prompt.md`
- `src/lib/ziwei-skill/prompts/zonghe-yinzheng-prompt.md`
- `scripts/verify-ziwei-baseline.ts`

### Regression Scripts

- `scripts/verify-ai-credits.ts`
- `scripts/verify-bazi-baseline.ts`
- `scripts/verify-ziwei-baseline.ts`

## What Changed

### 1. AI Credit Accounting

Problem:

- A user could be charged a credit even when real AI generation failed.
- MiniMax failures silently fell back to mock output, so a paid/credit AI request could appear successful without a real AI result.
- Concurrent requests could race on the last credit.
- Active subscriptions were not checking `current_period_end`.

Fix:

- Added a reservable entitlement flow via `reserveAiEntitlement()`.
- Free users are pre-charged only when real AI is enabled.
- On AI stream error/exception, credit is refunded and a `reading_refunded` event is written.
- Refund is guarded so duplicate error paths cannot refund twice.
- MiniMax real failures now surface as errors; only explicit `MINIMAX_API_KEY=mock` uses mock mode.
- Credit decrement is now database-confirmed with `.returning(...)`.
- `active` subscription must be unexpired, unless `current_period_end` is null.

Acceptance:

```bash
npm run verify:credits
```

Expected:

- reserve consumes one credit
- refund restores only once
- concurrent last-credit requests only allow one success
- active unexpired subscription is unlimited
- expired active subscription row is blocked

### 2. Bazi First-Round Correctness

Problems found:

- `/bazi` page passed real clock hours such as `23`, `13`, `15`, but `/api/bazi/cast` only allowed `0-11`.
- Some modules passed hour as branch index `0-11`; others passed real clock hour. `calcBazi()` treated both as clock hour, creating wrong charts in yinyuan/fengshui paths.
- Late Zi hour `23:00-24:00` did not use the next day pillar.
- Dayun was simplified to a hardcoded 3-year start and effectively male-only direction.
- Invalid Gregorian dates such as `2023-02-29` were accepted by the lunar library.
- Bazi AI prompt serialized pillars as `[object Object]`.

Fix:

- `calcBazi()` now supports explicit hour modes:
  - `clock`: real hour `0-23`.
  - `branchIndex`: branch index `0-11`.
- `/bazi` and naming use `clock`.
- yinyuan and fengshui bazi use `branchIndex`.
- Late Zi hour uses next day pillar.
- Dayun uses `lunar-javascript` `getYun()` by gender.
- Invalid dates are rejected before chart calculation.
- API input errors return 400 instead of generic 500.
- Bazi prompt now prints readable pillars, for example `年柱: 己未`.

Acceptance:

```bash
npm run verify:bazi
```

Expected:

- 1979-05-04 06:00 male: `己未 戊辰 辛未 辛卯`
- 2024-02-04 15:00 before Lichun: `癸卯 乙丑`
- 2024-02-04 17:00 after Lichun: `甲辰 丙寅`
- 2024-01-01 23:00 late Zi uses day pillar `乙丑`
- invalid date rejected
- Bazi prompt does not contain `[object Object]`

### 3. Ziwei / Ziwei-Skill Baseline

Problems addressed in previous review round:

- Early Zi and late Zi handling needed to stay distinct.
- Lunar input and leap month conversion needed a stable shared helper.
- Ziwei-skill yin/yang direction should use lunar year stem.
- `/ziwei-deep` had nonfunctional poster affordance and fragile SSE buffering.
- Production no-key behavior needed to avoid pretending AI was available.
- Prompt safety wording was tightened.

Acceptance:

```bash
npm run verify:ziwei
```

Expected:

- Early Zi / late Zi cases remain distinct.
- Leap month lunar input matches solar equivalent.
- Lunar cross-year input matches solar equivalent.
- Before-CNY lunar year stem is used for yin/yang.

## Pre-Deploy Checklist

Run these locally before push:

```bash
npx tsc --noEmit
npm run lint
npm run verify:credits
npm run verify:bazi
npm run verify:ziwei
npm run build
```

Then commit and push the full working tree.

Suggested commit message:

```text
Harden AI credits and fix first-round bazi baseline
```

## Vercel / Production Deploy Notes

Deploy these changes to the production Vercel project for `mingli.dev`.

No new environment variables are required for this batch.

Existing production env still matters:

- `MINIMAX_API_KEY`
  - Real key: real AI enabled and credits/subscription are charged.
  - `mock`: explicit free mock/dev mode.
  - missing: AI routes should return service unavailable / SSE error and should not consume credit.
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- Auth/payment envs already configured from prior rounds.

Database migration:

- No manual SQL migration required.
- Existing `ensureSchema()` already creates the relevant tables.
- The new `reading_refunded` event type is stored as text in `ai_credit_events.event_type`; no schema change needed.

## Post-Deploy Smoke Tests

Run on `https://mingli.dev` after deploy:

### Credits

1. Login as a free user with credits.
2. Run one AI reading, confirm credits decrement by 1.
3. Exhaust credits, confirm the next AI reading redirects/prompts to `/pricing`.
4. Login as active monthly subscriber, run AI reading, confirm credits do not decrement.
5. If possible, temporarily force AI failure in a non-prod branch/staging and confirm credit is refunded.

### Bazi

1. `/bazi`
   - Input: `1979-05-04`, `06:00`, male.
   - Expected pillars: `己未 · 戊辰 · 辛未 · 辛卯`.
2. `/bazi`
   - Input: `2024-01-01`, `23:00`.
   - Expected day pillar: `乙丑`.
3. `/bazi`
   - Input invalid date `2023-02-29`.
   - Expected user-facing validation error, not server crash.
4. `/naming`, `/yinyuan`, `/fengshui` bazi-related flows:
   - Confirm hour dropdown still works.
   - Confirm no regression from branch-index hour conversion.

### Ziwei

1. `/ziwei`
   - Test early Zi and late Zi around 23:00/00:00.
2. `/ziwei-deep`
   - Confirm bazi/ziwei/zonghe-long still stream correctly.
   - Confirm poster mode behavior remains intentionally simplified/no broken poster option.

## Known Follow-Ups

Do not block this deploy on these, but they should be scheduled:

1. Replace deprecated Next `middleware` convention with `proxy`.
2. Decide whether Bazi main page should expose minute and true solar time / longitude.
3. Continue Bazi second-round review:
   - 旺衰算法 is still simplified in `src/lib/bazi/bazi.ts`.
   - 用神/喜神/忌神 should be reviewed against `ziwei-skill` enrichment logic.
   - Cross-check naming and fengshui recommendations after improved 用神 logic.
4. Add online smoke monitoring for credit refund events.

## Do Not Change Boundaries

- Do not remove the explicit `MINIMAX_API_KEY=mock` behavior; it is the safe dev/mock switch.
- Do not reintroduce automatic real-AI failure fallback to mock, or users may be charged for non-real AI output.
- Do not collapse `clock` and `branchIndex` hour handling in `calcBazi()`; different modules use different input semantics.
- Do not deploy only Bazi files without the AI credit files if the current working tree is the source of deploy.
