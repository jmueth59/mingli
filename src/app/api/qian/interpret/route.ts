// POST /api/qian/interpret
// 输入: { readingId, language }
// 输出: SSE 流式 4 段式解签
// 服务端从用户自己的抽签存档重建签文，浏览器不得提交签号、签诗或类别。

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { getPreviewProgress, parseInterpretSections } from '@/lib/interpret/format';
import { getReading } from '@/lib/readings';
import type { QianContext } from '@/lib/interpret/prompts';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { restoreQianReadingSnapshot } from '@/lib/qian/reading';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  readingId?: unknown;
  language?: unknown;
}

type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';

function normalizeLanguage(language: unknown): SupportedLanguage {
  return language === 'en' || language === 'zh-TW' ? language : 'zh-CN';
}

function message(language: SupportedLanguage, type: 'missing' | 'auth' | 'notFound' | 'invalid' | 'empty' | 'aborted' | 'failed') {
  if (language === 'en') {
    if (type === 'missing') return 'The saved fortune-stick reading is missing.';
    if (type === 'auth') return 'Please sign up or sign in first.';
    if (type === 'notFound') return 'The reading does not exist or you do not have access.';
    if (type === 'invalid') return 'The saved reading could not be verified. Please draw again.';
    if (type === 'empty') return 'The AI returned no displayable content. Please try again.';
    if (type === 'aborted') return 'The AI interpretation was cancelled. Please try again.';
    return 'The AI interpretation failed. Please try again later.';
  }
  if (language === 'zh-TW') {
    if (type === 'missing') return '缺少抽籤記錄。';
    if (type === 'auth') return '請先註冊或登入。';
    if (type === 'notFound') return '抽籤記錄不存在或無權存取。';
    if (type === 'invalid') return '抽籤記錄校驗失敗，請重新抽籤。';
    if (type === 'empty') return 'AI 未返回可顯示內容，請重試。';
    if (type === 'aborted') return 'AI 解籤已取消，請重試。';
    return 'AI 解籤失敗，請稍後重試。';
  }
  if (type === 'missing') return '缺少抽签记录。';
  if (type === 'auth') return '请先注册或登录。';
  if (type === 'notFound') return '抽签记录不存在或无权访问。';
  if (type === 'invalid') return '抽签记录校验失败，请重新抽签。';
  if (type === 'empty') return 'AI 未返回可显示内容，请重试。';
  if (type === 'aborted') return 'AI 解签已取消，请重试。';
  return 'AI 解签失败，请稍后重试。';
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
  if (!readingId) {
    return Response.json({ error: message(language, 'missing') }, { status: 400 });
  }

  const auth = await requireApiUser();
  if (auth.response) {
    if (auth.response.status === 401) {
      return Response.json({ error: message(language, 'auth') }, { status: 401 });
    }
    return auth.response;
  }
  if (!auth.user) return Response.json({ error: message(language, 'auth') }, { status: 401 });
  const userId = auth.user.id;

  const row = await getReading(readingId, userId);
  if (!row || row.kind !== 'qian') {
    return Response.json({ error: message(language, 'notFound') }, { status: 404 });
  }

  let reading;
  try {
    reading = restoreQianReadingSnapshot(row.payload, row.question);
  } catch (error) {
    console.error('Invalid stored qian reading:', error);
    return Response.json({ error: message(language, 'invalid') }, { status: 422 });
  }

  const entitlement = await reserveAiEntitlement({
    userId,
    feature: 'qian',
    readingId,
    charge: isAIEnabled(),
    language,
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const ctx: QianContext = {
    mode: 'qian',
    question: reading.question,
    qianNumber: reading.qian.number,
    qianCategory: reading.qian.category,
    qianTitle: reading.qian.title,
    qianPoem: reading.qian.poem,
    qianElement: reading.qian.element,
    scenarios: reading.qian.scenarios,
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
        kind: 'qian',
        qianId: reading.qian.id,
      });

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          const progress = getPreviewProgress(acc, 'qian', language);
          send('chunk', { chunk, progress, length: acc.length });
        },
        onDone: async (fullText) => {
          if (!fullText.trim()) {
            await creditReservation.refund('ai_empty_output');
            send('error', { message: message(language, 'empty') });
            close();
            return;
          }

          const parsed = parseInterpretSections(fullText, 'qian', language);
          try {
            const { db } = await import('@/db');
            const { readings: table } = await import('@/db/schema');
            const { and, eq } = await import('drizzle-orm');
            await db.update(table)
              .set({ interpretation: fullText, interpretationMode: isAIEnabled() ? 'minimax' : 'mock' })
              .where(and(eq(table.id, readingId), eq(table.userId, userId)));
          } catch (error) {
            console.error('Save qian interpretation failed:', error);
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
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    },
  });
}
