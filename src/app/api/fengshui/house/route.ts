// 阳宅分析 API — SSE 流式输出
// POST /api/fengshui/house
// body: { sittingMountain, moveInYear, facing?, residentBirthYear?, residentGender?, layoutDescription?, question? }
// 响应: text/event-stream
//   event: meta    { payload: HouseResult }       — 算好的飞星盘
//   event: chunk   { chunk: "..." }                  — AI 流式文本
//   event: done    { full: "..." }                   — 完成

import { saveReading } from '@/lib/readings';
import { calcHouse } from '@/lib/fengshui/house';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import type { Direction } from '@/lib/fengshui/types';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_DIRECTIONS: Direction[] = ['北', '南', '东', '西', '东南', '西南', '东北', '西北'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    sittingMountain?: Direction;
    moveInYear?: number;
    facing?: Direction;
    residentBirthYear?: number;
    residentGender?: 'male' | 'female';
    layoutDescription?: string;
    question?: string;
    language?: string;
  };

  // 1. 校验
  if (!body.sittingMountain || !VALID_DIRECTIONS.includes(body.sittingMountain)) {
    return new Response(JSON.stringify({ error: '需要 sittingMountain: 8 方位之一' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (body.facing && !VALID_DIRECTIONS.includes(body.facing)) {
    return new Response(JSON.stringify({ error: 'facing 必须是 8 方位之一' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (typeof body.moveInYear !== 'number' || body.moveInYear < 1864 || body.moveInYear > 2100) {
    return new Response(JSON.stringify({ error: '入住年份应在 1864-2100 之间' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  // 2. 算阳宅
  let houseResult;
  try {
    houseResult = calcHouse({
      sittingMountain: body.sittingMountain,
      moveInYear: body.moveInYear,
      facing: body.facing,
      residentBirthYear: body.residentBirthYear,
      residentGender: body.residentGender,
      layoutDescription: body.layoutDescription,
      question: body.question,
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: '排飞星盘失败: ' + String(e instanceof Error ? e.message : e) }), {
      status: 500, headers: { 'content-type': 'application/json' },
    });
  }

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-house',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  // 3. 取登录态
  // 4. SSE
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const metaPayload = JSON.stringify({ result: houseResult, aiEnabled: isAIEnabled() });
      controller.enqueue(encoder.encode(`event: meta\ndata: ${metaPayload}\n\n`));

      try {
        await callAIStream(
          {
            mode: 'fengshui-house',
            input: {
              sittingMountain: body.sittingMountain!,
              moveInYear: body.moveInYear!,
              facing: body.facing,
              residentBirthYear: body.residentBirthYear,
              residentGender: body.residentGender,
              layoutDescription: body.layoutDescription,
              question: body.question,
            },
            result: houseResult,
            question: body.question,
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
                  question: body.question || `${houseResult.zhaiGua} · 入住${body.moveInYear}年 · 阳宅分析`,
                  payload: {
                    mode: 'house',
                    input: body,
                    result: houseResult,
                  },
                  interpretation: text,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                });
              } catch (e) {
                console.error('[fengshui/house] save reading failed:', e);
              }
              controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ full: text })}\n\n`));
              controller.close();
            },
            onError: async (e) => {
              await creditReservation.refund('ai_stream_error', { message: e.message });
              controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`));
              controller.close();
            },
          },
          body.language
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
