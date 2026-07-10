// 红线测算 API — SSE 流式输出
// POST /api/yinyuan/red
// body: { year, month, day, hour, gender, birthPlace?, relationship?, focus?, question? }
// 响应: text/event-stream
//   event: meta    { payload: RedLineResult }      — 算好的结构化数据
//   event: chunk   { chunk: "..." }                 — AI 流式文本
//   event: done    { full: "..." }                  — 完成

import { saveReading } from '@/lib/readings';
import { calcRedLine } from '@/lib/yinyuan/red';
import { callAIStream } from '@/lib/interpret/client';
import { isAIEnabled } from '@/lib/interpret/client';
import type { YinyuanInput } from '@/lib/yinyuan/types';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function jsonError(error: string, status: number) {
  return Response.json({ error }, { status });
}

function isInputError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /year|month|day|hour|minute|日期|出生时间/.test(message);
}

export async function POST(req: Request) {
  let body: Partial<YinyuanInput> & { language?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON', 400);
  }

  const year = Number(body.year);
  const month = Number(body.month);
  const day = Number(body.day);
  const hour = Number(body.hour);
  const { gender, birthPlace, relationship, focus } = body;
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 500) : undefined;

  // 1. 基础校验
  if (
    ![year, month, day, hour].every(Number.isInteger) ||
    (gender !== 'male' && gender !== 'female')
  ) {
    return jsonError('参数不完整: 需要 year/month/day/hour/gender', 400);
  }
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 11) {
    return jsonError('日期/时辰超出合理范围', 400);
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });

  // 2. 算红线 (纯结构化,无 AI)
  let redResult;
  try {
    redResult = calcRedLine({ year, month, day, hour, gender, birthPlace, relationship, focus, question });
  } catch (e) {
    return new Response(JSON.stringify({ error: '排盘失败: ' + String(e instanceof Error ? e.message : e) }), {
      status: isInputError(e) ? 400 : 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'yinyuan',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  // 3. 取登录态 (可选)
  // 4. 写 readings (匿名限流也写 — 仅占位)
  // 红线测算不需要先解读解锁流程,直接保存完整解读结果
  // v1 暂不接付费墙,所有解读免费

  // 5. 起 SSE
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // 5.1 meta 事件 — 推结构化数据
      const metaPayload = JSON.stringify({ result: redResult, aiEnabled: isAIEnabled() });
      controller.enqueue(encoder.encode(`event: meta\ndata: ${metaPayload}\n\n`));

      // 5.2 流式 AI 解读
      try {
        await callAIStream(
          {
            mode: 'yinyuan-red',
            input: { year, month, day, hour, gender, birthPlace, relationship, focus, question },
            result: redResult,
            question,
          },
          {
            onChunk: (chunk) => {
              controller.enqueue(encoder.encode(`event: chunk\ndata: ${JSON.stringify({ chunk })}\n\n`));
            },
            onDone: async (text) => {
              // 保存完整解读到 readings
              try {
                await saveReading({
                  userId: auth.user?.id || null,
                  kind: 'yinyuan',
                  question: question || `${gender === 'male' ? '男' : '女'} · ${year}-${month}-${day} · 红线测算`,
                  payload: {
                    mode: 'red',
                    input: { year, month, day, hour, gender, birthPlace, relationship, focus },
                    result: redResult,
                  },
                  interpretation: text,
                  interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                });
              } catch (e) {
                console.error('[yinyuan/red] save reading failed:', e);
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
