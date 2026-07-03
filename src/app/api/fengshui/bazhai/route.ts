// 八宅命卦 API — SSE 流式输出
// POST /api/fengshui/bazhai
// body: { year, gender, houseFacing?, question? }
// 响应: text/event-stream
//   event: meta    { payload: BazhaiResult }      — 算好的结构化数据
//   event: chunk   { chunk: "..." }                 — AI 流式文本
//   event: done    { full: "..." }                  — 完成

import { saveReading } from '@/lib/readings';
import { calcBazhai } from '@/lib/fengshui/bazhai';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import type { BazhaiInput } from '@/lib/fengshui/types';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<BazhaiInput>;
  const { year, gender, houseFacing, question } = body;

  // 1. 基础校验
  if (typeof year !== 'number' || (gender !== 'male' && gender !== 'female')) {
    return new Response(JSON.stringify({ error: '参数不完整: 需要 year/gender' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (year < 1900 || year > 2100) {
    return new Response(JSON.stringify({ error: '年份应在 1900-2100 之间' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  // 2. 算八宅命卦 (纯查表)
  let bazhaiResult;
  try {
    bazhaiResult = calcBazhai({ year, gender, houseFacing });
  } catch (e) {
    return new Response(JSON.stringify({ error: '算命卦失败: ' + String(e instanceof Error ? e.message : e) }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-bazhai',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  // 3. 取登录态
  // 4. 起 SSE
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // 4.1 meta
      const metaPayload = JSON.stringify({ result: bazhaiResult, aiEnabled: isAIEnabled() });
      controller.enqueue(encoder.encode(`event: meta\ndata: ${metaPayload}\n\n`));

      // 4.2 流式 AI 解读
      try {
        await callAIStream(
          {
            mode: 'fengshui-bazhai',
            input: { year, gender, houseFacing, question },
            result: bazhaiResult,
            question,
          },
          {
            onChunk: (chunk) => {
              controller.enqueue(encoder.encode(`event: chunk\ndata: ${JSON.stringify({ chunk })}\n\n`));
            },
            onDone: async (text) => {
              try {
                await saveReading({
                  userId: auth.user?.id || null,
                  kind: 'fengshui',
                  question: question || `${gender === 'male' ? '男' : '女'} · ${year}年生 · 八宅命卦`,
                  payload: {
                    mode: 'bazhai',
                    input: { year, gender, houseFacing },
                    result: bazhaiResult,
                  },
                  interpretation: text,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                });
              } catch (e) {
                console.error('[fengshui/bazhai] save reading failed:', e);
              }
              controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ full: text })}\n\n`));
              controller.close();
            },
            onError: async (e) => {
              await creditReservation.refund('ai_stream_error', { message: e.message });
              controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`));
              controller.close();
            },
          }
        );
      } catch (e) {
        await creditReservation.refund('ai_stream_exception', { message: String(e) });
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: String(e) })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    },
  });
}
