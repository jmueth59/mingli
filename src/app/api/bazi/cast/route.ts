// POST /api/bazi/cast — 排八字
import { NextRequest } from 'next/server';
import { calcBazi } from '@/lib/bazi/bazi';
import { saveReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';

function isInputError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /year|month|day|hour|minute|longitude|日期|出生时间|经度|真太阳时/.test(message);
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 'true' || value === '1';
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
      trueSolarTime?: boolean | string;
      longitude?: number | string;
      standardMeridian?: number | string;
      question?: string;
      gender?: 'male' | 'female';
    };
    const year = toFiniteNumber(body.year);
    const month = toFiniteNumber(body.month);
    const day = toFiniteNumber(body.day);
    const hour = toFiniteNumber(body.hour);
    const minute = toFiniteNumber(body.minute ?? 0);
    const trueSolarTime = toBoolean(body.trueSolarTime);
    const longitude = toFiniteNumber(body.longitude);
    const standardMeridian = toFiniteNumber(body.standardMeridian ?? 120);
    const question = String(body.question ?? '');
    const gender = (body.gender ?? 'male') as 'male' | 'female';

    if (year === null || month === null || day === null || hour === null || minute === null) {
      return Response.json({ error: '请填写完整出生时间' }, { status: 400 });
    }
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || !Number.isInteger(hour) || !Number.isInteger(minute)) {
      return Response.json({ error: '出生时间必须是整数年月日时分' }, { status: 400 });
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
    if (trueSolarTime && longitude === null) {
      return Response.json({ error: '启用真太阳时需要填写出生地经度' }, { status: 400 });
    }
    if (longitude !== null && (longitude < -180 || longitude > 180)) {
      return Response.json({ error: 'longitude 必须在 -180 到 180 之间' }, { status: 400 });
    }
    if (standardMeridian === null || standardMeridian < -180 || standardMeridian > 180) {
      return Response.json({ error: 'standardMeridian 必须在 -180 到 180 之间' }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const bazi = calcBazi(year, month, day, hour, minute, gender, 'clock', {
      trueSolarTime,
      longitude: longitude ?? undefined,
      standardMeridian,
    });

    const result = {
      bazi,
      solar: bazi.solar,
      lunar: bazi.lunar,
      gender,
      timeMode: trueSolarTime ? 'trueSolar' : 'clock',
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
