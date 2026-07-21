export function localText(lang: string, simplified: string, traditional: string, english: string) {
  return lang === 'en' ? english : lang === 'zh-TW' ? traditional : simplified;
}

interface FengshuiStreamOptions<T> {
  url: string;
  body: Record<string, unknown>;
  lang: string;
  onMeta: (result: T) => void;
  onText: (text: string) => void;
}

export async function postFengshuiStream<T>({ url, body, lang, onMeta, onText }: FengshuiStreamOptions<T>) {
  const abortController = new AbortController();
  const timeout = window.setTimeout(() => abortController.abort(), 120_000);
  let doneSeen = false;
  let accumulated = '';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...body, language: lang }),
      signal: abortController.signal,
    });
    if (response.status === 402) {
      window.location.assign('/pricing');
      return;
    }
    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || localText(lang, '请求失败，请重试。', '請求失敗，請重試。', 'Request failed. Please try again.'));
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const processEvent = (rawEvent: string) => {
      const lines = rawEvent.split(/\r?\n/);
      const event = lines.find((line) => line.startsWith('event:'))?.slice(6).trim();
      const rawData = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).join('\n');
      if (!event || !rawData) return;
      const payload = JSON.parse(rawData) as Record<string, unknown>;
      if (event === 'meta') onMeta(payload.result as T);
      if (event === 'chunk') {
        accumulated += typeof payload.chunk === 'string' ? payload.chunk : '';
        onText(accumulated);
      }
      if (event === 'done') {
        doneSeen = true;
        onText(typeof payload.full === 'string' ? payload.full : accumulated);
      }
      if (event === 'error') {
        throw new Error(typeof payload.message === 'string' ? payload.message : localText(lang, '分析失败，请重试。', '分析失敗，請重試。', 'Analysis failed. Please try again.'));
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() || '';
      for (const event of events) processEvent(event);
      if (done) break;
    }
    if (buffer.trim()) processEvent(buffer);
    if (!doneSeen) {
      throw new Error(localText(lang, '流式响应未完整结束，请重试。', '串流回應未完整結束，請重試。', 'The stream ended before completion. Please try again.'));
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(localText(lang, '分析超时，请重试。', '分析逾時，請重試。', 'The analysis timed out. Please try again.'));
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
