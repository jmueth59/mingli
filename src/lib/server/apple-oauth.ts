import {
  createPrivateKey,
  createPublicKey,
  createSign,
  verify as verifySignature,
  type JsonWebKey,
} from 'node:crypto';

const APPLE_ISSUER = 'https://appleid.apple.com';
const APPLE_KEYS_URL = `${APPLE_ISSUER}/auth/keys`;

interface AppleJwk {
  kty: string;
  kid: string;
  use?: string;
  alg?: string;
  n: string;
  e: string;
}

interface AppleKeysResponse {
  keys?: AppleJwk[];
}

export interface AppleIdTokenClaims {
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  nonce?: string;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlJson<T>(input: string): T {
  return JSON.parse(Buffer.from(input, 'base64url').toString('utf8')) as T;
}

function privateKeyPem(): string | null {
  const base64 = process.env.APPLE_PRIVATE_KEY_BASE64;
  if (base64) return Buffer.from(base64, 'base64').toString('utf8');
  const pem = process.env.APPLE_PRIVATE_KEY;
  return pem ? pem.replace(/\\n/g, '\n') : null;
}

export function hasAppleOAuthConfig(): boolean {
  return Boolean(
    process.env.APPLE_CLIENT_ID &&
      process.env.APPLE_TEAM_ID &&
      process.env.APPLE_KEY_ID &&
      privateKeyPem()
  );
}

export function appleClientId(): string {
  return process.env.APPLE_CLIENT_ID || '';
}

export function createAppleClientSecret(): string {
  const clientId = process.env.APPLE_CLIENT_ID;
  const teamId = process.env.APPLE_TEAM_ID;
  const keyId = process.env.APPLE_KEY_ID;
  const pem = privateKeyPem();

  if (!clientId || !teamId || !keyId || !pem) {
    throw new Error('Apple OAuth config is incomplete');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: 'ES256',
    kid: keyId,
  };
  const payload = {
    iss: teamId,
    iat: now,
    exp: now + 60 * 60,
    aud: APPLE_ISSUER,
    sub: clientId,
  };
  const unsigned = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;
  const signer = createSign('sha256');
  signer.update(unsigned);
  signer.end();

  const signature = signer.sign({
    key: createPrivateKey(pem),
    dsaEncoding: 'ieee-p1363',
  });

  return `${unsigned}.${signature.toString('base64url')}`;
}

export async function verifyAppleIdToken(idToken: string, expectedNonce: string): Promise<AppleIdTokenClaims> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Invalid Apple id_token format');

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = base64UrlJson<{ alg?: string; kid?: string }>(encodedHeader);
  const claims = base64UrlJson<AppleIdTokenClaims>(encodedPayload);

  if (header.alg !== 'ES256' || !header.kid) throw new Error('Invalid Apple id_token header');

  const keysRes = await fetch(APPLE_KEYS_URL, { next: { revalidate: 60 * 60 } });
  const keys = (await keysRes.json()) as AppleKeysResponse;
  const jwk = keys.keys?.find((key) => key.kid === header.kid);
  if (!keysRes.ok || !jwk) throw new Error('Apple signing key not found');

  const publicKey = createPublicKey({ key: jwk as unknown as JsonWebKey, format: 'jwk' });
  const ok = verifySignature(
    'sha256',
    Buffer.from(`${encodedHeader}.${encodedPayload}`),
    { key: publicKey, dsaEncoding: 'ieee-p1363' },
    Buffer.from(encodedSignature, 'base64url')
  );
  if (!ok) throw new Error('Invalid Apple id_token signature');

  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== APPLE_ISSUER) throw new Error('Invalid Apple id_token issuer');
  if (claims.aud !== appleClientId()) throw new Error('Invalid Apple id_token audience');
  if (!claims.exp || claims.exp < now) throw new Error('Expired Apple id_token');
  if (!claims.sub) throw new Error('Missing Apple subject');
  if (claims.nonce !== expectedNonce) throw new Error('Invalid Apple nonce');

  return claims;
}

export function isAppleEmailVerified(value: AppleIdTokenClaims['email_verified']): boolean {
  return value === true || value === 'true';
}
