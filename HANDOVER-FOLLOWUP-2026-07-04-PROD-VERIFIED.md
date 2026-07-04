# Follow-up Hand-off: e1348bd+ Prod Verified, Login-Fixture Smoke Still Needed

Date: 2026-07-04 16:30 CST
Repo: `/Users/chenchao/mingli`
Author of follow-up: Hermes (auto deploy + smoke)
Previous hand-off: `HANDOVER-CODEX-2026-07-04-BAZI-CREDITS-DEPLOY.md`

## TL;DR for Codex

e1348bd (your batch) is on prod and a GitHub Actions smoke runs on every push to main.
All 21 anonymous assertions pass against https://mingli.dev.

5 acceptance items from your hand-off still require a logged-in fixture:
- Bazi correctness (1979-05-04 pillars).
- Late-Zi day-pivot (2024-01-01 23:00).
- Credit accounting (free -1 / subscriber 0 / exhaustion guard / failure refund).
- AI streaming end-to-end.
- /api/bazi/cast invalid Gregorian date → user-facing 400 (not 500) for logged-in users.

## What is already done

### Commit chain on `main`

- `e1348bd` Harden AI credits and fix first-round bazi baseline (48 files, +1318/-430) — your batch.
- `878f095` ci: anonymous prod smoke after every push to main (2 files, +186) — Hermes.

Both pushed to `origin/main`. Local `main` is 17 commits ahead of `origin`; the
remaining 15 are pre-existing work that was not part of this hand-off.

### Vercel

- Commit `e1348bd` was confirmed deployed by the user via Vercel dashboard.
- Spot checks (anonymous HTTP probes):
  - `GET /`, `/bazi`, `/ziwei`, `/dream`, `/naming`, `/yinyuan`, `/fengshui`,
    `/hexagram`, `/qian`, `/huangli`, `/pricing` → 200.
  - `GET /account/subscription` → 307 (redirect to login).

### GitHub Actions

- Workflow: `.github/workflows/post-deploy-smoke.yml` (triggered on push to `main` and `workflow_dispatch`).
- Script: `scripts/prod-smoke.sh`.
- First run: **Success, 19s, 21 / 21 assertions passed.**

### Anonymous smoke coverage (what we proved automatically)

1. 11 anonymous pages return 200.
2. `/account/subscription` returns 307 redirect for anonymous callers.
3. `Server: Vercel` header present on root.
4. All 15 Codex-touched POST APIs block anonymous callers.
   Acceptance: HTTP 401 (auth gate) **OR** HTTP 400 (input gate hit first).
   Both are 4xx and prevent compute cost — they are functionally equivalent
   against an unauthenticated client. Production currently uses the
   input-first order (see "Open issues" below).
5. `/api/bazi/cast` rejects without ever reaching compute:
   - empty body → 400
   - missing `year` → 400
   - `hour: 24` → 400
   - `month: 13` → 401 (auth gate reached because year=1979 passes input)
   - `year: 1899` → 400
   - invalid JSON → 400
6. `GET /api/auth/me` anonymous returns no user fields.

## What still needs a logged-in fixture

These were the explicit "Post-Deploy Smoke Tests" listed in your
`HANDOVER-CODEX-2026-07-04-BAZI-CREDITS-DEPLOY.md`. They cannot be exercised
without a real `mingli_session` cookie. **Recommend: add a CI-side fixture
path or a scheduled cron with a service-account login before treating these
as fully covered.**

### Bazi

| # | Input | Expected |
|---|---|---|
| 1 | `/bazi` 1979-05-04 06:00 male | pillars 己未 · 戊辰 · 辛未 · 辛卯 |
| 2 | `/bazi` 2024-01-01 23:00 | day pillar 乙丑 (late-Zi uses next day) |
| 3 | `/bazi` 2023-02-29 invalid | user-facing validation error, no 500 |

### Ziwei

| # | Input | Expected |
|---|---|---|
| 4 | `/ziwei` around 23:00 / 00:00 | early-Zi vs late-Zi distinct |
| 5 | `/ziwei-deep` | streams bazi / ziwei / zonghe-long correctly |

### Credits

| # | Scenario | Expected |
|---|---|---|
| 6 | free user, run one AI reading | credits −1 |
| 7 | exhausted credits, next AI reading | redirect / prompt to `/pricing` |
| 8 | active monthly subscriber, run AI reading | credits unchanged |
| 9 | (staging only) force AI failure | credit refund event `reading_refunded` written |

## Open issues / things Codex may want to decide

1. **Auth gate runs AFTER input validation in every protected POST route.**
   Today: empty body to `/api/bazi/cast` returns 400 ("请填写完整出生时间")
   instead of 401 ("请先注册或登录"). Both block unauthenticated callers, but
   the priority is a design call. If you want stricter 401-first behavior,
   move `requireApiUser()` to the top of every handler (matches the
   `isGuestApiAllowed` contract).

2. **`actions/checkout@v4` warning.** GHA annotates that Node 20 is
   deprecated; runner auto-upgraded to Node 24 for the first run. Bumping to
   `actions/checkout@v5` will silence the warning.

3. **Late-Zi test (`/bazi` 2024-01-01 23:00) was not exercised in smoke.**
   Your verify:bazi script proved the bazi lib computes it correctly, but the
   user-facing page rendering still needs manual confirmation.

4. **No online monitoring for `reading_refunded` events.** Listed in your
   hand-off under "Known Follow-Ups"; still unresolved.

5. **The deprecated Next `middleware` convention.** Still shows in build
   output (`'middleware' file convention is deprecated. Please use 'proxy' instead`).
   Listed in your hand-off; still unresolved.

## Files added in this batch

```
.github/workflows/post-deploy-smoke.yml   (new, 30 lines)
scripts/prod-smoke.sh                    (new, 153 lines, executable)
```

No source files in `src/` were changed by this batch.

## Repro commands

```bash
# Run smoke locally
SMOKE_BASE_URL=https://mingli.dev bash scripts/prod-smoke.sh

# Trigger GHA re-run
gh workflow run post-deploy-smoke.yml

# View runs
open https://github.com/jmueth59/mingli/actions
```

## Suggested next hand-off scope for Codex

If you want full post-deploy coverage you need one of:

1. A `SMOKE_TEST_USER` secret + a small Playwright/curl fixture script that
   logs in once and reuses the session cookie — adds login-fixture smoke to
   the existing workflow. Estimated: ~150 lines, 1 day.

2. A separate `post-deploy-smoke-authenticated.yml` workflow gated on the
   presence of `SMOKE_SESSION_COOKIE` secret — same coverage, but opt-in for
   repos that don't want prod credentials in CI. Estimated: ~50 lines.

Both are non-invasive; current anonymous smoke remains your baseline guard.
