import { NextRequest } from 'next/server';
import { saveReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';
import { suggestNames, type Gender } from '@/lib/naming/suggest';

type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';
type MessageType = 'login' | 'invalidSurname' | 'invalidBirth' | 'invalidLocation' | 'questionTooLong' | 'failed';

const DEFAULT_LONGITUDE = 121.47;
const DEFAULT_TIME_ZONE = 8;
const HAN_SURNAME = /^\p{Script=Han}{1,2}$/u;

interface RequestBody {
  surname?: unknown;
  year?: unknown;
  month?: unknown;
  day?: unknown;
  hour?: unknown;
  minute?: unknown;
  gender?: unknown;
  trueSolarTime?: unknown;
  longitude?: unknown;
  timeZone?: unknown;
  standardMeridian?: unknown;
  question?: unknown;
  language?: unknown;
}

function normalizeLanguage(value: unknown): SupportedLanguage {
  return value === 'en' || value === 'zh-TW' ? value : 'zh-CN';
}

function message(language: SupportedLanguage, type: MessageType) {
  if (language === 'en') {
    if (type === 'login') return 'Please register or sign in first.';
    if (type === 'invalidSurname') return 'Enter a Chinese surname containing one or two Han characters.';
    if (type === 'invalidBirth') return 'Enter a valid birth date and clock time.';
    if (type === 'invalidLocation') return 'Enter valid longitude and time-zone values.';
    if (type === 'questionTooLong') return 'The review focus must be 200 characters or fewer.';
    return 'Name suggestions could not be generated. Please try again.';
  }
  if (language === 'zh-TW') {
    if (type === 'login') return '請先註冊或登入。';
    if (type === 'invalidSurname') return '請輸入 1–2 個漢字的中文姓氏。';
    if (type === 'invalidBirth') return '請輸入有效的出生日期與鐘點。';
    if (type === 'invalidLocation') return '請輸入有效的經度與時區資料。';
    if (type === 'questionTooLong') return '點評重點不能超過 200 字。';
    return '候選名字生成失敗，請重試。';
  }
  if (type === 'login') return '请先注册或登录。';
  if (type === 'invalidSurname') return '请输入 1–2 个汉字的中文姓氏。';
  if (type === 'invalidBirth') return '请输入有效的出生日期和时间。';
  if (type === 'invalidLocation') return '请输入有效的经度和时区数据。';
  if (type === 'questionTooLong') return '点评重点不能超过 200 字。';
  return '候选名字生成失败，请重试。';
}

function optionalFiniteNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function validGregorianDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const language = normalizeLanguage(body.language);
  const surname = typeof body.surname === 'string' ? body.surname.trim() : '';
  if (!HAN_SURNAME.test(surname)) {
    return Response.json({ error: message(language, 'invalidSurname') }, { status: 400 });
  }

  const year = Number(body.year);
  const month = Number(body.month);
  const day = Number(body.day);
  const hour = Number(body.hour);
  const minute = body.minute === undefined ? 0 : Number(body.minute);
  const gender = body.gender as Gender;
  const birthValid = [year, month, day, hour, minute].every(Number.isInteger)
    && year >= 1900 && year <= 2100
    && month >= 1 && month <= 12
    && day >= 1 && day <= 31
    && hour >= 0 && hour <= 23
    && minute >= 0 && minute <= 59
    && (gender === 'male' || gender === 'female')
    && validGregorianDate(year, month, day);
  if (!birthValid) {
    return Response.json({ error: message(language, 'invalidBirth') }, { status: 400 });
  }

  const trueSolarTime = body.trueSolarTime !== false && body.trueSolarTime !== 'false' && body.trueSolarTime !== 0;
  const suppliedLongitude = optionalFiniteNumber(body.longitude);
  const suppliedTimeZone = optionalFiniteNumber(body.timeZone);
  const suppliedStandardMeridian = optionalFiniteNumber(body.standardMeridian);
  const locationValid = (suppliedLongitude === undefined || (suppliedLongitude >= -180 && suppliedLongitude <= 180))
    && (suppliedTimeZone === undefined || (suppliedTimeZone >= -12 && suppliedTimeZone <= 14))
    && (suppliedStandardMeridian === undefined || (suppliedStandardMeridian >= -180 && suppliedStandardMeridian <= 210));
  if (!locationValid) {
    return Response.json({ error: message(language, 'invalidLocation') }, { status: 400 });
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (question.length > 200) {
    return Response.json({ error: message(language, 'questionTooLong') }, { status: 400 });
  }

  const auth = await requireApiUser();
  if (auth.response) {
    if (auth.response.status === 401) {
      return Response.json({ error: message(language, 'login') }, { status: 401 });
    }
    return auth.response;
  }
  if (!auth.user) return Response.json({ error: message(language, 'login') }, { status: 401 });

  const longitude = trueSolarTime ? (suppliedLongitude ?? DEFAULT_LONGITUDE) : undefined;
  const timeZone = suppliedTimeZone ?? DEFAULT_TIME_ZONE;
  const standardMeridian = suppliedStandardMeridian ?? timeZone * 15;

  try {
    const suggestion = suggestNames(surname, year, month, day, hour, gender, 3, {
      minute,
      trueSolarTime,
      longitude,
      standardMeridian,
      preference: question,
    });
    const result = {
      method: suggestion.method,
      surname,
      gender,
      bazi: suggestion.bazi,
      candidates: suggestion.candidates,
      birthInfo: {
        year,
        month,
        day,
        hour,
        minute,
        trueSolarTime,
        longitude: suppliedLongitude ?? null,
        timeZone: suppliedTimeZone ?? null,
        standardMeridian: suppliedStandardMeridian ?? null,
      },
      inputSolar: suggestion.inputSolar,
      solar: suggestion.solar,
      timeAdjustment: suggestion.timeAdjustment,
      question,
      castAt: new Date().toISOString(),
    };
    const saved = await saveReading({
      userId: auth.user.id,
      kind: 'naming',
      question: question || `姓名候选 - 姓 ${surname}`,
      payload: result,
      ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null,
      userAgent: req.headers.get('user-agent'),
    });

    return Response.json({ ...result, readingId: saved.id });
  } catch (error) {
    console.error('[naming/suggest] failed:', error);
    return Response.json({ error: message(language, 'failed') }, { status: 500 });
  }
}
