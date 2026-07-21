// POST /api/dream/interpret
// 新解读读取用户输入；重试已有记录时只读取服务端存档，不接受浏览器覆盖梦境内容。

import { NextRequest } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { readings as readingsTable } from '@/db/schema';
import { DREAM_LIBRARY_VERSION, matchDreamEntries } from '@/lib/dream/dream-list';
import { restoreDreamReadingSnapshot } from '@/lib/dream/reading';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { getPreviewProgress, parseInterpretSections } from '@/lib/interpret/format';
import type { DreamContext } from '@/lib/interpret/prompts';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { getReading, saveReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  dreamText?: unknown;
  question?: unknown;
  readingId?: unknown;
  language?: unknown;
}

type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';
type MessageType = 'login' | 'missing' | 'tooLong' | 'questionTooLong' | 'notFound' | 'invalid' | 'empty' | 'aborted' | 'failed';

function normalizeLanguage(language: unknown): SupportedLanguage {
  return language === 'en' || language === 'zh-TW' ? language : 'zh-CN';
}

function message(language: SupportedLanguage, type: MessageType) {
  if (language === 'en') {
    if (type === 'login') return 'Please register or sign in first.';
    if (type === 'missing') return 'Please describe your dream.';
    if (type === 'tooLong') return 'The dream description must be 1,000 characters or fewer.';
    if (type === 'questionTooLong') return 'The question must be 200 characters or fewer.';
    if (type === 'notFound') return 'The saved dream reading does not exist or you do not have access.';
    if (type === 'invalid') return 'The saved dream reading could not be verified. Please start a new reading.';
    if (type === 'empty') return 'The AI returned no displayable content. Please try again.';
    if (type === 'aborted') return 'The dream interpretation was cancelled. Please try again.';
    return 'The dream interpretation failed. Please try again later.';
  }
  if (language === 'zh-TW') {
    if (type === 'login') return '請先註冊或登入。';
    if (type === 'missing') return '請描述你的夢境。';
    if (type === 'tooLong') return '夢境描述不能超過 1000 字。';
    if (type === 'questionTooLong') return '問題不能超過 200 字。';
    if (type === 'notFound') return '夢境記錄不存在或無權存取。';
    if (type === 'invalid') return '夢境記錄校驗失敗，請重新建立解讀。';
    if (type === 'empty') return 'AI 未返回可顯示內容，請重試。';
    if (type === 'aborted') return '夢境解讀已取消，請重試。';
    return '夢境解讀失敗，請稍後重試。';
  }
  if (type === 'login') return '请先注册或登录。';
  if (type === 'missing') return '请描述你的梦境。';
  if (type === 'tooLong') return '梦境描述不能超过 1000 字。';
  if (type === 'questionTooLong') return '问题不能超过 200 字。';
  if (type === 'notFound') return '梦境记录不存在或无权访问。';
  if (type === 'invalid') return '梦境记录校验失败，请重新建立解读。';
  if (type === 'empty') return 'AI 未返回可显示内容，请重试。';
  if (type === 'aborted') return '梦境解读已取消，请重试。';
  return '梦境解读失败，请稍后重试。';
}

function defaultQuestion(language: SupportedLanguage) {
  if (language === 'en') return 'How can I understand this dream?';
  if (language === 'zh-TW') return '這個夢可以怎樣理解？';
  return '这个梦可以怎样理解？';
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const language = normalizeLanguage(body.language);
  const auth = await requireApiUser();
  if (auth.response) {
    if (auth.response.status === 401) {
      return Response.json({ error: message(language, 'login') }, { status: 401 });
    }
    return auth.response;
  }
  if (!auth.user) return Response.json({ error: message(language, 'login') }, { status: 401 });
  const userId = auth.user.id;

  let readingId = typeof body.readingId === 'string' ? body.readingId.trim() : '';
  let dreamText = '';
  let question = '';
  let matches = [] as ReturnType<typeof matchDreamEntries>;

  if (readingId) {
    const row = await getReading(readingId, userId);
    if (!row || row.kind !== 'dream') {
      return Response.json({ error: message(language, 'notFound') }, { status: 404 });
    }
    try {
      const restored = restoreDreamReadingSnapshot(row.payload, row.question);
      dreamText = restored.dreamText;
      question = restored.question;
      matches = restored.matches;
    } catch (error) {
      console.error('Invalid stored dream reading:', error);
      return Response.json({ error: message(language, 'invalid') }, { status: 422 });
    }
  } else {
    dreamText = typeof body.dreamText === 'string' ? body.dreamText.trim() : '';
    question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!dreamText) {
      return Response.json({ error: message(language, 'missing') }, { status: 400 });
    }
    if (dreamText.length > 1000) {
      return Response.json({ error: message(language, 'tooLong') }, { status: 400 });
    }
    if (question.length > 200) {
      return Response.json({ error: message(language, 'questionTooLong') }, { status: 400 });
    }
    question ||= defaultQuestion(language);
    matches = matchDreamEntries(dreamText);
  }

  const entitlement = await reserveAiEntitlement({
    userId,
    feature: 'dream',
    readingId: readingId || null,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const ctx: DreamContext = {
    mode: 'dream',
    question,
    dreamText,
    matchedEntries: matches.map(({ entry, matchedKeywords }) => ({
      id: entry.id,
      label: entry.label,
      labelEn: entry.labelEn,
      matchedKeywords,
      culturalNote: entry.culturalNote,
      reflectionPrompts: entry.reflectionPrompts,
    })),
  };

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
          // The browser may already have cancelled the response stream.
        }
      };

      send('meta', {
        mode: isAIEnabled() ? 'minimax' : 'mock',
        kind: 'dream',
        libraryVersion: DREAM_LIBRARY_VERSION,
        motifs: ctx.matchedEntries.map((entry) => ({ id: entry.id, label: entry.label, labelEn: entry.labelEn })),
      });

      let acc = '';
      try {
        await callAIStream(ctx, {
          onChunk: (chunk) => {
            acc += chunk;
            send('chunk', {
              chunk,
              progress: getPreviewProgress(acc, 'dream', language),
              length: acc.length,
            });
          },
          onDone: async (fullText) => {
            if (!fullText.trim()) {
              await creditReservation.refund('ai_empty_output');
              send('error', { message: message(language, 'empty') });
              close();
              return;
            }

            const parsed = parseInterpretSections(fullText, 'dream', language);
            try {
              if (readingId) {
                await db.update(readingsTable)
                  .set({ interpretation: fullText, interpretationMode: isAIEnabled() ? 'minimax' : 'mock' })
                  .where(and(eq(readingsTable.id, readingId), eq(readingsTable.userId, userId)));
              } else {
                const saved = await saveReading({
                  userId,
                  kind: 'dream',
                  question: ctx.question,
                  payload: {
                    libraryVersion: DREAM_LIBRARY_VERSION,
                    dreamText: ctx.dreamText,
                    motifIds: ctx.matchedEntries.map((entry) => entry.id),
                  },
                  interpretation: fullText,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                  ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null,
                  userAgent: req.headers.get('user-agent'),
                });
                readingId = saved.id;
              }
            } catch (error) {
              console.error('Save dream interpretation failed:', error);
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
