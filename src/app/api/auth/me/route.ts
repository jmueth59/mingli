// POST /api/auth/logout — 退出登录
// GET  /api/auth/me     — 当前用户
import { cookies } from 'next/headers';
import { getUserBySession, destroySession } from '@/lib/auth';

export async function POST() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  if (sid) {
    await destroySession(sid);
    cookieStore.delete('mingli_session');
  }
  return Response.json({ ok: true });
}

export async function GET() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  return Response.json({ user });
}
