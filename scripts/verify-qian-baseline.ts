import { mockQianStream } from '../src/lib/interpret/mock';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { parseInterpretSections } from '../src/lib/interpret/format';
import { getQian, getQianByDate, getRandomQian, QIAN_CATEGORY_COUNT, QIAN_LIST } from '../src/lib/qian/qian-list';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

async function collect(stream: AsyncGenerator<string, void, void>): Promise<string> {
  let out = '';
  for await (const chunk of stream) out += chunk;
  return out;
}

async function main() {
  assertEqual('qian library count', QIAN_LIST.length, 50);
  assertEqual('qian id unique count', new Set(QIAN_LIST.map((qian) => qian.id)).size, QIAN_LIST.length);
  assertEqual('qian id starts at 1', QIAN_LIST[0].id, 1);
  assertEqual('qian id ends at 50', QIAN_LIST[QIAN_LIST.length - 1].id, 50);

  const allowedCategories = new Set(['上上', '上', '中上', '中', '中下', '下', '下下']);
  const allowedElements = new Set(['金', '木', '水', '火', '土']);
  for (const qian of QIAN_LIST) {
    assert(allowedCategories.has(qian.category), `invalid category for qian ${qian.id}`);
    assert(allowedElements.has(qian.element), `invalid element for qian ${qian.id}`);
    assert(qian.number.length > 0, `missing number for qian ${qian.id}`);
    assert(qian.title.length > 0, `missing title for qian ${qian.id}`);
    assert(qian.poem.includes('\n'), `poem should be multi-line for qian ${qian.id}`);
    assert(qian.interpretation.length > 0, `missing interpretation for qian ${qian.id}`);
    assert(qian.scenarios.length > 0, `missing scenarios for qian ${qian.id}`);
  }

  assertEqual('getQian valid id', getQian(1)?.title, '开天辟地');
  assertEqual('getQian invalid id', getQian(999), null);
  assertEqual('seed 0 is first qian', getRandomQian(0).id, 1);
  assertEqual('seed 49 is fiftieth qian', getRandomQian(49).id, 50);
  assertEqual('seed 50 wraps to first qian', getRandomQian(50).id, 1);
  assertEqual('date qian is deterministic', getQianByDate('2026-07-04').id, getQianByDate('2026-07-04').id);

  const qian = getRandomQian(8);
  const prompt = buildInterpretPrompt({
    mode: 'qian',
    question: '近期事业是否该主动争取?',
    qianNumber: qian.number,
    qianCategory: qian.category,
    qianTitle: qian.title,
    qianPoem: qian.poem,
    qianElement: qian.element,
    scenarios: qian.scenarios,
  });
  assert(prompt.user.includes(qian.number), 'qian prompt should include qian number');
  assert(prompt.user.includes(qian.title), 'qian prompt should include qian title');
  assert(prompt.user.includes(qian.poem), 'qian prompt should include qian poem');
  assert(prompt.user.includes(qian.scenarios.join('、')), 'qian prompt should include scenarios');
  assert(!prompt.user.includes('[object Object]'), 'qian prompt must not serialize objects');
  assert(!prompt.user.includes('undefined'), 'qian prompt must not leak undefined');

  const mockText = await collect(mockQianStream({
    mode: 'qian',
    question: '近期事业是否该主动争取?',
    qianNumber: qian.number,
    qianCategory: qian.category,
    qianTitle: qian.title,
    qianPoem: qian.poem,
    qianElement: qian.element,
    scenarios: qian.scenarios,
  }));
  assert(mockText.includes(qian.number), 'mock should include qian number');
  assert(mockText.includes(qian.poem.split('\n')[0]), 'mock should quote the current qian poem');
  const parsed = parseInterpretSections(mockText, 'qian');
  assert(parsed.sections.overview.length > 0, 'mock should parse overview section');
  assert(parsed.sections.master.length > 0, 'mock should parse master section');
  assert(parsed.sections.targeted.length > 0, 'mock should parse targeted section');
  assert(parsed.sections.action.length > 0, 'mock should parse action section');

  console.log(JSON.stringify({
    ok: true,
    checks: {
      libraryCount: QIAN_LIST.length,
      categoryCount: QIAN_CATEGORY_COUNT,
      fixedSeeds: {
        seed0: getRandomQian(0).number,
        seed49: getRandomQian(49).number,
        seed50: getRandomQian(50).number,
      },
      promptReadable: true,
      mockReferencesCurrentPoem: true,
      sectionsParse: true,
    },
  }, null, 2));
}

main();
