import { callAIStream, isAIEnabled } from '@/lib/interpret/client';
import { getPreviewProgress, parseInterpretSections, type Mode } from '@/lib/interpret/format';
import type { InterpretContext } from '@/lib/interpret/prompts';
import type { AiCreditReservation } from '@/lib/payment/entitlements';
import { saveReading } from '@/lib/readings';

export type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';

export function normalizeFengshuiLanguage(value: unknown): SupportedLanguage {
  return value === 'en' || value === 'zh-TW' ? value : 'zh-CN';
}

type MessageKey = 'login' | 'invalid' | 'questionTooLong' | 'empty' | 'aborted' | 'failed';

export function fengshuiMessage(language: SupportedLanguage, key: MessageKey): string {
  if (language === 'en') {
    if (key === 'login') return 'Please register or sign in first.';
    if (key === 'invalid') return 'Check the submitted fields and try again.';
    if (key === 'questionTooLong') return 'The question must be 200 characters or fewer.';
    if (key === 'empty') return 'The AI returned no displayable content. Please try again.';
    if (key === 'aborted') return 'The analysis was cancelled. Please try again.';
    return 'The analysis failed. Please try again later.';
  }
  if (language === 'zh-TW') {
    if (key === 'login') return '請先註冊或登入。';
    if (key === 'invalid') return '請檢查輸入資料後重試。';
    if (key === 'questionTooLong') return '問題不能超過 200 字。';
    if (key === 'empty') return 'AI 未返回可顯示內容，請重試。';
    if (key === 'aborted') return '分析已取消，請重試。';
    return '分析失敗，請稍後重試。';
  }
  if (key === 'login') return '请先注册或登录。';
  if (key === 'invalid') return '请检查输入数据后重试。';
  if (key === 'questionTooLong') return '问题不能超过 200 字。';
  if (key === 'empty') return 'AI 未返回可显示内容，请重试。';
  if (key === 'aborted') return '分析已取消，请重试。';
  return '分析失败，请稍后重试。';
}

export function questionFrom(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function createFengshuiStreamResponse(input: {
  request: Request;
  language: SupportedLanguage;
  userId: string;
  feature: string;
  mode: Extract<Mode, `fengshui-${string}`>;
  readingMode: 'bazhai' | 'house' | 'date' | 'sha' | 'bazi' | 'flying-star';
  context: Extract<InterpretContext, { mode: `fengshui-${string}` }>;
  requestInput: object;
  result: object;
  question: string;
  fallbackQuestion: string;
  reservation: AiCreditReservation;
}): Promise<Response> {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: Record<string, unknown>) => {
        if (closed) return false;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
          return true;
        } catch {
          closed = true;
          return false;
        }
      };
      const close = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // The browser may have already cancelled the response body.
        }
      };

      send('meta', { result: input.result, aiEnabled: isAIEnabled(), method: (input.result as { method?: unknown }).method });
      let accumulated = '';
      try {
        await callAIStream(input.context, {
          onChunk: (chunk) => {
            accumulated += chunk;
            send('chunk', {
              chunk,
              progress: getPreviewProgress(accumulated, input.mode, input.language),
              length: accumulated.length,
            });
          },
          onDone: async (fullText) => {
            if (!fullText.trim()) {
              await input.reservation.refund('ai_empty_output');
              send('error', { message: fengshuiMessage(input.language, 'empty') });
              close();
              return;
            }

            const parsed = parseInterpretSections(fullText, input.mode, input.language);
            let readingId: string | null = null;
            try {
              const reading = await saveReading({
                userId: input.userId,
                kind: 'fengshui',
                question: input.question || input.fallbackQuestion,
                payload: {
                  mode: input.readingMode,
                  input: input.requestInput,
                  result: input.result,
                },
                interpretation: fullText,
                interpretationMode: isAIEnabled() ? 'minimax' : 'mock',
              });
              readingId = reading.id;
            } catch (error) {
              console.error(`[${input.feature}] save reading failed:`, error);
            }
            send('done', {
              full: fullText,
              sections: parsed.sections,
              preview: parsed.preview,
              readingId,
            });
            close();
          },
          onError: async (error) => {
            await input.reservation.refund('ai_stream_error', { message: error.message });
            send('error', {
              message: fengshuiMessage(input.language, error.name === 'AbortError' ? 'aborted' : 'failed'),
            });
            close();
          },
        }, input.language, input.request.signal);
      } catch (error) {
        await input.reservation.refund('ai_stream_exception', { message: String(error) });
        send('error', { message: fengshuiMessage(input.language, 'failed') });
        close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    },
  });
}
