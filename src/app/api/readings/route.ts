// GET  /api/readings  — 当前用户的解读列表
import { cookies } from 'next/headers';
import { getUserBySession } from '@/lib/auth';
import { listUserReadings } from '@/lib/readings';

export async function GET() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) {
    return Response.json({ error: '请先登录' }, { status: 401 });
  }
  const list = await listUserReadings(user.id, 50);
  return Response.json({
    readings: list.map((r) => ({
      id: r.id,
      kind: r.kind,
      question: r.question,
      unlocked: r.unlocked,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
      hasInterpretation: !!r.interpretation,
      // 摘要 (payload 第一层 keys + 卦名/命主)
      summary: summarize(r.kind, r.payload),
    })),
  });
}

function summarize(kind: string, payload: string): string {
  try {
    const p = JSON.parse(payload);
    if (kind === 'hexagram') {
      return `${p.name || p.hexagramName || ''} (${p.upperName || ''}上 ${p.lowerName || ''}下)`.trim();
    }
    if (kind === 'ziwei') {
      return `${p.lunarInfo?.yearInChinese || ''}年生 · ${p.mingGong?.mainStars?.[0]?.name || '命盘'}`;
    }
    return '';
  } catch {
    return '';
  }
}
