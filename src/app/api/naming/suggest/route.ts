// POST /api/naming/suggest — 起名
// 输入: { surname, year, month, day, hour, question, gender }
// 输出: 3 个候选名字 + readingId
//
// gender: 'male' | 'female' — 决定走男名/女名字库 (Day 17, commit pending)
//         不传默认 'male' (向后兼容旧调用)

import { NextRequest } from 'next/server';
import { suggestNames, type Gender } from '@/lib/naming/suggest';
import { saveReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';

function isInputError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /year|month|day|hour|minute|日期|出生时间/.test(message);
}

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
      gender?: string;
    };
    const surname = String(body.surname ?? '').trim();
    const year = Number(body.year);
    const month = Number(body.month);
    const day = Number(body.day);
    const hour = Number(body.hour);
    const question = String(body.question ?? '');
    if (body.gender !== undefined && body.gender !== 'male' && body.gender !== 'female') {
      return Response.json({ error: '性别参数不正确' }, { status: 400 });
    }
    const gender: Gender = body.gender === 'female' ? 'female' : 'male';

    if (!surname || surname.length > 4) {
      return Response.json({ error: '姓氏不能为空或超过 4 字' }, { status: 400 });
    }
    if (![year, month, day, hour].every(Number.isFinite)) {
      return Response.json({ error: '请填写完整出生时间' }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const candidates = suggestNames(
      surname,
      year, month, day, hour,
      gender,
      3
    );

    const result = {
      surname,
      gender,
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

    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: auth.user?.id || null,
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
      { status: isInputError(e) ? 400 : 500 }
    );
  }
}
