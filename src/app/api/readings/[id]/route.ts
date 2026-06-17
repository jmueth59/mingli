// GET  /api/readings/[id]                — 详情
// POST /api/readings/[id]?action=unlock   — 解锁 (Day 6 接真支付,Day 5 先 mock)
import { cookies } from 'next/headers';
import { getUserBySession } from '@/lib/auth';
import { getReading, unlockReading } from '@/lib/readings';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) return Response.json({ error: '请先登录' }, { status: 401 });
  const row = await getReading(id, user.id);
  if (!row) return Response.json({ error: '不存在' }, { status: 404 });
  return Response.json({
    id: row.id,
    kind: row.kind,
    question: row.question,
    payload: JSON.parse(row.payload),
    interpretation: row.unlocked ? row.interpretation : (row.interpretation?.slice(0, 300) + '...'),
    unlocked: row.unlocked,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
  });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  const action = url.searchParams.get('action');
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) return Response.json({ error: '请先登录' }, { status: 401 });

  if (action === 'unlock') {
    const row = await unlockReading(id, user.id);
    if (!row) return Response.json({ error: '不存在' }, { status: 404 });
    return Response.json({ ok: true, unlocked: true });
  }
  return Response.json({ error: 'unknown action' }, { status: 400 });
}
