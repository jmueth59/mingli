// POST /api/interpret
// 输入: { question, hexagram, yaoci }
// 输出: Server-Sent Events 流式 4 段式解读
// 没 ANTHROPIC_API_KEY 时自动 fallback mock

import { NextRequest } from 'next/server';
import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { parseInterpretSections, getPreviewProgress } from '@/lib/interpret/format';
import { HEXAGRAMS } from '@/lib/nihai/tianji';
import { searchClassics } from '@/lib/classics';
import type { InterpretContext } from '@/lib/interpret/prompts';
import { buildHexagramCorpusQueries } from '@/lib/corpus';
import { findCorpusCitations } from '@/lib/corpus/search';
import { saveReading, getReading } from '@/lib/readings';
import { requireApiUser } from '@/lib/server/security';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  question: string;
  hexagramName: string;
  guaci: string;
  xiang?: string;
  yaoci: { position: number; text: string }[];
  movingLines?: { position: number; value?: number; text: string }[];
  changedHexagramName?: string | null;
  readingId?: string;
  mode?: 'minimax' | 'mock';
  language?: string;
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

  if (
    !body.question?.trim() ||
    !body.hexagramName ||
    typeof body.guaci !== 'string' ||
    !Array.isArray(body.yaoci)
  ) {
    return new Response(JSON.stringify({ error: '缺少问题或卦象' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  // 拉相关倪海厦引文 — 用卦名搜 HEAGRAMS.niInterpretation
  const hexEntry = HEXAGRAMS.find((h) => h.name === body.hexagramName);
  const nihaiQuotes: string[] = [];
  if (hexEntry?.divination) nihaiQuotes.push(hexEntry.divination);
  if (hexEntry?.niInterpretation) nihaiQuotes.push(hexEntry.niInterpretation);

  // 拉相关古籍 — 搜卦名 / 卦辞关键词
  const classics = searchClassics(body.hexagramName).slice(0, 2);
  const classicsQuotes = classics.map((c) => c.text);
  const sourceCitations = await findCorpusCitations({
    module: 'hexagram',
    queries: buildHexagramCorpusQueries({
      question: body.question,
      hexagramName: body.hexagramName,
      guaci: body.guaci,
      changedHexagramName: body.changedHexagramName || null,
      movingLines: Array.isArray(body.movingLines) ? body.movingLines : [],
    }),
    maxResults: 5,
    maxPerSkill: 2,
    snippetChars: 200,
  });

  // 关联到 reading 记录 (如果传了 readingId) — 用 getReading 验权
  let readingId = body.readingId;
  if (readingId) {
    const row = await getReading(readingId, auth.user?.id || null);
    if (!row) readingId = undefined; // 不允许看,降级到无 ID 模式
  }

  if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'hexagram',
    readingId,
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;
  const creditReservation = entitlement.reservation;

  const ctx: InterpretContext = {
    mode: 'hexagram',
    question: body.question.trim().slice(0, 500),
    hexagramName: body.hexagramName,
    guaci: body.guaci,
    xiang: body.xiang,
    yaociList: body.yaoci || [],
    movingLines: Array.isArray(body.movingLines) ? body.movingLines : [],
    changedHexagramName: body.changedHexagramName || null,
    nihaiQuotes,
    classicsQuotes,
    sourceCitations,
  };

  // 用 ReadableStream 包 Claude 流
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // 1. 先发一个 meta 事件
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            mode: isAIEnabled() ? 'minimax' : 'mock',
            hexEntry: hexEntry
              ? { name: hexEntry.name, composition: hexEntry.composition, meaning: hexEntry.meaning }
              : null,
            corpusCitationCount: sourceCitations.length,
          })}\n\n`
        )
      );

      let acc = '';
      await callAIStream(ctx, {
        onChunk: (chunk) => {
          acc += chunk;
          // 每次推一个 chunk + 当前试读进度
          const progress = getPreviewProgress(acc);
          controller.enqueue(
            encoder.encode(
              `event: chunk\ndata: ${JSON.stringify({ chunk, progress, length: acc.length })}\n\n`
            )
          );
        },
        onDone: async (fullText) => {
          const parsed = parseInterpretSections(fullText);
          // 落库:有 readingId 就更新,没有就新建
          try {
            if (readingId) {
              const { db } = await import('@/db');
              const { readings: t } = await import('@/db/schema');
              const { eq } = await import('drizzle-orm');
              await db.update(t)
                .set({ interpretation: fullText, interpretationMode: isAIEnabled() ? 'minimax' : 'mock' })
                .where(eq(t.id, readingId));
            } else {
              // 没传 readingId 也要存(匿名+ IP 限流)
              const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;
              const saved = await saveReading({
                userId: auth.user?.id || null,
                kind: 'hexagram',
                question: body.question.trim(),
                payload: {
                  hexagramName: body.hexagramName,
                  guaci: body.guaci,
                  xiang: body.xiang,
                  yaoci: body.yaoci,
                  movingLines: body.movingLines || [],
                  changedHexagramName: body.changedHexagramName || null,
                },
                interpretation: fullText,
                interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
                ip,
                userAgent: req.headers.get('user-agent'),
              });
              readingId = saved.id;
            }
          } catch (e) {
            console.error('Save interpretation failed:', e);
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
