import { createAiOutputStreamSanitizer, sanitizeAiOutput } from '../src/lib/interpret/sanitize';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const dirty = `<think>这里是内部思考，不应该展示</think>

【输出语言约束】
输出语言要求：最终回答只能使用简体中文。
当前系统日期：2026-07-10（Asia/Shanghai）。
当前公历年份：2026。

好的，我会按照这些约束输出。

## 命盘直读
这是客户应该看到的第一段。

## 行动建议
这是客户应该看到的建议。`;

const cleaned = sanitizeAiOutput(dirty);

assert(!cleaned.includes('内部思考'), 'should remove think block');
assert(!cleaned.includes('输出语言约束'), 'should remove language guard heading');
assert(!cleaned.includes('当前系统日期'), 'should remove current date implementation note');
assert(!cleaned.includes('好的，我会'), 'should remove leading assistant preface');
assert(cleaned.includes('【命盘直读】'), 'should normalize markdown heading to report heading');
assert(cleaned.includes('【行动建议】'), 'should keep report section heading');
assert(cleaned.includes('这是客户应该看到的第一段。'), 'should keep client-facing content');

const streamSanitizer = createAiOutputStreamSanitizer();
const streamDeltas = [
  '【输出语言约束】\n输出语言要求：最终回答只能使用简体中文。\n',
  '当前系统日期：2026-07-10（Asia/Shanghai）。\n',
  '## 命盘直读\n这是客户应该看到的',
  '第一段。\n\n## 行动建议\n这是建议。',
].map((delta) => streamSanitizer.push(delta)).filter(Boolean);
const final = streamSanitizer.finish();
if (final.delta) streamDeltas.push(final.delta);
const streamed = streamDeltas.join('');

assert(streamDeltas.length === 1, 'streaming sanitizer should wait for the completed provider response');
assert(!streamed.includes('输出语言约束'), 'streaming sanitizer should suppress guard text');
assert(streamed.includes('【命盘直读】'), 'streaming sanitizer should emit report heading');
assert(streamed.includes('这是建议。'), 'streaming sanitizer should emit final content');

const numberedHeading = `【输出语言约束】
输出语言要求：最终回答只能使用简体中文。
当前系统日期：2026-07-10（Asia/Shanghai）。

0. 前置声明
这是前置声明。

一、命盘直读
这是中文编号标题下的客户正文。

二、行动建议
这是第二段。`;

const numberedCleaned = sanitizeAiOutput(numberedHeading);
assert(!numberedCleaned.includes('输出语言约束'), 'should remove guard before numbered headings');
assert(numberedCleaned.includes('0. 前置声明'), 'should keep numeric report heading with space');
assert(numberedCleaned.includes('一、命盘直读'), 'should keep Chinese numbered report heading');
assert(numberedCleaned.includes('这是中文编号标题下的客户正文。'), 'should keep numbered heading content');

const numberedStreamSanitizer = createAiOutputStreamSanitizer();
const numberedStream = [
  '【输出语言约束】\n输出语言要求：最终回答只能使用简体中文。\n',
  '当前系统日期：2026-07-10（Asia/Shanghai）。\n\n',
  '一、命盘直读\n这是中文编号标题下的客户正文。\n',
].map((delta) => numberedStreamSanitizer.push(delta)).join('') + numberedStreamSanitizer.finish().delta;
assert(!numberedStream.includes('输出语言约束'), 'stream should remove guard before numbered headings');
assert(numberedStream.includes('一、命盘直读'), 'stream should keep Chinese numbered heading');

const unclosedThinkSanitizer = createAiOutputStreamSanitizer();
const unclosedThinkStream = [
  '<think>\n我需要先分析用户命盘。\n',
  '0. 前置声明\n这是客户应该看到的正文。\n',
].map((delta) => unclosedThinkSanitizer.push(delta)).join('') + unclosedThinkSanitizer.finish().delta;
assert(!unclosedThinkStream.includes('我需要先分析'), 'stream should suppress unclosed think reasoning');
assert(unclosedThinkStream.includes('0. 前置声明'), 'stream should recover after unclosed think when report starts');

const unclosedThinkCleaned = sanitizeAiOutput('<think>\n我需要先分析用户命盘。\n0. 前置声明\n这是客户应该看到的正文。');
assert(!unclosedThinkCleaned.includes('我需要先分析'), 'full sanitizer should suppress unclosed think reasoning');
assert(unclosedThinkCleaned.includes('0. 前置声明'), 'full sanitizer should recover after unclosed think when report starts');

const splitThinkSanitizer = createAiOutputStreamSanitizer();
const splitThinkDeltas = ['<thi', 'nk>Let me draft the report now. I\'ll</think>\n## 命盘直读\n这是正式解读。']
  .map((delta) => splitThinkSanitizer.push(delta));
const splitThinkFinal = splitThinkSanitizer.finish();
assert(splitThinkDeltas.every((delta) => !delta), 'split think frames must never be exposed');
assert(!splitThinkFinal.full.includes('Let me draft'), 'full sanitizer should remove split English thinking');
assert(splitThinkFinal.full.includes('这是正式解读。'), 'full sanitizer should keep the client-facing report');

console.log(JSON.stringify({ ok: true, cleaned, streamed, numberedCleaned, numberedStream, unclosedThinkStream, unclosedThinkCleaned }, null, 2));
