// MiniMax M3 API wrapper - OpenAI compatible
// Stream real API when available. Mock mode is explicit so failed paid calls can refund credits.

import OpenAI from 'openai';
import type { InterpretContext } from './prompts';
import { buildInterpretPrompt } from './prompts';
import { mockInterpretStream, mockQianStream, mockBaziStream, mockNamingStream, mockDreamStream, mockYinyuanRedStream, mockFengshuiBazhaiStream, mockFengshuiHouseStream, mockFengshuiDateStream, mockFengshuiShaStream, mockFengshuiBaziStream, mockFengshuiFlyingStarStream } from './mock';
import { createAiOutputStreamSanitizer } from './sanitize';

export interface StreamCallbacks {
  onChunk: (text: string) => void | Promise<void>;
  onDone: (fullText: string) => void | Promise<void>;
  onError: (e: Error) => void | Promise<void>;
}

const DEFAULT_BASE_URL = 'https://api.minimaxi.com/v1';
const MODEL = process.env.MINIMAX_MODEL || 'MiniMax-M3';
const MAX_TOKENS: number = 4096;

let client: OpenAI | null = null;

function normalizeBaseURL(raw: string | undefined): string {
  const base = (raw || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  return base.endsWith('/v1') ? base : `${base}/v1`;
}

function getClient(): OpenAI | null {
  if (client) return client;
  const key = process.env.MINIMAX_API_KEY;
  if (!key || key === 'mock') return null;
  client = new OpenAI({
    apiKey: key,
    baseURL: normalizeBaseURL(process.env.MINIMAX_BASE_URL),
  });
  return client;
}

/** 是否启用了真 MiniMax (用于前端显示 "AI 解读" 标签的 badge) */
export function isAIEnabled(): boolean {
  return !!process.env.MINIMAX_API_KEY && process.env.MINIMAX_API_KEY !== 'mock';
}

function isExplicitMockMode(): boolean {
  return process.env.MINIMAX_API_KEY === 'mock';
}

function throwIfAborted(signal?: AbortSignal) {
  if (!signal?.aborted) return;
  const error = new Error('AI request aborted');
  error.name = 'AbortError';
  throw error;
}

async function runMockStream(ctx: InterpretContext, cb: StreamCallbacks, language?: string, signal?: AbortSignal): Promise<void> {
  let acc = '';
  try {
    throwIfAborted(signal);
    let stream;
    if (ctx.mode === 'qian') stream = mockQianStream(ctx, language);
    else if (ctx.mode === 'bazi') stream = mockBaziStream(ctx, language);
    else if (ctx.mode === 'naming') stream = mockNamingStream(ctx, language);
    else if (ctx.mode === 'dream') stream = mockDreamStream(ctx, language);
    else if (ctx.mode === 'yinyuan-red') stream = mockYinyuanRedStream(ctx, language);
    else if (ctx.mode === 'fengshui-bazhai') stream = mockFengshuiBazhaiStream(ctx, language);
    else if (ctx.mode === 'fengshui-house') stream = mockFengshuiHouseStream(ctx, language);
    else if (ctx.mode === 'fengshui-date') stream = mockFengshuiDateStream(ctx, language);
    else if (ctx.mode === 'fengshui-sha') stream = mockFengshuiShaStream(ctx, language);
    else if (ctx.mode === 'fengshui-bazi') stream = mockFengshuiBaziStream(ctx, language);
    else if (ctx.mode === 'fengshui-flying-star') stream = mockFengshuiFlyingStarStream(ctx, language);
    else stream = mockInterpretStream(ctx as any, language);
    for await (const chunk of stream) {
      throwIfAborted(signal);
      acc += chunk;
      await cb.onChunk(chunk);
    }
    throwIfAborted(signal);
    await cb.onDone(acc);
  } catch (e) {
    await cb.onError(e instanceof Error ? e : new Error(String(e)));
  }
}

/**
 * 流式调用 MiniMax
 * 只有显式 MINIMAX_API_KEY=mock 时才使用 mock。
 * 真实 API 失败必须透出错误, 由路由层处理 credit refund。
 */
export async function callAIStream(
  ctx: InterpretContext,
  cb: StreamCallbacks,
  language?: string,
  signal?: AbortSignal
): Promise<void> {
  const c = getClient();
  if (!c) {
    if (isExplicitMockMode()) {
      await runMockStream(ctx, cb, language, signal);
      return;
    }
    await cb.onError(new Error('AI 解读服务暂不可用，请稍后再试'));
    return;
  }

  const { system, user } = buildInterpretPrompt(ctx, language);
  const sanitizer = createAiOutputStreamSanitizer();
  try {
    throwIfAborted(signal);
    const stream = await c.chat.completions.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      stream: true,
      reasoning_split: true,
      thinking: { type: 'adaptive' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    } as any, signal ? { signal } : undefined) as unknown as AsyncIterable<{
      choices?: Array<{ delta?: { content?: string | null; reasoning?: string | null } }>;
      reasoning?: string | null;
    }>;

    for await (const chunk of stream) {
      throwIfAborted(signal);
      // thinking (M3 + reasoning_split=true) 单独缓冲, 不发给前端
      const reasoningDelta = chunk.choices?.[0]?.delta?.reasoning
        ?? (chunk as any).reasoning
        ?? null;
      if (reasoningDelta) sanitizer.pushThinking(reasoningDelta);
      // content 正常缓冲
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        const cleanDelta = sanitizer.push(delta);
        if (cleanDelta) await cb.onChunk(cleanDelta);
      }
    }
    throwIfAborted(signal);
    const final = sanitizer.finish();
    if (final.delta) await cb.onChunk(final.delta);
    await cb.onDone(final.full);
  } catch (e) {
    console.error('[MiniMax] stream failed:', e);
    await cb.onError(e instanceof Error ? e : new Error(String(e)));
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
