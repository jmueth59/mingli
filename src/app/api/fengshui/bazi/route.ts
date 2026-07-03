// 八字配合风水 API — SSE 流式输出
// POST /api/fengshui/bazi
// body: { gender, year, month, day, hour, question? }

import { saveReading } from '@/lib/readings';
import { calcBaziFengshui } from '@/lib/fengshui/bazi';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isInputError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /year|month|day|hour|minute|日期|出生时间/.test(message);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    gender?: 'male' | 'female';
    year?: number;
    month?: number;
    day?: number;
    hour?: number;
    question?: string;
  };

  if (!body.year || !body.month || !body.day || body.hour === undefined || !body.gender) {
    return new Response(JSON.stringify({ error: '缺少必填字段 (year/month/day/hour/gender)' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (body.gender !== 'male' && body.gender !== 'female') {
    return new Response(JSON.stringify({ error: 'gender 必须是 male 或 female' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (body.hour < 0 || body.hour > 11) {
    return new Response(JSON.stringify({ error: 'hour 必须是 0-11 的时辰支' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (body.year < 1900 || body.year > 2100) {
    return new Response(JSON.stringify({ error: 'year 必须在 1900-2100 之间' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  let result;
  try {
    result = calcBaziFengshui({
      gender: body.gender,
      year: body.year,
      month: body.month,
      day: body.day,
      hour: body.hour,
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: '八字配合风水计算失败: ' + String(e instanceof Error ? e.message : e) }), {
      status: isInputError(e) ? 400 : 500, headers: { 'content-type': 'application/json' },
    });
  }

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-bazi',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const metaPayload = JSON.stringify({ result, aiEnabled: isAIEnabled() });
      controller.enqueue(encoder.encode(`event: meta\ndata: ${metaPayload}\n\n`));

      try {
        await callAIStream(
          {
            mode: 'fengshui-bazi',
            input: {
              gender: body.gender!,
              year: body.year!,
              month: body.month!,
              day: body.day!,
              hour: body.hour!,
              question: body.question,
            },
            result,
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
                  question: body.question || `八字配合风水 · ${body.gender === 'male' ? '男' : '女'} · ${body.year}-${body.month}-${body.day}`,
                  payload: {
                    mode: 'bazi',
                    input: body,
                    result,
                  },
                  interpretation: text,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                });
              } catch (e) {
                console.error('[fengshui/bazi] save reading failed:', e);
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
