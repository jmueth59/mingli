import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { getPreviewProgress, parseInterpretSections } from '@/lib/interpret/format';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { saveReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';
import { calcRedLine, YINYUAN_METHOD_VERSION } from '@/lib/yinyuan/red';
import type {
  RelationshipFocus,
  RelationshipStatus,
  YinyuanInput,
} from '@/lib/yinyuan/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';
type MessageType = 'login' | 'invalid' | 'questionTooLong' | 'empty' | 'aborted' | 'failed';

interface RequestBody {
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
  relationship?: unknown;
  focus?: unknown;
  question?: unknown;
  language?: unknown;
}

const RELATIONSHIPS = new Set<RelationshipStatus>(['single', 'dating', 'married', 'complicated']);
const FOCUSES = new Set<RelationshipFocus>(['features', 'timing', 'how-to']);

function normalizeLanguage(language: unknown): SupportedLanguage {
  return language === 'en' || language === 'zh-TW' ? language : 'zh-CN';
}

function message(language: SupportedLanguage, type: MessageType) {
  if (language === 'en') {
    if (type === 'login') return 'Please register or sign in first.';
    if (type === 'invalid') return 'Please provide a valid birth date, clock time, gender, and location values.';
    if (type === 'questionTooLong') return 'The question must be 200 characters or fewer.';
    if (type === 'empty') return 'The AI returned no displayable content. Please try again.';
    if (type === 'aborted') return 'The relationship report was cancelled. Please try again.';
    return 'The relationship report failed. Please try again later.';
  }
  if (language === 'zh-TW') {
    if (type === 'login') return '請先註冊或登入。';
    if (type === 'invalid') return '請提供有效的出生日期、鐘點、性別與地點資料。';
    if (type === 'questionTooLong') return '問題不能超過 200 字。';
    if (type === 'empty') return 'AI 未返回可顯示內容，請重試。';
    if (type === 'aborted') return '關係參考報告已取消，請重試。';
    return '關係參考報告生成失敗，請稍後重試。';
  }
  if (type === 'login') return '请先注册或登录。';
  if (type === 'invalid') return '请提供有效的出生日期、钟点、性别与地点数据。';
  if (type === 'questionTooLong') return '问题不能超过 200 字。';
  if (type === 'empty') return 'AI 未返回可显示内容，请重试。';
  if (type === 'aborted') return '关系参考报告已取消，请重试。';
  return '关系参考报告生成失败，请稍后重试。';
}

function defaultQuestion(language: SupportedLanguage) {
  if (language === 'en') return 'How can I use this chart convention as a practical relationship reflection?';
  if (language === 'zh-TW') return '如何把這項命盤查法用作現實關係中的自我核對？';
  return '如何把这项命盘查法用作现实关系中的自我核对？';
}

function optionalFiniteNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const language = normalizeLanguage(body.language);
  const year = Number(body.year);
  const month = Number(body.month);
  const day = Number(body.day);
  const hour = Number(body.hour);
  const minute = body.minute === undefined ? 0 : Number(body.minute);
  const gender = body.gender;
  const longitude = optionalFiniteNumber(body.longitude);
  const timeZone = optionalFiniteNumber(body.timeZone);
  const standardMeridian = optionalFiniteNumber(body.standardMeridian);
  const relationship = typeof body.relationship === 'string' && RELATIONSHIPS.has(body.relationship as RelationshipStatus)
    ? body.relationship as RelationshipStatus
    : undefined;
  const focus = typeof body.focus === 'string' && FOCUSES.has(body.focus as RelationshipFocus)
    ? body.focus as RelationshipFocus
    : undefined;
  const question = typeof body.question === 'string' ? body.question.trim() : '';

  const coreValid = [year, month, day, hour, minute].every(Number.isInteger)
    && year >= 1900 && year <= 2100
    && month >= 1 && month <= 12
    && day >= 1 && day <= 31
    && hour >= 0 && hour <= 23
    && minute >= 0 && minute <= 59
    && (gender === 'male' || gender === 'female');
  const locationValid = (longitude === undefined || (Number.isFinite(longitude) && longitude >= -180 && longitude <= 180))
    && (timeZone === undefined || (Number.isFinite(timeZone) && timeZone >= -12 && timeZone <= 14))
    && (standardMeridian === undefined || (Number.isFinite(standardMeridian) && standardMeridian >= -180 && standardMeridian <= 210));
  const relationshipValid = body.relationship === undefined || body.relationship === '' || relationship !== undefined;
  const focusValid = body.focus === undefined || body.focus === '' || focus !== undefined;

  if (!coreValid || !locationValid || !relationshipValid || !focusValid) {
    return Response.json({ error: message(language, 'invalid') }, { status: 400 });
  }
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
  const userId = auth.user.id;

  const input: YinyuanInput = {
    year,
    month,
    day,
    hour,
    minute,
    gender,
    trueSolarTime: body.trueSolarTime !== false,
    longitude,
    timeZone,
    standardMeridian,
    relationship,
    focus,
    question: question || undefined,
  };

  let result;
  try {
    result = calcRedLine(input);
  } catch (error) {
    console.error('[yinyuan/red] invalid chart input:', error);
    return Response.json({ error: message(language, 'invalid') }, { status: 400 });
  }

  const entitlement = await reserveAiEntitlement({
    userId,
    feature: 'yinyuan',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;
  const reportQuestion = question || defaultQuestion(language);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: Record<string, unknown>) => {
        if (closed) return false;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
          return true;
        } catch {
          closed = true;
          return false;
        }
      };
      const close = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // The browser may already have cancelled the stream.
        }
      };

      send('meta', {
        result,
        aiEnabled: isAIEnabled(),
        methodVersion: YINYUAN_METHOD_VERSION,
      });

      let accumulated = '';
      await callAIStream({
        mode: 'yinyuan-red',
        input,
        result,
        question: reportQuestion,
      }, {
        onChunk: (chunk) => {
          accumulated += chunk;
          send('chunk', {
            chunk,
            progress: getPreviewProgress(accumulated, 'yinyuan-red', language),
            length: accumulated.length,
          });
        },
        onDone: async (fullText) => {
          if (!fullText.trim()) {
            await creditReservation.refund('ai_empty_output');
            send('error', { message: message(language, 'empty') });
            close();
            return;
          }

          const parsed = parseInterpretSections(fullText, 'yinyuan-red', language);
          let readingId: string | null = null;
          try {
            const saved = await saveReading({
              userId,
              kind: 'yinyuan',
              question: reportQuestion,
              payload: {
                methodVersion: YINYUAN_METHOD_VERSION,
                input,
                result,
              },
              interpretation: fullText,
              interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
              ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null,
              userAgent: req.headers.get('user-agent'),
            });
            readingId = saved.id;
          } catch (error) {
            console.error('[yinyuan/red] save reading failed:', error);
          }

          send('done', {
            full: fullText,
            sections: parsed.sections,
            preview: parsed.preview,
            readingId,
          });
          close();
        },
        onError: async (error) => {
          await creditReservation.refund('ai_stream_error', { message: error.message });
          send('error', {
            message: message(language, error.name === 'AbortError' ? 'aborted' : 'failed'),
          });
          close();
        },
      }, language, req.signal);
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    },
  });
}
