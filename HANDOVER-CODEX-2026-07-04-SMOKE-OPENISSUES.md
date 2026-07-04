# Codex Handoff: Post-Deploy Smoke + Open Issues From e1348bd Batch

Date: 2026-07-04 16:50 CST
Repo: `/Users/chenchao/mingli`
Previous hand-off: `HANDOVER-CODEX-2026-07-04-BAZI-CREDITS-DEPLOY.md` (your e1348bd batch)

## Summary

The `e1348bd` batch (AI credits, Bazi first-round, Ziwei baseline) is **live on
prod** and accepted. Two follow-up commits were added on top of it:

- `878f095` Hermes — anonymous prod smoke + GitHub Actions workflow.
- `13059a9` Hermes — this hand-off doc.

Both pushed to `origin/main`. Vercel rebuilt; current deployment matches
`13059a9`.

This hand-off does NOT request a deploy. The current working tree is
committed and pushed. The scope below is **roadmap work** for the next
round, ordered by value.

## Codex Follow-Up Status

Codex has implemented the highest-value next step from this document:
authenticated production smoke coverage using a service-account session cookie.

New/changed files:

```text
.github/workflows/post-deploy-smoke.yml                 # checkout bumped v4 -> v5
.github/workflows/post-deploy-smoke-authenticated.yml   # new auth smoke workflow
scripts/prod-smoke-authenticated.sh                     # new auth smoke script
```

Current behavior:

- Anonymous smoke still runs on every push to `main`.
- Authenticated smoke also runs on every push to `main`, but skips safely if
  `SMOKE_SESSION_COOKIE` is not configured in GitHub repository secrets.
- Once `SMOKE_SESSION_COOKIE` is configured, the auth smoke covers logged-in
  session validity, credits endpoint, bazi baseline pillars, late-Zi bazi,
  invalid-date rejection, and ziwei early/late-Zi divergence.
- Real AI streaming is intentionally optional via `RUN_AI_SMOKE=1`; it is not
  enabled on every push to avoid provider latency, quota, and credit noise.

Verification already run by Codex:

```bash
bash -n scripts/prod-smoke-authenticated.sh
bash -n scripts/prod-smoke.sh
SMOKE_BASE_URL=https://mingli.dev bash scripts/prod-smoke.sh
```

Anonymous prod smoke result: `21 passed, 0 failed`.

Remaining operator step:

1. Create or choose a production smoke test account.
2. Copy its `mingli_session` cookie value.
3. Add it as GitHub repository secret `SMOKE_SESSION_COOKIE`.
4. Manually run `post-deploy-smoke-authenticated` once from GitHub Actions.

## Current State on `main`

```bash
git log --oneline -5
# 13059a9 docs: followup hand-off for next Codex round
# 878f095 ci: anonymous prod smoke after every push to main
# e1348bd Harden AI credits and fix first-round bazi baseline   <-- your batch
# 1e057d9 docs(handover): daily handoff to Codex covering 6 major workstreams
# ad2d156 fix(naming): restore dayMaster/useGod on returned candidates
```

Local `main` is 17 commits ahead of `origin`. The other 14 are pre-existing
and unrelated to this hand-off.

## What is already verified (do not redo)

### Anonymous prod smoke — runs on every push to `main`

- Workflow: `.github/workflows/post-deploy-smoke.yml`
- Script: `scripts/prod-smoke.sh`
- First run after `878f095` push: **Success, 19s, 21 / 21 assertions passed**.

What it covers:

| Area | Check | Result |
|---|---|---|
| Anonymous GET | 11 marketing/info pages return 200 | ✓ |
| Auth-required GET | `/account/subscription` returns 307 redirect for anon | ✓ |
| Origin | `Server: Vercel` header present | ✓ |
| Auth gate | 15 Codex-touched POST APIs block anonymous callers (401 OR 400) | ✓ |
| Bazi input validation | `{}`, missing `year`, `hour=24`, `month=13`, `year=1899`, invalid JSON all 4xx, never 500 | ✓ |
| Information leakage | `GET /api/auth/me` anonymous returns no user fields | ✓ |

### Do not change these without coordinating

- The `401 OR 400` acceptance on protected POST routes. Today production
  hits input validation first, so anonymous calls to invalid bodies see
  400, not 401. Both block unauthenticated callers from reaching compute
  (see "Open issue 1" below). If you tighten this to 401-first, re-run
  the smoke and update its `pass_blocked()` set.

