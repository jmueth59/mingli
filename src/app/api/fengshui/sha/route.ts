// 煞气识别 API — SSE 流式输出
// POST /api/fengshui/sha
// body: { description, residentBirthYear?, question? }

import { saveReading } from '@/lib/readings';
import { calcSha } from '@/lib/fengshui/sha';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    description?: string;
    residentBirthYear?: number;
    question?: string;
    language?: string;
  };

  if (!body.description || body.description.length < 10) {
    return new Response(JSON.stringify({ error: '需要 description (至少 10 字) — 描述你的户型/周边环境' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }
  if (body.description.length > 1000) {
    return new Response(JSON.stringify({ error: 'description 不能超过 1000 字' }), {
      status: 400, headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  let shaResult;
  try {
    shaResult = calcSha({
      description: body.description,
      residentBirthYear: body.residentBirthYear,
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: '煞气识别失败: ' + String(e instanceof Error ? e.message : e) }), {
      status: 500, headers: { 'content-type': 'application/json' },
    });
  }

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-sha',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const metaPayload = JSON.stringify({ result: shaResult, aiEnabled: isAIEnabled() });
      controller.enqueue(encoder.encode(`event: meta\ndata: ${metaPayload}\n\n`));

      try {
        await callAIStream(
          {
            mode: 'fengshui-sha',
            input: {
              description: body.description!,
              residentBirthYear: body.residentBirthYear,
            },
            result: shaResult,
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
                  question: body.question || `煞气识别: ${body.description?.slice(0, 30) || ''}...`,
                  payload: {
                    mode: 'sha',
                    input: body,
                    result: shaResult,
                  },
                  interpretation: text,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                });
              } catch (e) {
                console.error('[fengshui/sha] save reading failed:', e);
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
