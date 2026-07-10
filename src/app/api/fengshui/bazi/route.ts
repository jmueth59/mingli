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

function jsonError(error: string, status = 400) {
  return Response.json({ error }, { status });
}

function toFiniteInteger(value: unknown): number | null {
  const number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(number) && Number.isInteger(number) ? number : null;
}

export async function POST(req: Request) {
  let body: {
    gender?: 'male' | 'female';
    year?: unknown;
    month?: unknown;
    day?: unknown;
    hour?: unknown;
    question?: string;
    language?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return jsonError('Invalid JSON body');
  }

  const year = toFiniteInteger(body.year);
  const month = toFiniteInteger(body.month);
  const day = toFiniteInteger(body.day);
  const hour = toFiniteInteger(body.hour);
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 500) : undefined;

  if (year === null || month === null || day === null || hour === null || !body.gender) {
    return jsonError('缺少必填字段 (year/month/day/hour/gender)');
  }
  if (body.gender !== 'male' && body.gender !== 'female') {
    return jsonError('gender 必须是 male 或 female');
  }
  if (hour < 0 || hour > 11) {
    return jsonError('hour 必须是 0-11 的时辰支');
  }
  if (year < 1900 || year > 2100) {
    return jsonError('year 必须在 1900-2100 之间');
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  let result;
  try {
    result = calcBaziFengshui({
      gender: body.gender,
      year,
      month,
      day,
      hour,
    });
  } catch (e) {
    return jsonError('八字配合风水计算失败: ' + String(e instanceof Error ? e.message : e), isInputError(e) ? 400 : 500);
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
              year,
              month,
              day,
              hour,
              question,
            },
            result,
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
                  question: question || `八字配合风水 · ${body.gender === 'male' ? '男' : '女'} · ${year}-${month}-${day}`,
                  payload: {
                    mode: 'bazi',
                    input: { gender: body.gender, year, month, day, hour, question },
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
