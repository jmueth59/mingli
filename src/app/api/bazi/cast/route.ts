// POST /api/bazi/cast — 排八字
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { calcBazi } from '@/lib/bazi/bazi';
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

    if (!year || !month || !day || hour === undefined) {
      return Response.json({ error: '请填写完整出生时间' }, { status: 400 });
    }
    if (hour < 0 || hour > 11) {
      return Response.json({ error: 'hour 必须是 0-11 的时辰支' }, { status: 400 });
    }
    if (year < 1900 || year > 2100) {
      return Response.json({ error: 'year 必须在 1900-2100 之间' }, { status: 400 });
    }

    const bazi = calcBazi(Number(year), Number(month), Number(day), Number(hour), Number(minute));

    const result = {
      bazi,
      solar: bazi.solar,
      lunar: bazi.lunar,
      gender,
      question: question.trim(),
      castAt: new Date().toISOString(),
    };

    const cookieStore = await cookies();
    const sid = cookieStore.get('mingli_session')?.value;
    const user = sid ? await getUserBySession(sid) : null;
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: user?.id || null,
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
      { status: 500 }
    );
  }
}
