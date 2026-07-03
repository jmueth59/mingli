// POST /api/qian/interpret
// 输入: { question, qian, readingId }
// 输出: SSE 流式 4 段式解签

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { saveReading, getReading } from '@/lib/readings';
import type { QianContext } from '@/lib/interpret/prompts';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface QianData {
  id: number;
  number: string;
  category: string;
  title: string;
  poem: string;
  element: string;
  scenarios: string[];
}

interface RequestBody {
  question: string;
  qian: QianData;
  readingId?: string;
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

  if (!body.question?.trim() || !body.qian) {
    return new Response(JSON.stringify({ error: '缺少问题或签' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  // 验权 reading
  let readingId = body.readingId;
  if (readingId) {
    const row = await getReading(readingId, auth.user?.id || null);
    if (!row) readingId = undefined;
  }

  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'qian',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const ctx: QianContext = {
    mode: 'qian',
    question: body.question.trim().slice(0, 500),
    qianNumber: body.qian.number,
    qianCategory: body.qian.category,
    qianTitle: body.qian.title,
    qianPoem: body.qian.poem,
    qianElement: body.qian.element,
    scenarios: body.qian.scenarios || [],
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            mode: isAIEnabled() ? 'minimax' : 'mock',
            kind: 'qian',
          })}\n\n`
        )
      );

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          const progress = getPreviewProgress(acc, 'qian');
          controller.enqueue(
            encoder.encode(
              `event: chunk\ndata: ${JSON.stringify({ chunk, progress, length: acc.length })}\n\n`
            )
          );
        },
        onDone: async (fullText) => {
          const parsed = parseInterpretSections(fullText, 'qian');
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
                kind: 'qian',
                question: body.question.trim(),
                payload: {
                  qianNumber: ctx.qianNumber,
                  qianCategory: ctx.qianCategory,
                  qianTitle: ctx.qianTitle,
                  qianPoem: ctx.qianPoem,
                  element: ctx.qianElement,
                  scenarios: ctx.scenarios,
                },
                interpretation: fullText,
                interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                ip,
                userAgent: req.headers.get('user-agent'),
              });
              readingId = saved.id;
            }
          } catch (e) {
            console.error('Save qian interpretation failed:', e);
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
