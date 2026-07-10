// 择日 API — SSE 流式输出
// POST /api/fengshui/date
// body: { eventType, startDate, endDate, gender?, birthYear?, question? }

import { saveReading } from '@/lib/readings';
import { calcDate, type EventType } from '@/lib/fengshui/date';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_EVENTS: EventType[] = ['moveIn', 'open', 'marry', 'renovate'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    eventType?: EventType;
    startDate?: string;
    endDate?: string;
    gender?: 'male' | 'female';
    birthYear?: number;
    question?: string;
    language?: string;
  };

  if (!body.eventType || !VALID_EVENTS.includes(body.eventType)) {
    return new Response(JSON.stringify({ error: 'eventType 必须是 moveIn/open/marry/renovate' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (!body.startDate || !body.endDate || !/^\d{4}-\d{2}-\d{2}$/.test(body.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(body.endDate)) {
    return new Response(JSON.stringify({ error: 'startDate/endDate 必须是 YYYY-MM-DD 格式' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (new Date(body.endDate) < new Date(body.startDate)) {
    return new Response(JSON.stringify({ error: 'endDate 必须 >= startDate' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  let dateResult;
  try {
    dateResult = calcDate({
      eventType: body.eventType,
      startDate: body.startDate,
      endDate: body.endDate,
      gender: body.gender,
      birthYear: body.birthYear,
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: '择日计算失败: ' + String(e instanceof Error ? e.message : e) }), {
      status: 500, headers: { 'content-type': 'application/json' },
    });
  }

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-date',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const metaPayload = JSON.stringify({ result: dateResult, aiEnabled: isAIEnabled() });
      controller.enqueue(encoder.encode(`event: meta\ndata: ${metaPayload}\n\n`));

      try {
        await callAIStream(
          {
            mode: 'fengshui-date',
            input: {
              eventType: body.eventType!,
              startDate: body.startDate!,
              endDate: body.endDate!,
              gender: body.gender,
              birthYear: body.birthYear,
            },
            result: dateResult,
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
                  question: body.question || `择日: ${body.eventType} · ${body.startDate} 至 ${body.endDate}`,
                  payload: {
                    mode: 'date',
                    input: body,
                    result: dateResult,
                  },
                  interpretation: text,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                });
              } catch (e) {
                console.error('[fengshui/date] save reading failed:', e);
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
