# HANDOVER - Auth / OAuth / Production Readiness

Date: 2026-07-01
Project: `/Users/chenchao/mingli`
Production domain: `https://mingli.dev`
Vercel project: `svenshop/mingli`

## Current production status

The site is deployed on Vercel production and aliased to:

- `https://mingli.dev`
- `https://www.mingli.dev`

Email OTP and Google login are the only visible registered-user login methods.
Apple and WeChat login should stay hidden for now.

## Completed today

### 1. Production auth/security hardening

Commit: `503c7ea fix(security): disable production mocks and require auth for tools`

Done:

- Disabled production mock social login unless `AUTH_MOCK_ENABLED=1`.
- Disabled local mock payment routes unless `PAYMENT_MOCK_ENABLED=1`.
- Removed production `devCode` leakage from email OTP.
- Required real sessions for core feature APIs in production.
- Verified anonymous feature APIs return `401`.
- Verified mock social/payment endpoints do not work in production.

Important files:

- `src/lib/server/security.ts`
- `src/app/api/auth/wechat/mock/route.ts`
- `src/app/api/payment/local-checkout/route.ts`
- `src/app/api/payment/local-verify/[orderId]/route.ts`
- Feature API routes using `requireApiSession()`

### 2. Resend email OTP is live

Commit: `bae83cb fix(auth): use configured email sender`

Done:

- Configured Resend DNS for `mail.mingli.dev`.
- User confirmed Resend domain is verified.
- Added Vercel production env vars:
  - `RESEND_API_KEY`
  - `EMAIL_FROM`
- Updated email sender to use `process.env.EMAIL_FROM`.
- Verified production email endpoint returns `ok: true` without `devCode`.
- User confirmed verification emails can be received.

Important file:

- `src/lib/auth.ts`

### 3. Google OAuth is live

Commit: `fdbb5cb feat(auth): add google oauth flow`

Done:

- Added Google OAuth start route:
  - `src/app/api/auth/google/start/route.ts`
- Added Google OAuth callback route:
  - `src/app/api/auth/google/callback/route.ts`
- Login drawer Google button now redirects to `/api/auth/google/start`.
- Added Vercel production env vars:
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
- Redeployed production after env vars were added.
- Verified `/api/auth/google/start` redirects to Google authorization URL.
- User confirmed Google login test passed.

Google Cloud settings used:

- Authorized JavaScript origins:
  - `https://mingli.dev`
  - `https://www.mingli.dev`
- Authorized redirect URI:
  - `https://mingli.dev/api/auth/google/callback`

Security note:

- The Google client secret was pasted into chat during setup. Before serious public launch, rotate the Google OAuth Client Secret in Google Cloud, update Vercel, redeploy, and test login again.

### 4. Apple OAuth backend was implemented but is not usable now

Commits:

- `0a47c83 feat(auth): add apple oauth flow`
- `8a2e79e fix(auth): allow apple form post oauth cookies`

Done:

- Added Apple start route:
  - `src/app/api/auth/apple/start/route.ts`
- Added Apple callback route:
  - `src/app/api/auth/apple/callback/route.ts`
- Added Apple OAuth helper:
  - `src/lib/server/apple-oauth.ts`
- Server generates Apple `client_secret` JWT.
- Server verifies Apple `id_token` signature, issuer, audience, expiry, and nonce.
- Adjusted Apple OAuth temporary cookies for `form_post` callback.

Current decision:

- Apple login requires an Apple Developer account and paid setup.
- UI entry has been hidden.
- No Apple env vars are configured in Vercel.
- Backend route currently redirects to `?auth_error=apple_not_configured` if accessed directly.

Required env vars if Apple is resumed later:

- `APPLE_CLIENT_ID`
- `APPLE_TEAM_ID`
- `APPLE_KEY_ID`
- `APPLE_PRIVATE_KEY` or `APPLE_PRIVATE_KEY_BASE64`

### 5. WeChat login was evaluated and hidden

Current decision:

- WeChat website login is temporarily not feasible without the required WeChat Open Platform website application credentials and approval.
- UI entry has been hidden.
- The uncommitted WeChat OAuth route skeleton was removed.
- Existing mock route remains in the repo but is disabled in production unless explicitly enabled:
  - `src/app/api/auth/wechat/mock/route.ts`

If WeChat is resumed later, likely required production env vars:

- `WECHAT_APP_ID`
- `WECHAT_APP_SECRET`

Expected official website-login callback:

- `https://mingli.dev/api/auth/wechat/callback`

## Current visible login methods

Visible in the login drawer:

- Google login
- Email verification-code login
- Guest mode

Hidden:

- Apple login
- WeChat login

Modified file for hiding Apple/WeChat:

- `src/components/login-dialog.tsx`

## Current Vercel production env vars

Confirmed via `vercel env ls --scope svenshop`:

- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_CLIENT_ID`
- `EMAIL_FROM`
- `RESEND_API_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `MINIMAX_BASE_URL`
- `MINIMAX_API_KEY`
- `TURSO_AUTH_TOKEN`
- `TURSO_DATABASE_URL`

Do not put secret values in markdown or git.

## Verification commands

Local:

```bash
npm run lint
npm run build
```

Production smoke checks:

```bash
curl -sS -D - -o /tmp/google-start.html https://mingli.dev/api/auth/google/start | sed -n '1,24p'
curl -sS -D - -o /tmp/apple-start.html https://mingli.dev/api/auth/apple/start | sed -n '1,24p'
curl -sS -D - -o /tmp/wechat-mock.html https://mingli.dev/api/auth/wechat/mock | sed -n '1,24p'
```

Expected:

- Google start returns `307` to `https://accounts.google.com/...`.
- Apple start returns `307` to `https://mingli.dev/?auth_error=apple_not_configured` unless Apple env vars are added.
- WeChat mock should remain unavailable in production unless explicitly enabled.

## Remaining work

Priority order:

1. Keep only Google/email/guest visible until Apple/WeChat credentials exist.
2. Rotate Google OAuth Client Secret before heavier public traffic because it was pasted into chat.
3. Add user-facing error handling for `auth_error` query params on the landing/login page.
4. Add rate limiting to email OTP request and login endpoints.
5. Add audit/logging around auth failures without logging secrets or tokens.
6. Decide whether Apple backend code should stay dormant or be removed until a paid Apple Developer account exists.
7. Decide whether WeChat Open Platform setup is worth pursuing for `mingli.dev`.

## Do not change without explicit decision

- Do not re-enable production mock login.
- Do not re-enable local mock payment routes.
- Do not show Apple login until Apple Developer setup is complete.
- Do not show WeChat login until WeChat Open Platform website login is approved and configured.
- Do not commit `.env.local` or any secret values.