## Recommended next-round scope

The acceptance items from the previous hand-off that **still require
login** cannot be exercised without a real `mingli_session` cookie. Pick
ONE of these for the next batch.

### Option A: Authenticated prod smoke (highest value)

Add a single smoke job that uses a service-account session cookie to
exercise the items below. Two implementation paths:

#### A1. `SMOKE_SESSION_COOKIE` as a repo secret

```yaml
# .github/workflows/post-deploy-smoke-authenticated.yml
name: post-deploy-smoke (auth)
on:
  workflow_dispatch:
  push:
    branches: [main]
concurrency:
  group: prod-smoke-auth
  cancel-in-progress: false
jobs:
  smoke:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - env:
          SMOKE_BASE_URL: https://mingli.dev
          SMOKE_SESSION_COOKIE: ${{ secrets.SMOKE_SESSION_COOKIE }}
        run: bash scripts/prod-smoke-authenticated.sh
```

- Cost: ~50 lines.
- Operations: provision a test account on prod, copy the
  `mingli_session` cookie value into repo → Settings → Secrets.
- Caveat: a single long-lived cookie. If session TTL rotates, CI must
  manually rotate the secret too.

#### A2. Service-account email magic-link login

- A `smoke@mingli.dev` account receives a magic-link email in CI; the
  flow logs in, captures the cookie, runs assertions, destroys the
  session.
- Cost: ~150 lines + Resend or equivalent for inbound email in CI.
- Caveat: requires `RESEND_API_KEY` rotated/managed.

Either way, the script should mirror `prod-smoke.sh` and append these
assertions:

### Items not yet covered by any automated smoke

| # | Surface | Input | Expected |
|---|---|---|---|
| 1 | POST `/api/bazi/cast` (logged in) | `year=1979 month=5 day=4 hour=6 minute=0 gender=male` | yearPillar=己未, monthPillar=戊辰, dayPillar=辛未, hourPillar=辛卯 |
| 2 | POST `/api/bazi/cast` (logged in) | `year=2024 month=1 day=1 hour=23 minute=0 gender=male` | dayPillar=乙丑 (late-Zi uses next day) |
| 3 | POST `/api/bazi/cast` (logged in) | `year=2023 month=2 day=29 hour=12 minute=0 gender=male` | HTTP 400, body `{error:"..."}` user-facing, NOT HTTP 500 |
| 4 | POST `/api/ziwei/cast` (logged in) | `0:00` and `23:00` for one date | early-Zi branch differs from late-Zi branch |
| 5 | POST `/api/user/credits` (free user) | one AI reading then GET balance | balance decreased by exactly 1 after first call |
| 6 | POST `/api/interpret` (free user) | second call after #5 | either 4xx "no credits" + redirect to /pricing hint, OR a `reading_refunded` event is emitted on failure |
| 7 | POST `/api/interpret` (subscriber) | any call | balance unchanged, no decrement event |
| 8 | POST `/api/ziwei-skill/analyze` | valid input | first SSE chunk arrives within 10s, no error event before tokens |

Acceptance for the auth smoke:

```bash
SMOKE_BASE_URL=https://mingli.dev SMOKE_SESSION_COOKIE=<value> bash scripts/prod-smoke-authenticated.sh
```

Expected: 8 additional passed checks, no failures, exit 0.

### Option B: Resolve the 5 Open issues (lower value, separates cleanup)

See next section. Pick whichever is the user's current priority.

## Open issues

These were already known from the previous hand-off plus two new items
flagged during smoke integration. **Do not address without confirming with
the user which is highest priority** — they may want to batch a subset.

### 1. Auth gate runs after input validation in protected POST routes

**Where**: every `src/app/api/*/route.ts` that calls `requireApiUser()`.

**Today**: empty body to `/api/bazi/cast` returns
`HTTP 400 {error:"请填写完整出生时间"}` instead of
`HTTP 401 {error:"请先注册或登录"}`. Both block anonymous callers.

**Why it matters**: 400 is a contract signal to legitimate API clients that
the body is malformed. For an unauthenticated caller the canonical response
is 401. Mixed behavior makes client-side retry logic more brittle.

