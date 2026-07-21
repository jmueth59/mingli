import { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { getPreviewProgress, parseInterpretSections } from '@/lib/interpret/format';
import type { NamingContext } from '@/lib/interpret/prompts';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { getReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';
import { db } from '@/db';
import { readings } from '@/db/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';
type MessageType = 'login' | 'invalid' | 'questionTooLong' | 'empty' | 'aborted' | 'failed';

interface RequestBody {
  readingId?: unknown;
  question?: unknown;
  language?: unknown;
}

function normalizeLanguage(value: unknown): SupportedLanguage {
  return value === 'en' || value === 'zh-TW' ? value : 'zh-CN';
}

function message(language: SupportedLanguage, type: MessageType) {
  if (language === 'en') {
    if (type === 'login') return 'Please register or sign in first.';
    if (type === 'invalid') return 'The saved name suggestion could not be verified. Generate the candidates again.';
    if (type === 'questionTooLong') return 'The review focus must be 200 characters or fewer.';
    if (type === 'empty') return 'The AI returned no displayable content. Please try again.';
    if (type === 'aborted') return 'The name review was cancelled. Please try again.';
    return 'The name review failed. Please try again later.';
  }
  if (language === 'zh-TW') {
    if (type === 'login') return '請先註冊或登入。';
    if (type === 'invalid') return '無法核對已儲存的候選名字，請重新生成。';
    if (type === 'questionTooLong') return '點評重點不能超過 200 字。';
    if (type === 'empty') return 'AI 未返回可顯示內容，請重試。';
    if (type === 'aborted') return '姓名點評已取消，請重試。';
    return '姓名點評生成失敗，請稍後重試。';
  }
  if (type === 'login') return '请先注册或登录。';
  if (type === 'invalid') return '无法核对已保存的候选名字，请重新生成。';
  if (type === 'questionTooLong') return '点评重点不能超过 200 字。';
  if (type === 'empty') return 'AI 未返回可显示内容，请重试。';
  if (type === 'aborted') return '姓名点评已取消，请重试。';
  return '姓名点评生成失败，请稍后重试。';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCandidate(value: unknown): value is NamingContext['candidates'][number] {
  if (!isRecord(value) || !Array.isArray(value.characters) || value.characters.length !== 2) return false;
  if (!Array.isArray(value.elements) || value.elements.length !== 2) return false;
  return typeof value.name === 'string'
    && value.name.length === 2
    && typeof value.pinyin === 'string'
    && typeof value.meaning === 'string'
    && typeof value.meaningEn === 'string'
    && isFiniteNumber(value.matchedUseGodCount)
    && value.characters.every((entry) => isRecord(entry)
      && typeof entry.char === 'string'
      && typeof entry.pinyin === 'string'
      && typeof entry.meaning === 'string'
      && typeof entry.meaningEn === 'string'
      && typeof entry.element === 'string')
    && value.elements.every((entry) => typeof entry === 'string')
    && Array.isArray(value.selectionBasis)
    && value.selectionBasis.every((entry) => typeof entry === 'string');
}

function canonicalContext(payload: unknown, question: string): NamingContext | null {
  if (!isRecord(payload) || !isRecord(payload.method) || !isRecord(payload.bazi) || !isRecord(payload.birthInfo)) return null;
  const candidates = Array.isArray(payload.candidates) ? payload.candidates : [];
  if (
    payload.method.id !== 'curated-character-tags-v1'
    || payload.method.evidenceGrade !== 'product-convention'
    || payload.method.characterElementBasis !== 'editorial-tags-not-universal-fact'
    || payload.method.fiveGridUsed !== false
    || typeof payload.surname !== 'string'
    || candidates.length < 1
    || candidates.length > 3
    || !candidates.every(isCandidate)
    || typeof payload.bazi.dayMaster !== 'string'
    || typeof payload.bazi.dayMasterElement !== 'string'
    || typeof payload.bazi.useGod !== 'string'
    || typeof payload.bazi.useGodElement !== 'string'
    || !isFiniteNumber(payload.birthInfo.year)
    || !isFiniteNumber(payload.birthInfo.month)
    || !isFiniteNumber(payload.birthInfo.day)
    || !isFiniteNumber(payload.birthInfo.hour)
  ) return null;

  return {
    mode: 'naming',
    question,
    method: payload.method as NamingContext['method'],
    surname: payload.surname,
    birthInfo: payload.birthInfo as NamingContext['birthInfo'],
    inputSolar: isRecord(payload.inputSolar) ? payload.inputSolar as NamingContext['inputSolar'] : undefined,
    solar: isRecord(payload.solar) ? payload.solar as NamingContext['solar'] : undefined,
    timeAdjustment: isRecord(payload.timeAdjustment) ? payload.timeAdjustment as NamingContext['timeAdjustment'] : undefined,
    dayMaster: payload.bazi.dayMaster,
    dayMasterElement: payload.bazi.dayMasterElement,
    useGod: payload.bazi.useGod,
    useGodElement: payload.bazi.useGodElement,
    candidates,
  };
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const language = normalizeLanguage(body.language);
  const readingId = typeof body.readingId === 'string' ? body.readingId.trim() : '';
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!readingId || readingId.length > 100) {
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

  const reading = await getReading(readingId, auth.user.id);
  if (!reading || reading.kind !== 'naming') {
    return Response.json({ error: message(language, 'invalid') }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(reading.payload);
  } catch {
    return Response.json({ error: message(language, 'invalid') }, { status: 400 });
  }
  const reportQuestion = question || (language === 'en'
    ? 'Compare the saved candidates and provide a practical family checklist.'
    : language === 'zh-TW'
      ? '比較已儲存的候選名字，並提供家庭核對清單。'
      : '比较已保存的候选名字，并提供家庭核对清单。');
  const ctx = canonicalContext(payload, reportQuestion);
  if (!ctx) return Response.json({ error: message(language, 'invalid') }, { status: 400 });

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'naming',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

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
          // The client may already have cancelled the stream.
        }
      };

      send('meta', {
        mode: isAIEnabled() ? 'minimax' : 'mock',
        kind: 'naming',
        method: ctx.method,
        readingId,
      });

      let accumulated = '';
      try {
        await callAIStream(ctx, {
          onChunk: (chunk) => {
            accumulated += chunk;
            send('chunk', {
              chunk,
              progress: getPreviewProgress(accumulated, 'naming', language),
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

            const parsed = parseInterpretSections(fullText, 'naming', language);
            try {
              await db.update(readings)
                .set({
                  interpretation: fullText,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                })
                .where(eq(readings.id, readingId));
            } catch (error) {
              console.error('[naming/interpret] save failed:', error);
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
      } catch (error) {
        await creditReservation.refund('ai_stream_exception', { message: String(error) });
        send('error', { message: message(language, 'failed') });
        close();
      }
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
