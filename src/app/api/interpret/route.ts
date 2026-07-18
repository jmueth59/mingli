// POST /api/interpret
// 输入: { readingId, language }
// 输出: Server-Sent Events 流式 4 段式解读
// 服务端从用户自己的起卦存档重建确定性事实，浏览器不得提交派生卦象。

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import type { InterpretContext } from '@/lib/interpret/prompts';
import { buildHexagramCorpusQueries } from '@/lib/corpus';
import { findCorpusCitations } from '@/lib/corpus/search';
import { getReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { restoreHexagramReadingSnapshot } from '@/lib/zhouyi/reading';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  readingId?: unknown;
  language?: unknown;
}

function streamErrorMessage(language: string, type: 'empty' | 'aborted' | 'failed') {
  if (language === 'en') {
    if (type === 'empty') return 'The AI returned no displayable content. Please try again.';
    if (type === 'aborted') return 'The AI reading was cancelled. Please try again.';
    return 'The AI reading failed. Please try again later.';
  }
  if (language === 'zh-TW') {
    if (type === 'empty') return 'AI 未返回可顯示內容，請重試。';
    if (type === 'aborted') return 'AI 解讀已取消，請重試。';
    return 'AI 解讀失敗，請稍後重試。';
  }
  if (type === 'empty') return 'AI 未返回可显示内容，请重试。';
  if (type === 'aborted') return 'AI 解读已取消，请重试。';
  return 'AI 解读失败，请稍后重试。';
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const readingId = typeof body.readingId === 'string' ? body.readingId.trim() : '';
  if (!readingId) {
    return new Response(JSON.stringify({ error: '缺少起卦记录' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }
  const language = body.language === 'en' || body.language === 'zh-TW' ? body.language : 'zh-CN';

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });
  const userId = auth.user.id;

  const row = await getReading(readingId, userId);
  if (!row || row.kind !== 'hexagram') {
    return Response.json({ error: '起卦记录不存在或无权访问' }, { status: 404 });
  }

  let reading;
  try {
    reading = restoreHexagramReadingSnapshot(row.payload, row.question);
  } catch (error) {
    console.error('Invalid stored hexagram reading:', error);
    return Response.json({ error: '起卦记录校验失败，请重新起卦' }, { status: 422 });
  }

  const sourceCitations = await findCorpusCitations({
    module: 'hexagram',
    queries: buildHexagramCorpusQueries({
      question: reading.question,
      hexagramName: reading.name,
      guaci: reading.guaci || '',
      changedHexagramName: reading.changedHexagram?.name || null,
      movingLines: reading.movingLines,
    }),
    maxResults: 5,
    maxPerSkill: 2,
    snippetChars: 200,
  });

  const entitlement = await reserveAiEntitlement({
    userId,
    feature: 'hexagram',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const ctx: InterpretContext = {
    mode: 'hexagram',
    question: reading.question,
    hexagramName: reading.name,
    upperTrigramName: reading.upperName,
    lowerTrigramName: reading.lowerName,
    guaci: reading.guaci || '',
    xiang: reading.xiang || undefined,
    lineValues: reading.lines.map((line) => line.value),
    yaociList: reading.yaoci,
    movingLines: reading.movingLines,
    changedHexagram: reading.changedHexagram
      ? {
          name: reading.changedHexagram.name,
          upperTrigramName: reading.changedHexagram.upperName,
          lowerTrigramName: reading.changedHexagram.lowerName,
          guaci: reading.changedHexagram.guaci,
        }
      : null,
    sourceCitations,
  };

  // 用 ReadableStream 输出 AI 解读流。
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

      // 1. 先发一个 meta 事件
      send('meta', {
        mode: isAIEnabled() ? 'minimax' : 'mock',
        hexagram: { name: reading.name, sequence: reading.sequence },
        corpusCitationCount: sourceCitations.length,
      });

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          // 每次推一个 chunk + 当前试读进度
          const progress = getPreviewProgress(acc, 'hexagram', language);
          send('chunk', { chunk, progress, length: acc.length });
        },
        onDone: async (fullText) => {
          if (!fullText.trim()) {
            await creditReservation.refund('ai_empty_output');
            send('error', { message: streamErrorMessage(language, 'empty') });
            close();
            return;
          }
          const parsed = parseInterpretSections(fullText, 'hexagram', language);
          try {
            const { db } = await import('@/db');
            const { readings: t } = await import('@/db/schema');
            const { and, eq } = await import('drizzle-orm');
            await db.update(t)
              .set({ interpretation: fullText, interpretationMode: isAIEnabled() ? 'minimax' : 'mock' })
              .where(and(eq(t.id, readingId), eq(t.userId, userId)));
          } catch (e) {
            console.error('Save interpretation failed:', e);
          }
          send('done', {
            full: fullText,
            sections: parsed.sections,
            preview: parsed.preview,
            readingId,
          });
          close();
        },
        onError: async (e) => {
          await creditReservation.refund('ai_stream_error', { message: e.message });
          send('error', { message: streamErrorMessage(language, e.name === 'AbortError' ? 'aborted' : 'failed') });
          close();
        },
      }, language, req.signal);
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      'connection': 'keep-alive',
    },
  });
}
