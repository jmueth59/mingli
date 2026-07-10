import { sanitizeAiOutput } from '../src/lib/interpret/sanitize';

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

console.log(JSON.stringify({ ok: true, cleaned }, null, 2));
