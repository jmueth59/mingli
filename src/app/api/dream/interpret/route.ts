// POST /api/dream/interpret
// 输入: { dreamText, question, readingId }
// 输出: SSE 流式 4 段式解梦

import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { saveReading, getReading } from '@/lib/readings';
import { getUserBySession } from '@/lib/auth';
import { findDreamEntry } from '@/lib/dream/dream-list';
import type { DreamContext } from '@/lib/interpret/prompts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  dreamText: string;
  question: string;
  readingId?: string;
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try { body = await req.json(); } catch { return new Response('{"error":"Invalid JSON"}', { status: 400, headers: { 'content-type': 'application/json' } }); }

  if (!body.dreamText?.trim()) {
    return new Response('{"error":"请描述你做的梦"}', { status: 400, headers: { 'content-type': 'application/json' } });
  }

  let readingId = body.readingId;
  if (readingId) {
    const cookieStore0 = await cookies();
    const sid0 = cookieStore0.get('mingli_session')?.value;
    const user0 = sid0 ? await getUserBySession(sid0) : null;
    const row = await getReading(readingId, user0?.id || null);
    if (!row) readingId = undefined;
  }

  const matched = findDreamEntry(body.dreamText);
  const ctx: DreamContext = {
    mode: 'dream',
    question: body.question?.trim() || '这个梦是什么意思?',
    dreamText: body.dreamText,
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
              const cookieStore1 = await cookies();
              const sid1 = cookieStore1.get('mingli_session')?.value;
              const user1 = sid1 ? await getUserBySession(sid1) : null;
              const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;
              const saved = await saveReading({
                userId: user1?.id || null,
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
        onError: (e) => {
          controller.enqueue(
            encoder.encode(
              `event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`
            )
          );
          controller.close();
        },
      });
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