**Fix shape**: in each handler, move `await requireApiUser()` above the
input validation block. Update `scripts/prod-smoke.sh`'s `pass_blocked()`
expectations if you want to assert 401 specifically rather than
"401 OR 400".

**Cost**: ~16 routes × ~5 lines each = trivial.

### 2. `actions/checkout@v4` triggers a Node 20 deprecation warning

**Where**: `.github/workflows/post-deploy-smoke.yml`.

**Today**: GHA annotates `Node.js 20 is deprecated. The following actions
target Node.js 20 but are being forced to run on Node.js 24:
actions/checkout@v4`. Doesn't break the run, just noisy.

**Fix**: bump to `actions/checkout@v5`.

**Cost**: 1 line.

### 3. No online monitoring for `reading_refunded` events

**Where**: src/lib/payment/credits.ts emits the event; no dashboard,
alert, or scheduled query watches for spikes.

**Acceptance**: surface (a) Grafana / Vercel log query that returns
`event_type=reading_refunded` last 24h, OR (b) Slack-style alert when the
rate exceeds 1% of paid AI calls.

**Cost**: depends on existing infra — could be 1 line (log query) or
a half day (alerting pipeline).

### 4. Deprecated Next `middleware` file convention

**Where**: `src/middleware.ts`.

**Today**: build emits:
`The "middleware" file convention is deprecated. Please use "proxy" instead.`

**Fix**: rename to `src/proxy.ts` (and update the Next.js config import
path if any).

**Cost**: 1 file move + 1 import update, but verify middleware still
fires for /account/subscription and the saved-reading pages.

### 5. New: `/bazi` page does not expose minute / longitude in inputs

**Discovered while writing smoke**: today `/bazi` only takes hour, but
`calcBazi(..., minute, ...)` accepts a minute argument. Real users who
arrive near an hour boundary will read "wrong" results silently. Lat/long
matter for true solar time. This is a UX gap, not a bug.

**Fix**: add minute + a "true solar time" toggle + lat/long inputs.

**Cost**: ~80 lines of UI + a small solar-time library. Probably worth its
own round, not bundled with the smoke work.

## Files added by Hermes on this round

```
.github/workflows/post-deploy-smoke.yml   (new, 30 lines)
scripts/prod-smoke.sh                    (new, 153 lines, executable)
HANDOVER-CODEX-2026-07-04-SMOKE-OPENISSUES.md   (this doc)
```

No source files under `src/` were changed by this round.

## Pre-deploy checklist (none needed for this batch)

There is nothing to deploy this round. If you choose Option A and commit a
new smoke job, run the same checklist as previous hand-off:

```bash
npx tsc --noEmit
npm run lint
npm run verify:credits
npm run verify:bazi
npm run verify:ziwei
SMOKE_BASE_URL=https://mingli.dev bash scripts/prod-smoke.sh
```

## Boundaries (do not change without user sign-off)

- **Do not** change `pass_blocked()` to require strict 401 without
  addressing Open issue 1 in the same batch. Today production hits input
  validation first, so anonymous POST with a malformed body returns 400;
  tightening the smoke without fixing the routes will fail the build.
- **Do not** introduce automatic real-AI-failure fallback to mock in any
  new code path. The previous batch removed that behavior and the
  invariant must hold.
- **Do not** collapse `clock` and `branchIndex` hour handling in
  `calcBazi()`. Different modules still pass different input semantics.
- **Do not** add CI smoke coverage for real AI streaming against prod on a
  PR build. Provider rate limits and latency are not stable enough to make
  it a gate. If you want streaming coverage, do it scheduled (nightly) or
  on `workflow_dispatch`, not on every push.

## Repro / verification commands

```bash
# Anonymous smoke locally
SMOKE_BASE_URL=https://mingli.dev bash scripts/prod-smoke.sh

# Re-run GHA anonymously
gh workflow run post-deploy-smoke.yml

# View runs
open https://github.com/jmueth59/mingli/actions
```

## Suggested hand-off reply

When you pick a track, post back one of:

- "I'll do Option A1, secret name `SMOKE_SESSION_COOKIE`." → I can rotate
  the prod test cookie and post the value.
- "I'll do Open issues 2 and 4 first (low risk, fast). Issues 1, 3, 5 in
  the round after." → no further input needed.
- "Different priority, here's what I want next: ..." → over to the user.
