import { cookies } from 'next/headers';
import { getUserBySession, type AuthProvider } from '@/lib/auth';

export interface ApiUser {
  id: string;
  email: string | null;
  nickname: string | null;
  avatarUrl: string | null;
  provider: AuthProvider;
  referralCode: string | null;
}

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isMockAuthAllowed(): boolean {
  return !isProductionRuntime() || process.env.AUTH_MOCK_ENABLED === '1';
}

export function isMockPaymentAllowed(): boolean {
  return !isProductionRuntime() || process.env.PAYMENT_MOCK_ENABLED === '1';
}

export function isGuestApiAllowed(): boolean {
  return !isProductionRuntime() || process.env.GUEST_API_ENABLED === '1';
}

export async function getCurrentUser(): Promise<ApiUser | null> {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  return sid ? await getUserBySession(sid) : null;
}

export async function requireApiUser(): Promise<{ user: ApiUser | null; response: Response | null }> {
  const user = await getCurrentUser();
  if (!user && !isGuestApiAllowed()) {
    return {
      user: null,
      response: Response.json({ error: '请先注册或登录' }, { status: 401 }),
    };
  }
  return { user, response: null };
}

export function productionNotFound(): Response {
  return Response.json({ error: 'Not Found' }, { status: 404 });
}
