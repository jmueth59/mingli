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

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  question: string;
  hexagramName: string;
  guaci: string;
  xiang?: string;
  yaoci: { position: number; text: string }[];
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

  if (!body.question?.trim() || !body.hexagramName) {
    return new Response(JSON.stringify({ error: '缺少问题或卦象' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  // 拉相关倪海厦引文 — 用卦名搜 HEAGRAMS.niInterpretation
  const hexEntry = HEXAGRAMS.find((h) => h.name === body.hexagramName);
  const nihaiQuotes: string[] = [];
  if (hexEntry?.divination) nihaiQuotes.push(hexEntry.divination);
  if (hexEntry?.niInterpretation) nihaiQuotes.push(hexEntry.niInterpretation);

  // 拉相关古籍 — 搜卦名 / 卦辞关键词
  const classics = searchClassics(body.hexagramName).slice(0, 2);
  const classicsQuotes = classics.map((c) => c.text);

  const ctx: InterpretContext = {
    question: body.question.trim().slice(0, 500),
    hexagramName: body.hexagramName,
    guaci: body.guaci,
    xiang: body.xiang,
    yaociList: body.yaoci || [],
    nihaiQuotes,
    classicsQuotes,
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
        onDone: (fullText) => {
          const parsed = parseInterpretSections(fullText);
          controller.enqueue(
            encoder.encode(
              `event: done\ndata: ${JSON.stringify({
                full: fullText,
                sections: parsed.sections,
                preview: parsed.preview,
              })}\n\n`
            )
          );
          controller.close();
        },
        onError: (e) => {
          controller.enqueue(
            encoder.encode(
              `event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`
            )
          );
          controller.close();
        },
      });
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
