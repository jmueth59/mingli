import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { appleClientId, hasAppleOAuthConfig } from '@/lib/server/apple-oauth';

const APPLE_AUTH_URL = 'https://appleid.apple.com/auth/authorize';
const STATE_COOKIE = 'mingli_apple_oauth_state';
const NONCE_COOKIE = 'mingli_apple_oauth_nonce';
const COOKIE_TTL_SECONDS = 10 * 60;

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev').replace(/\/+$/, '');
}

export async function GET() {
  if (!hasAppleOAuthConfig()) {
    return NextResponse.redirect(`${siteUrl()}/?auth_error=apple_not_configured`);
  }

  const state = randomBytes(24).toString('base64url');
  const nonce = randomBytes(24).toString('base64url');
  const cookieStore = await cookies();
  const cookieOptions = {
    httpOnly: true,
    sameSite: (process.env.NODE_ENV === 'production' ? 'none' : 'lax') as 'none' | 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: COOKIE_TTL_SECONDS,
    path: '/',
  };
  cookieStore.set(STATE_COOKIE, state, cookieOptions);
  cookieStore.set(NONCE_COOKIE, nonce, cookieOptions);

  const url = new URL(APPLE_AUTH_URL);
  url.searchParams.set('client_id', appleClientId());
  url.searchParams.set('redirect_uri', `${siteUrl()}/api/auth/apple/callback`);
  url.searchParams.set('response_type', 'code id_token');
  url.searchParams.set('response_mode', 'form_post');
  url.searchParams.set('scope', 'name email');
  url.searchParams.set('state', state);
  url.searchParams.set('nonce', nonce);

  return NextResponse.redirect(url);
}
