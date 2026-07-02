import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { REFERRAL_COOKIE } from '@/lib/referrals';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const STATE_COOKIE = 'mingli_google_oauth_state';

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  token_type?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev').replace(/\/+$/, '');
}

function redirectWithError(code: string): NextResponse {
  return NextResponse.redirect(`${siteUrl()}/?auth_error=${encodeURIComponent(code)}`);
}

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return redirectWithError('google_not_configured');

  const url = new URL(req.url);
  const error = url.searchParams.get('error');
  if (error) return redirectWithError(`google_${error}`);

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) return redirectWithError('google_missing_code');

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(STATE_COOKIE)?.value;
  const referralCode = cookieStore.get(REFERRAL_COOKIE)?.value || null;
  cookieStore.delete(STATE_COOKIE);
  if (!expectedState || expectedState !== state) return redirectWithError('google_state_mismatch');

  const redirectUri = `${siteUrl()}/api/auth/google/callback`;

  let token: GoogleTokenResponse;
  try {
    const tokenRes = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    token = await tokenRes.json();
    if (!tokenRes.ok || !token.access_token) {
      console.error('[google/callback] token exchange failed:', token);
      return redirectWithError('google_token_failed');
    }
  } catch (e) {
    console.error('[google/callback] token request failed:', e);
    return redirectWithError('google_token_failed');
  }

  let profile: GoogleUserInfo;
  try {
    const userRes = await fetch(USERINFO_URL, {
      headers: { authorization: `Bearer ${token.access_token}` },
    });
    profile = await userRes.json();
    if (!userRes.ok || !profile.sub) {
      console.error('[google/callback] userinfo failed:', profile);
      return redirectWithError('google_userinfo_failed');
    }
  } catch (e) {
    console.error('[google/callback] userinfo request failed:', e);
    return redirectWithError('google_userinfo_failed');
  }

  try {
    const { loginWithSocialProfile } = await import('@/lib/auth');
    const result = await loginWithSocialProfile(
      {
        provider: 'google',
        providerUserId: profile.sub,
        email: profile.email || null,
        emailVerified: profile.email_verified === true,
        nickname: profile.name || null,
        avatarUrl: profile.picture || null,
      },
      referralCode,
    );
    if (!result.ok || !result.sessionId) {
      console.error('[google/callback] session failed:', result.error);
      return redirectWithError('google_session_failed');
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
    console.error('[google/callback] login failed:', e);
    return redirectWithError('google_session_failed');
  }

  return NextResponse.redirect(`${siteUrl()}/home`);
}
