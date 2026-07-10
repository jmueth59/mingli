// POST /api/naming/interpret
// 输入: { question, surname, birthInfo, dayMaster, useGod, candidates, readingId }
// 输出: SSE 流式 4 段式起名解读

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { saveReading, getReading } from '@/lib/readings';
import type { NamingContext } from '@/lib/interpret/prompts';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function jsonError(error: string, status: number) {
  return Response.json({ error }, { status });
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidCandidate(candidate: any): boolean {
  const wuge = candidate?.wuge;
  return (
    typeof candidate?.name === 'string' &&
    candidate.name.length > 0 &&
    typeof candidate?.pinyin === 'string' &&
    typeof candidate?.meaning === 'string' &&
    wuge &&
    isFiniteNumber(wuge.tianGe) &&
    isFiniteNumber(wuge.renGe) &&
    isFiniteNumber(wuge.diGe) &&
    isFiniteNumber(wuge.waiGe) &&
    isFiniteNumber(wuge.zongGe) &&
    typeof wuge.sancai === 'string'
  );
}

function isOptionalFiniteNumber(value: unknown): boolean {
  return value === undefined || value === null || isFiniteNumber(value);
}

export async function POST(req: NextRequest) {
  let body: any;
  try { body = await req.json(); } catch { return jsonError('Invalid JSON', 400); }

  const surname = String(body.surname ?? '').trim();
  const candidates = Array.isArray(body.candidates) ? body.candidates : [];
  const birthInfo = body.birthInfo ?? {};
  if (
    !surname ||
    surname.length > 4 ||
    candidates.length === 0 ||
    candidates.length > 10 ||
    !candidates.every(isValidCandidate)
  ) {
    return jsonError('缺少姓氏或候选名字', 400);
  }
  if (
    !isFiniteNumber(birthInfo.year) ||
    !isFiniteNumber(birthInfo.month) ||
    !isFiniteNumber(birthInfo.day) ||
    !isFiniteNumber(birthInfo.hour) ||
    !isOptionalFiniteNumber(birthInfo.minute) ||
    !isOptionalFiniteNumber(birthInfo.longitude) ||
    !isOptionalFiniteNumber(birthInfo.standardMeridian) ||
    typeof body.dayMaster !== 'string' ||
    typeof body.useGod !== 'string'
  ) {
    return jsonError('缺少出生或命盘信息', 400);
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  let readingId = body.readingId;
  if (readingId) {
    const row = await getReading(readingId, auth.user?.id || null);
    if (!row) readingId = undefined;
  }

  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'naming',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const ctx: NamingContext = {
    mode: 'naming',
    question: String(body.question ?? '').trim().slice(0, 500) || '请从候选中点评并给建议',
    surname,
    birthInfo,
    inputSolar: body.inputSolar,
    solar: body.solar,
    timeAdjustment: body.timeAdjustment,
    dayMaster: body.dayMaster,
    useGod: body.useGod,
    candidates,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            mode: isAIEnabled() ? 'minimax' : 'mock',
            kind: 'naming',
          })}\n\n`
        )
      );

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          const progress = getPreviewProgress(acc, 'naming');
          controller.enqueue(
            encoder.encode(
              `event: chunk\ndata: ${JSON.stringify({ chunk, progress, length: acc.length })}\n\n`
            )
          );
        },
        onDone: async (fullText) => {
          const parsed = parseInterpretSections(fullText, 'naming');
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
                kind: 'naming',
                question: ctx.question,
                payload: { ...ctx, candidates: ctx.candidates },
                interpretation: fullText,
                interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                ip,
                userAgent: req.headers.get('user-agent'),
              });
              readingId = saved.id;
            }
          } catch (e) {
            console.error('Save naming interpretation failed:', e);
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
