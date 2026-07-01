// GET  /api/readings/[id]                — 详情
import { cookies } from 'next/headers';
import { getUserBySession } from '@/lib/auth';
import { getReading } from '@/lib/readings';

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
    interpretation: row.interpretation,
    unlocked: row.unlocked,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
  });
}
