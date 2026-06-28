// POST /api/naming/suggest — 起名
// 输入: { surname, year, month, day, hour, question }
// 输出: 3 个候选名字 + readingId

import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { suggestNames } from '@/lib/naming/suggest';
import { getUserBySession } from '@/lib/auth';
import { saveReading } from '@/lib/readings';

export async function POST(req: NextRequest) {
  // 单独解析 body: parse 失败 → 400, 业务错误 → 400/500
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  try {
    // body shape 在此固定 (上游 parse 成功), 用 any 简化下游 narrow
    const body = raw as {
      surname?: string;
      year?: number | string;
      month?: number | string;
      day?: number | string;
      hour?: number | string;
      question?: string;
    };
    const surname = String(body.surname ?? '');
    const year = Number(body.year);
    const month = Number(body.month);
    const day = Number(body.day);
    const hour = Number(body.hour);
    const question = String(body.question ?? '');

    if (!surname || surname.length > 4) {
      return Response.json({ error: '姓氏不能为空或超过 4 字' }, { status: 400 });
    }
    if (!year || !month || !day || hour === undefined) {
      return Response.json({ error: '请填写完整出生时间' }, { status: 400 });
    }

    const candidates = suggestNames(
      surname,
      Number(year), Number(month), Number(day), Number(hour),
      3
    );

    const result = {
      surname,
      candidates: candidates.map((c) => ({
        name: c.name,
        pinyin: c.pinyin,
        meaning: c.meaning,
        wuge: c.wuge,
        useCase: c.useCase,
        score: c.score,
      })),
      question: question.trim(),
      castAt: new Date().toISOString(),
    };

    const cookieStore = await cookies();
    const sid = cookieStore.get('mingli_session')?.value;
    const user = sid ? await getUserBySession(sid) : null;
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: user?.id || null,
      kind: 'naming',
      question: question.trim() || `为新生儿起名 - 姓 ${surname}`,
      payload: {
        ...result,
        birthInfo: { year, month, day, hour },
      } as unknown as Record<string, unknown>,
      ip,
      userAgent: req.headers.get('user-agent'),
    });

    return Response.json({
    ...result,
    dayMaster: candidates.length > 0 ? (candidates[0] as any).dayMaster : '',
    useGod: candidates.length > 0 ? (candidates[0] as any).useGod : '',
    dayMasterElement: candidates.length > 0 ? (candidates[0] as any).dayMasterElement : '',
    readingId: saved.id,
  });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : '起名失败' },
      { status: 500 }
    );
  }
}
