// POST /api/auth/logout — 退出登录
// GET  /api/auth/me     — 当前用户
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  if (sid) {
    try {
      const { destroySession } = await import('@/lib/auth');
      await destroySession(sid);
    } finally {
      cookieStore.delete('mingli_session');
    }
  }
  return Response.json({ ok: true });
}

export async function GET() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  if (!sid) return Response.json({ user: null });

  const { getUserBySession } = await import('@/lib/auth');
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) cookieStore.delete('mingli_session');
  return Response.json({ user });
}
