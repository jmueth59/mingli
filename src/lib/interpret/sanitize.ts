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
  return /^\s*(?:#{1,6}\s+\S|【[^】]{2,40}】|[一二三四五六七八九十]{1,4}[、.．]\s*\S|[0-9]{1,2}[、.．]\s*\S|（[一二三四五六七八九十]{1,4}）\s*\S)/.test(line);
}

function isInternalLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    !trimmed ||
    INTERNAL_LINE_PATTERNS.some((pattern) => pattern.test(trimmed)) ||
    /^(好的|以下|下面|我会|我會|Here is|Below is|Sure)/i.test(trimmed) ||
    /(?:输出语言|輸出語言|当前系统日期|當前系統日期|当前公历年份|當前公曆年份|current system date|current gregorian year|prompt|system|约束|約束)/i.test(trimmed)
  );
}

function stripInternalBlocks(text: string): string {
  const out: string[] = [];
  let skipping = false;
  for (const line of text.split('\n')) {
    if (isInternalHeading(line)) {
      skipping = true;
      continue;
    }
    if (skipping) {
      if (isReportHeading(line) || !isInternalLine(line)) {
        skipping = false;
      } else {
        continue;
      }
    }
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

function normalizeHeadingLine(line: string): string {
  return line
    .replace(/^\s*#{1,6}\s*(【[^】]+】)\s*$/, '$1')
    .replace(/^\s*#{1,6}\s+(.+?)\s*$/, (_match, title: string) => {
      const cleanTitle = String(title).replace(/[*_`]/g, '').replace(/[：:]\s*$/, '').trim();
      return cleanTitle.startsWith('【') ? cleanTitle : `【${cleanTitle}】`;
    })
    .replace(/^\*\*(【[^】]+】)\*\*$/, '$1');
}

function stripUnclosedHiddenBlocks(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  let skippingHidden = false;

  for (const line of lines) {
    if (skippingHidden) {
      if (isReportHeading(line)) {
        skippingHidden = false;
        out.push(line);
      }
      continue;
    }

    const openMatch = line.match(/<(think|analysis)>/i);
    if (!openMatch || openMatch.index === undefined) {
      out.push(line);
      continue;
    }

    const before = line.slice(0, openMatch.index);
    if (before.trim()) out.push(before);

    const after = line.slice(openMatch.index + openMatch[0].length);
    const closePattern = new RegExp(`</${openMatch[1]}>`, 'i');
    const close = after.search(closePattern);
    if (close === -1) {
      skippingHidden = true;
      continue;
    }

    const closeMatch = after.slice(close).match(closePattern);
    const tail = after.slice(close + (closeMatch?.[0].length || 0));
    if (tail.trim()) out.push(tail);
  }

  return out.join('\n');
}

export function sanitizeAiOutput(input: string): string {
  let text = String(input || '')
    .replace(/\r\n?/g, '\n')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<analysis>[\s\S]*?<\/analysis>/gi, '')
    .replace(/```(?:text|markdown)?\s*([\s\S]*?)```/gi, '$1');

  text = stripUnclosedHiddenBlocks(text);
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
  let pending = '';
  let visible = '';
  let hasVisibleOutput = false;
  let skippingInternalBlock = false;
  let hiddenTag: 'think' | 'analysis' | null = null;
  let hiddenLineCount = 0;

  const stripHiddenTags = (line: string): string => {
    let rest = line;
    let output = '';

    while (rest) {
      if (hiddenTag) {
        const closePattern = new RegExp(`</${hiddenTag}>`, 'i');
        const close = rest.search(closePattern);
        if (close === -1) {
          hiddenLineCount += 1;
          if (isReportHeading(rest) || (hiddenLineCount > 8 && !isInternalLine(rest))) {
            hiddenTag = null;
            hiddenLineCount = 0;
            output += rest;
          }
          return output;
        }
        const closeMatch = rest.slice(close).match(closePattern);
        rest = rest.slice(close + (closeMatch?.[0].length || 0));
        hiddenTag = null;
        hiddenLineCount = 0;
        continue;
      }

      const openMatch = rest.match(/<(think|analysis)>/i);
      if (!openMatch || openMatch.index === undefined) {
        output += rest;
        break;
      }

      output += rest.slice(0, openMatch.index);
      hiddenTag = openMatch[1].toLowerCase() as 'think' | 'analysis';
      hiddenLineCount = 0;
      rest = rest.slice(openMatch.index + openMatch[0].length);
    }

    return output;
  };

  const processLine = (line: string): string => {
    const stripped = stripHiddenTags(line.replace(/\r/g, ''));
    const trimmed = stripped.trim();

    if (!trimmed) return hasVisibleOutput ? '\n' : '';

    if (isInternalHeading(stripped)) {
      skippingInternalBlock = true;
      return '';
    }

    if (skippingInternalBlock) {
      if (isReportHeading(stripped) || !isInternalLine(stripped)) {
        skippingInternalBlock = false;
      } else {
        return '';
      }
    }

    if (INTERNAL_LINE_PATTERNS.some((pattern) => pattern.test(trimmed))) return '';

    hasVisibleOutput = true;
    return `${normalizeHeadingLine(stripped).trimEnd()}\n`;
  };

  return {
    push(delta: string): string {
      raw += delta;
      pending += delta;
      const lines = pending.split('\n');
      pending = lines.pop() || '';

      let next = '';
      for (const line of lines) {
        next += processLine(line);
      }

      visible += next;
      return next;
    },
    finish(): { delta: string; full: string } {
      const delta = pending ? processLine(pending) : '';
      pending = '';
      visible += delta;

      const full = sanitizeAiOutput(visible) || sanitizeAiOutput(raw) || visible.trim();
      return { delta, full };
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
