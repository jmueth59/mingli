// POST /api/bazi/interpret
// 输入: { question, bazi, gender, readingId }
// 输出: SSE 流式 4 段式八字解读

import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { saveReading, getReading } from '@/lib/readings';
import { getUserBySession } from '@/lib/auth';
import type { BaziContext } from '@/lib/interpret/prompts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: any;
  try { body = await req.json(); } catch { return new Response('{"error":"Invalid JSON"}', { status: 400, headers: { 'content-type': 'application/json' } }); }

  if (!body.question?.trim() && !body.bazi) {
    return new Response('{"error":"缺少八字信息"}', { status: 400, headers: { 'content-type': 'application/json' } });
  }

  let readingId = body.readingId;
  if (readingId) {
    const cookieStore0 = await cookies();
    const sid0 = cookieStore0.get('mingli_session')?.value;
    const user0 = sid0 ? await getUserBySession(sid0) : null;
    const row = await getReading(readingId, user0?.id || null);
    if (!row) readingId = undefined;
  }

  const b = body.bazi;
  const ctx: BaziContext = {
    mode: 'bazi',
    question: (body.question || '').trim().slice(0, 500) || '请分析我的四柱命盘',
    year: b.solar?.year || 0,
    month: b.solar?.month || 0,
    day: b.solar?.day || 0,
    hour: b.solar?.hour || 0,
    gender: body.gender || 'male',
    fourPillars: b.fourPillars,
    dayMaster: b.dayMaster,
    dayMasterElement: b.dayMasterElement,
    strongWeak: b.strongWeak,
    useGod: b.useGod,
    likeGod: b.likeGod,
    avoidGod: b.avoidGod,
    currentYear: b.currentYear,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            mode: isAIEnabled() ? 'minimax' : 'mock',
            kind: 'bazi',
          })}\n\n`
        )
      );

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          const progress = getPreviewProgress(acc, 'bazi');
          controller.enqueue(
            encoder.encode(
              `event: chunk\ndata: ${JSON.stringify({ chunk, progress, length: acc.length })}\n\n`
            )
          );
        },
        onDone: async (fullText) => {
          const parsed = parseInterpretSections(fullText, 'bazi');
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
                kind: 'bazi',
                question: ctx.question,
                payload: body.bazi,
                interpretation: fullText,
                interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                ip,
                userAgent: req.headers.get('user-agent'),
              });
              readingId = saved.id;
            }
          } catch (e) {
            console.error('Save bazi interpretation failed:', e);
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
