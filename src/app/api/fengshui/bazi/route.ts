import { calcBaziFengshui } from '@/lib/fengshui/bazi';
import {
  createFengshuiStreamResponse,
  fengshuiMessage,
  normalizeFengshuiLanguage,
  questionFrom,
} from '@/lib/fengshui/stream-response';
import type { Gender } from '@/lib/fengshui/types';
import { isAIEnabled } from '@/lib/interpret/client';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_LONGITUDE = 121.47;
const DEFAULT_TIME_ZONE = 8;

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function validGregorianDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const language = normalizeFengshuiLanguage(body.language);
  const gender = body.gender as Gender;
  const year = Number(body.year);
  const month = Number(body.month);
  const day = Number(body.day);
  const hour = Number(body.hour);
  const minute = body.minute === undefined ? 0 : Number(body.minute);
  const trueSolarTime = body.trueSolarTime !== false && body.trueSolarTime !== 'false' && body.trueSolarTime !== 0;
  const suppliedLongitude = optionalNumber(body.longitude);
  const suppliedTimeZone = optionalNumber(body.timeZone);
  const suppliedStandardMeridian = optionalNumber(body.standardMeridian);
  const question = questionFrom(body.question);

  const birthValid = [year, month, day, hour, minute].every(Number.isInteger)
    && year >= 1900 && year <= 2100
    && month >= 1 && month <= 12
    && day >= 1 && day <= 31
    && hour >= 0 && hour <= 23
    && minute >= 0 && minute <= 59
    && (gender === 'male' || gender === 'female')
    && validGregorianDate(year, month, day);
  const locationValid = (suppliedLongitude === undefined || (suppliedLongitude >= -180 && suppliedLongitude <= 180))
    && (suppliedTimeZone === undefined || (suppliedTimeZone >= -12 && suppliedTimeZone <= 14))
    && (suppliedStandardMeridian === undefined || (suppliedStandardMeridian >= -180 && suppliedStandardMeridian <= 210));
  if (!birthValid || !locationValid) {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }
  if (question.length > 200) {
    return Response.json({ error: fengshuiMessage(language, 'questionTooLong') }, { status: 400 });
  }

  const auth = await requireApiUser();
  if (auth.response) {
    return auth.response.status === 401
      ? Response.json({ error: fengshuiMessage(language, 'login') }, { status: 401 })
      : auth.response;
  }
  if (!auth.user) return Response.json({ error: fengshuiMessage(language, 'login') }, { status: 401 });

  const timeZone = suppliedTimeZone ?? DEFAULT_TIME_ZONE;
  const input = {
    gender,
    year,
    month,
    day,
    hour,
    minute,
    trueSolarTime,
    longitude: trueSolarTime ? (suppliedLongitude ?? DEFAULT_LONGITUDE) : undefined,
    standardMeridian: suppliedStandardMeridian ?? timeZone * 15,
    question: question || undefined,
  };
  let result;
  try {
    result = calcBaziFengshui(input);
  } catch {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-bazi',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;

  return createFengshuiStreamResponse({
    request: req,
    language,
    userId: auth.user.id,
    feature: 'fengshui-bazi',
    mode: 'fengshui-bazi',
    readingMode: 'bazi',
    context: { mode: 'fengshui-bazi', input, result, question: question || undefined },
    requestInput: input,
    result,
    question,
    fallbackQuestion: `${year}-${month}-${day} · 五行空间主题`,
    reservation: entitlement.reservation,
  });
}
