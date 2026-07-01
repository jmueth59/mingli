import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const STATE_COOKIE = 'mingli_google_oauth_state';
const STATE_TTL_SECONDS = 10 * 60;

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev').replace(/\/+$/, '');
}

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(`${siteUrl()}/?auth_error=google_not_configured`);
  }

  const state = randomBytes(24).toString('base64url');
  const cookieStore = await cookies();
  cookieStore.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: STATE_TTL_SECONDS,
    path: '/',
  });

  const redirectUri = `${siteUrl()}/api/auth/google/callback`;
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  url.searchParams.set('prompt', 'select_account');

  return NextResponse.redirect(url);
}
