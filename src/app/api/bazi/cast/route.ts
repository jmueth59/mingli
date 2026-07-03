// POST /api/bazi/cast — 排八字
import { NextRequest } from 'next/server';
import { calcBazi } from '@/lib/bazi/bazi';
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
      year?: number | string;
      month?: number | string;
      day?: number | string;
      hour?: number | string;
      minute?: number | string;
      question?: string;
      gender?: 'male' | 'female';
    };
    const year = Number(body.year);
    const month = Number(body.month);
    const day = Number(body.day);
    const hour = Number(body.hour);
    const minute = Number(body.minute ?? 0);
    const question = String(body.question ?? '');
    const gender = (body.gender ?? 'male') as 'male' | 'female';

    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day) || !Number.isFinite(hour)) {
      return Response.json({ error: '请填写完整出生时间' }, { status: 400 });
    }
    if (hour < 0 || hour > 23) {
      return Response.json({ error: 'hour 必须是 0-23 的小时' }, { status: 400 });
    }
    if (minute < 0 || minute > 59) {
      return Response.json({ error: 'minute 必须是 0-59' }, { status: 400 });
    }
    if (year < 1900 || year > 2100) {
      return Response.json({ error: 'year 必须在 1900-2100 之间' }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const bazi = calcBazi(Number(year), Number(month), Number(day), Number(hour), Number(minute), gender, 'clock');

    const result = {
      bazi,
      solar: bazi.solar,
      lunar: bazi.lunar,
      gender,
      question: question.trim(),
      castAt: new Date().toISOString(),
    };

    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: auth.user?.id || null,
      kind: 'bazi',
      question: question.trim() || `四柱命盘 - ${bazi.lunar.yearInChinese}年生`,
      payload: result as unknown as Record<string, unknown>,
      ip,
      userAgent: req.headers.get('user-agent'),
    });

    return Response.json({ ...result, readingId: saved.id });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : '排盘失败' },
      { status: isInputError(e) ? 400 : 500 }
    );
  }
}
