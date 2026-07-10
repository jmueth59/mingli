// POST /api/dream/interpret
// 输入: { dreamText, question, readingId }
// 输出: SSE 流式 4 段式解梦

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { saveReading, getReading } from '@/lib/readings';
import { findDreamEntry } from '@/lib/dream/dream-list';
import type { DreamContext } from '@/lib/interpret/prompts';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  dreamText?: unknown;
  question?: unknown;
  readingId?: string;
  language?: string;
}

function jsonError(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return jsonError('Invalid JSON');
  }

  const dreamText = typeof body.dreamText === 'string' ? body.dreamText.trim() : '';
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 200) : '';

  if (!dreamText) {
    return jsonError('请描述你做的梦');
  }
  if (dreamText.length > 1000) {
    return jsonError('梦境描述最多 1000 字');
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  let readingId = typeof body.readingId === 'string' ? body.readingId : undefined;
  if (readingId) {
    const row = await getReading(readingId, auth.user?.id || null);
    if (!row) readingId = undefined;
  }

  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'dream',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const matched = findDreamEntry(dreamText);
  const ctx: DreamContext = {
    mode: 'dream',
    question: question || '这个梦是什么意思?',
    dreamText,
    matchedEntry: matched
      ? {
          keywords: matched.keywords,
          category: matched.category,
          meaning: matched.meaning,
          modern: matched.modern,
        }
      : null,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            mode: isAIEnabled() ? 'minimax' : 'mock',
            kind: 'dream',
            matched: matched?.keywords || null,
          })}\n\n`
        )
      );

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          const progress = getPreviewProgress(acc, 'dream');
          controller.enqueue(
            encoder.encode(
              `event: chunk\ndata: ${JSON.stringify({ chunk, progress, length: acc.length })}\n\n`
            )
          );
        },
        onDone: async (fullText) => {
          const parsed = parseInterpretSections(fullText, 'dream');
          try {
            if (readingId) {
              const { db } = await import('@/db');
              const { readings: t } = await import('@/db/schema');
              const { eq } = await import('drizzle-orm');
              await db.update(t)
                .set({ interpretation: fullText, interpretationMode: isAIEnabled() ? 'minimax' : 'mock' })
                .where(eq(t.id, readingId));
            } else {
              const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;
              const saved = await saveReading({
                userId: auth.user?.id || null,
                kind: 'dream',
                question: ctx.question,
                payload: {
                  dreamText: ctx.dreamText,
                  matched: ctx.matchedEntry,
                },
                interpretation: fullText,
                interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                ip,
                userAgent: req.headers.get('user-agent'),
              });
              readingId = saved.id;
            }
          } catch (e) {
            console.error('Save dream interpretation failed:', e);
          }
          controller.enqueue(
            encoder.encode(
              `event: done\ndata: ${JSON.stringify({
                full: fullText,
                sections: parsed.sections,
                preview: parsed.preview,
                readingId,
              })}\n\n`
            )
          );
          controller.close();
        },
        onError: async (e) => {
          await creditReservation.refund('ai_stream_error', { message: e.message });
          controller.enqueue(
            encoder.encode(
              `event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`
            )
          );
          controller.close();
        },
      }, body.language);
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
