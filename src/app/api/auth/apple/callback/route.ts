import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { REFERRAL_COOKIE } from '@/lib/referrals';

import {
  appleClientId,
  createAppleClientSecret,
  hasAppleOAuthConfig,
  isAppleEmailVerified,
  verifyAppleIdToken,
} from '@/lib/server/apple-oauth';

const TOKEN_URL = 'https://appleid.apple.com/auth/token';
const STATE_COOKIE = 'mingli_apple_oauth_state';
const NONCE_COOKIE = 'mingli_apple_oauth_nonce';

interface AppleTokenResponse {
  access_token?: string;
  expires_in?: number;
  id_token?: string;
  refresh_token?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

interface AppleUserPayload {
  name?: {
    firstName?: string;
    lastName?: string;
  };
  email?: string;
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev').replace(/\/+$/, '');
}

function redirectWithError(code: string): NextResponse {
  return NextResponse.redirect(`${siteUrl()}/?auth_error=${encodeURIComponent(code)}`);
}

function displayName(user: AppleUserPayload | null, email: string | null): string | null {
  const name = [user?.name?.firstName, user?.name?.lastName].filter(Boolean).join(' ').trim();
  if (name) return name;
  if (email) return email.split('@')[0];
  return null;
}

function parseAppleUser(raw: FormDataEntryValue | null): AppleUserPayload | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    return JSON.parse(raw) as AppleUserPayload;
  } catch {
    return null;
  }
}

async function handleCallback(params: URLSearchParams, user: AppleUserPayload | null): Promise<NextResponse> {
  if (!hasAppleOAuthConfig()) return redirectWithError('apple_not_configured');

  const error = params.get('error');
  if (error) return redirectWithError(`apple_${error}`);

  const code = params.get('code');
  const state = params.get('state');
  const idTokenFromCallback = params.get('id_token');
  if (!code || !state) return redirectWithError('apple_missing_code');

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(STATE_COOKIE)?.value;
  const expectedNonce = cookieStore.get(NONCE_COOKIE)?.value;
  const referralCode = cookieStore.get(REFERRAL_COOKIE)?.value || null;
  cookieStore.delete(STATE_COOKIE);
  cookieStore.delete(NONCE_COOKIE);

  if (!expectedState || expectedState !== state) return redirectWithError('apple_state_mismatch');
  if (!expectedNonce) return redirectWithError('apple_nonce_missing');

  let token: AppleTokenResponse;
  try {
    const tokenRes = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: appleClientId(),
        client_secret: createAppleClientSecret(),
        code,
        grant_type: 'authorization_code',
        redirect_uri: `${siteUrl()}/api/auth/apple/callback`,
      }),
    });
    token = await tokenRes.json();
    if (!tokenRes.ok || !token.id_token) {
      console.error('[apple/callback] token exchange failed:', token);
      return redirectWithError('apple_token_failed');
    }
  } catch (e) {
    console.error('[apple/callback] token request failed:', e);
    return redirectWithError('apple_token_failed');
  }

  try {
    const claims = await verifyAppleIdToken(token.id_token || idTokenFromCallback || '', expectedNonce);
    const email = claims.email || user?.email || null;
    const { loginWithSocialProfile } = await import('@/lib/auth');
    const result = await loginWithSocialProfile(
      {
        provider: 'apple',
        providerUserId: claims.sub || '',
        email,
        emailVerified: isAppleEmailVerified(claims.email_verified),
        nickname: displayName(user, email),
        avatarUrl: null,
      },
      referralCode,
    );

    if (!result.ok || !result.sessionId) {
      console.error('[apple/callback] session failed:', result.error);
      return redirectWithError('apple_session_failed');
    }

    cookieStore.set('mingli_session', result.sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });
    cookieStore.delete(REFERRAL_COOKIE);
  } catch (e) {
    console.error('[apple/callback] login failed:', e);
    return redirectWithError('apple_session_failed');
  }

  return NextResponse.redirect(`${siteUrl()}/home`);
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const params = new URLSearchParams();
  for (const key of ['code', 'state', 'id_token', 'error']) {
    const value = form.get(key);
    if (typeof value === 'string') params.set(key, value);
  }
  return handleCallback(params, parseAppleUser(form.get('user')));
}

export async function GET(req: NextRequest) {
  return handleCallback(new URL(req.url).searchParams, null);
}
