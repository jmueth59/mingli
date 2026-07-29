// POST /api/bazi/interpret
// 输入: { question, bazi, gender, readingId }
// 输出: SSE 流式 4 段式八字解读

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { saveReading, getReading } from '@/lib/readings';
import type { BaziContext } from '@/lib/interpret/prompts';
import { buildBaziCorpusQueries } from '@/lib/corpus';
import { findCorpusCitations } from '@/lib/corpus/search';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: any;
  try { body = await req.json(); } catch { return new Response('{"error":"Invalid JSON"}', { status: 400, headers: { 'content-type': 'application/json' } }); }

  if (!body.bazi) {
    return new Response('{"error":"缺少八字信息"}', { status: 400, headers: { 'content-type': 'application/json' } });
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
    feature: 'bazi',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const b = body.bazi;
  const language = body.language === 'en' || body.language === 'zh-TW' ? body.language : 'zh-CN';
  const defaultQuestion = language === 'en'
    ? 'Please review my Four Pillars chart.'
    : language === 'zh-TW'
      ? '請分析我的四柱命盤'
      : '请分析我的四柱命盘';
  const question = (body.question || '').trim().slice(0, 500) || defaultQuestion;
  const sourceCitations = await findCorpusCitations({
    module: 'bazi',
    queries: buildBaziCorpusQueries({
      question,
      fourPillars: b.fourPillars,
      dayMaster: b.dayMaster,
      dayMasterElement: b.dayMasterElement,
      strongWeak: b.strongWeak,
      useGod: b.useGod,
      likeGod: b.likeGod,
      avoidGod: b.avoidGod,
    }),
    maxResults: 5,
    maxPerSkill: 2,
    snippetChars: 200,
  });
  const ctx: BaziContext = {
    mode: 'bazi',
    question,
    year: b.solar?.year || 0,
    month: b.solar?.month || 0,
    day: b.solar?.day || 0,
    hour: b.solar?.hour || 0,
    minute: b.solar?.minute || 0,
    gender: body.gender || 'male',
    fourPillars: b.fourPillars,
    dayMaster: b.dayMaster,
    dayMasterElement: b.dayMasterElement,
    strongWeak: b.strongWeak,
    useGod: b.useGod,
    likeGod: b.likeGod,
    avoidGod: b.avoidGod,
    currentYear: b.currentYear,
    inputSolar: b.inputSolar,
    sourceCitations,
    timeAdjustment: b.timeAdjustment,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            mode: isAIEnabled() ? 'minimax' : 'mock',
            kind: 'bazi',
            corpusCitationCount: sourceCitations.length,
          })}\n\n`
        )
      );

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          const progress = getPreviewProgress(acc, 'bazi', language);
          controller.enqueue(
            encoder.encode(
              `event: chunk\ndata: ${JSON.stringify({ chunk, progress, length: acc.length })}\n\n`
            )
          );
        },
        onDone: async (fullText) => {
          const parsed = parseInterpretSections(fullText, 'bazi', language);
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
        onError: async (e) => {
          await creditReservation.refund('ai_stream_error', { message: e.message });
          controller.enqueue(
            encoder.encode(
              `event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`
            )
          );
          controller.close();
        },
      }, language);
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
