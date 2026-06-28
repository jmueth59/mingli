// MiniMax M3 API wrapper — OpenAI 兼容
// 流式输出,无 key 时 fallback 到 mock

import OpenAI from 'openai';
import type { InterpretContext } from './prompts';
import { buildInterpretPrompt } from './prompts';
import { mockInterpretStream, mockQianStream, mockBaziStream, mockNamingStream, mockDreamStream, mockYinyuanRedStream, mockFengshuiBazhaiStream, mockFengshuiHouseStream, mockFengshuiDateStream, mockFengshuiShaStream, mockFengshuiBaziStream } from './mock';

export interface StreamCallbacks {
  onChunk: (text: string) => void;
  onDone: (fullText: string) => void;
  onError: (e: Error) => void;
}

const BASE_URL = process.env.MINIMAX_BASE_URL || 'https://api.minimax.chat/v1';
const MODEL = process.env.MINIMAX_MODEL || 'MiniMax-M3';
const MAX_TOKENS: number = 4096;

let client: OpenAI | null = null;

function getClient(): OpenAI | null {
  if (client) return client;
  const key = process.env.MINIMAX_API_KEY;
  if (!key || key === 'mock') return null;
  client = new OpenAI({
    apiKey: key,
    baseURL: BASE_URL,
  });
  return client;
}

/** 是否启用了真 MiniMax (用于前端显示 "AI 解读" 标签的 badge) */
export function isAIEnabled(): boolean {
  return !!process.env.MINIMAX_API_KEY && process.env.MINIMAX_API_KEY !== 'mock';
}

/**
 * 流式调用 MiniMax
 * 如果没 key,自动 fallback 到 mock
 */
export async function callAIStream(
  ctx: InterpretContext,
  cb: StreamCallbacks
): Promise<void> {
  const c = getClient();
  if (!c) {
    let acc = '';
    try {
      let stream;
      if (ctx.mode === 'qian') stream = mockQianStream(ctx);
      else if (ctx.mode === 'bazi') stream = mockBaziStream(ctx);
      else if (ctx.mode === 'naming') stream = mockNamingStream(ctx);
      else if (ctx.mode === 'dream') stream = mockDreamStream(ctx);
      else if (ctx.mode === 'yinyuan-red') stream = mockYinyuanRedStream(ctx);
      else if (ctx.mode === 'fengshui-bazhai') stream = mockFengshuiBazhaiStream(ctx);
      else if (ctx.mode === 'fengshui-house') stream = mockFengshuiHouseStream(ctx);
      else if (ctx.mode === 'fengshui-date') stream = mockFengshuiDateStream(ctx);
      else if (ctx.mode === 'fengshui-sha') stream = mockFengshuiShaStream(ctx);
      else if (ctx.mode === 'fengshui-bazi') stream = mockFengshuiBaziStream(ctx);
      else stream = mockInterpretStream(ctx as any);
      for await (const chunk of stream) {
        acc += chunk;
        cb.onChunk(chunk);
      }
      cb.onDone(acc);
    } catch (e) {
      cb.onError(e instanceof Error ? e : new Error(String(e)));
    }
    return;
  }

  const { system, user } = buildInterpretPrompt(ctx);
  let acc = '';
  try {
    const stream = await c.chat.completions.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      stream: true,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });

    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        acc += delta;
        cb.onChunk(delta);
      }
    }
    cb.onDone(acc);
  } catch (e) {
    cb.onError(e instanceof Error ? e : new Error(String(e)));
  }
}

/** 非流式完整调用 (用于测试 + 离线生成 sample) */
export async function callAI(ctx: InterpretContext): Promise<string> {
  return new Promise((resolve, reject) => {
    callAIStream(ctx, {
      onChunk: () => {},
      onDone: (text) => resolve(text),
      onError: (e) => reject(e),
    });
  });
}
