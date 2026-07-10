const INTERNAL_HEADING_PATTERNS = [
  /输出语言约束/,
  /輸出語言約束/,
  /Output Language Constraint/i,
  /当前日期依据/,
  /當前日期依據/,
  /Current Date Context/i,
  /约束条件/,
  /約束條件/,
  /关键约束/,
  /關鍵約束/,
  /Reasoning/i,
  /Thought Process/i,
  /Chain of Thought/i,
  /System Prompt/i,
];

const INTERNAL_LINE_PATTERNS = [
  /^[-*]?\s*Output language requirement/i,
  /^[-*]?\s*Current system date/i,
  /^[-*]?\s*Current Gregorian year/i,
  /^[-*]?\s*Chinese .* may appear/i,
  /^[-*]?\s*Keep Chinese metaphysical terms/i,
  /^[-*]?\s*Treat "now"/i,
  /^[-*]?\s*当前系统日期[:：]/,
  /^[-*]?\s*当前公历年份[:：]/,
  /^[-*]?\s*當前系統日期[:：]/,
  /^[-*]?\s*當前公曆年份[:：]/,
  /^[-*]?\s*输出语言要求[:：]/,
  /^[-*]?\s*輸出語言要求[:：]/,
  /^[-*]?\s*输入资料中可能/,
  /^[-*]?\s*輸入資料中可能/,
  /^[-*]?\s*除品牌名/,
  /^[-*]?\s*凡涉及/,
  /^[-*]?\s*不得/,
  /^[-*]?\s*不要使用英文/,
  /^[-*]?\s*不要输出/,
  /^[-*]?\s*不要展示/,
  /^[-*]?\s*只输出最终/,
];

function isInternalHeading(line: string): boolean {
  const normalized = line
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/^\s*【/, '')
    .replace(/】\s*$/, '')
    .trim();
  return INTERNAL_HEADING_PATTERNS.some((pattern) => pattern.test(normalized));
}

function isReportHeading(line: string): boolean {
  return /^\s*(?:#{1,6}\s+\S|【[^】]{2,40}】)/.test(line);
}

function stripInternalBlocks(text: string): string {
  const out: string[] = [];
  let skipping = false;
  for (const line of text.split('\n')) {
    if (isInternalHeading(line)) {
      skipping = true;
      continue;
    }
    if (skipping && isReportHeading(line)) {
      skipping = false;
    }
    if (skipping) continue;
    if (INTERNAL_LINE_PATTERNS.some((pattern) => pattern.test(line.trim()))) continue;
    out.push(line);
  }
  return out.join('\n');
}

function stripLeadingPreface(text: string): string {
  const match = text.match(/(?:^|\n)\s*(?:#{1,6}\s+\S|【[^】]{2,40}】)/);
  if (!match || match.index === undefined || match.index === 0) return text;
  const preface = text.slice(0, match.index).trim();
  if (!preface) return text.slice(match.index).trimStart();
  if (
    preface.length < 500 ||
    /^(好的|以下|下面|我会|我將|Here is|Below is|Sure)/i.test(preface) ||
    /思考|推理|约束|約束|prompt|system|language|日期依据|日期依據/i.test(preface)
  ) {
    return text.slice(match.index).trimStart();
  }
  return text;
}

function normalizeHeadings(text: string): string {
  return text
    .replace(/^\s*#{1,6}\s*(【[^】]+】)\s*$/gm, '$1')
    .replace(/^\s*#{1,6}\s+(.+?)\s*$/gm, (_match, title: string) => {
      const cleanTitle = String(title).replace(/[*_`]/g, '').replace(/[：:]\s*$/, '').trim();
      return cleanTitle.startsWith('【') ? cleanTitle : `【${cleanTitle}】`;
    })
    .replace(/\*\*(【[^】]+】)\*\*/g, '$1')
    .replace(/([^\n])\n(【[^】]+】)/g, '$1\n\n$2');
}

export function sanitizeAiOutput(input: string): string {
  let text = String(input || '')
    .replace(/\r\n?/g, '\n')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<analysis>[\s\S]*?<\/analysis>/gi, '')
    .replace(/```(?:text|markdown)?\s*([\s\S]*?)```/gi, '$1');

  text = text.replace(
    /(?:^|\n)\s*(?:思考过程|思考過程|推理过程|推理過程|分析过程|分析過程|我的思考|Reasoning|Thought Process|Chain of Thought)\s*[:：][\s\S]*?(?=\n\s*(?:#{1,6}\s+\S|【[^】]+】)|$)/gi,
    '\n'
  );
  text = stripInternalBlocks(text);
  text = stripLeadingPreface(text);
  text = normalizeHeadings(text);
  text = text
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text;
}

export function createAiOutputStreamSanitizer() {
  let raw = '';
  let emitted = '';
  return {
    push(delta: string): string {
      raw += delta;
      const sanitized = sanitizeAiOutput(raw);
      if (sanitized.length <= emitted.length) return '';
      if (!sanitized.startsWith(emitted)) return '';
      const next = sanitized.slice(emitted.length);
      emitted = sanitized;
      return next;
    },
    finish(): { delta: string; full: string } {
      const sanitized = sanitizeAiOutput(raw);
      const delta = sanitized.startsWith(emitted) ? sanitized.slice(emitted.length) : '';
      emitted = sanitized;
      return { delta, full: sanitized };
    },
  };
}

export async function emitSanitizedChunks(
  text: string,
  onChunk: (chunk: string) => void | Promise<void>,
  chunkSize = 48
): Promise<void> {
  for (let i = 0; i < text.length; i += chunkSize) {
    await onChunk(text.slice(i, i + chunkSize));
  }
}
