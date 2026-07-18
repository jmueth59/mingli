import { createHash } from 'node:crypto';
import { mockQianStream } from '../src/lib/interpret/mock';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { getQianSections, parseInterpretSections } from '../src/lib/interpret/format';
import {
  getQian,
  getQianByDate,
  getRandomQian,
  QIAN_CATEGORY_COUNT,
  QIAN_LIBRARY_VERSION,
  QIAN_LIST,
} from '../src/lib/qian/qian-list';
import { createQianReadingSnapshot, restoreQianReadingSnapshot } from '../src/lib/qian/reading';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertThrows(label: string, fn: () => unknown) {
  try {
    fn();
  } catch {
    return;
  }
  throw new Error(`${label}: expected function to throw`);
}

async function collect(stream: AsyncGenerator<string, void, void>): Promise<string> {
  let out = '';
  for await (const chunk of stream) out += chunk;
  return out;
}

async function main() {
  const libraryFingerprint = createHash('sha256').update(JSON.stringify(QIAN_LIST)).digest('hex');
  assertEqual(
    'qian library fingerprint',
    libraryFingerprint,
    '0ae2e115d34a88edb28ea67429f2f6ebf5f72f7602d0d3697253970f03f93ad4'
  );
  assertEqual('qian library count', QIAN_LIST.length, 50);
  assertEqual('qian id unique count', new Set(QIAN_LIST.map((qian) => qian.id)).size, QIAN_LIST.length);
  assertEqual('qian title unique count', new Set(QIAN_LIST.map((qian) => qian.title)).size, QIAN_LIST.length);
  assertEqual('qian poem unique count', new Set(QIAN_LIST.map((qian) => qian.poem)).size, QIAN_LIST.length);

  const allowedCategories = new Set(['上上', '上', '中上', '中', '中下', '下', '下下']);
  const allowedElements = new Set(['金', '木', '水', '火', '土']);
  for (const [index, qian] of QIAN_LIST.entries()) {
    assertEqual(`qian ${qian.id} sequential id`, qian.id, index + 1);
    assert(allowedCategories.has(qian.category), `invalid category for qian ${qian.id}`);
    assert(allowedElements.has(qian.element), `invalid element for qian ${qian.id}`);
    assert(qian.number.length > 0, `missing number for qian ${qian.id}`);
    assert(qian.title.length > 0, `missing title for qian ${qian.id}`);
    assertEqual(`qian ${qian.id} poem line count`, qian.poem.split('\n').length, 2);
    assert(qian.interpretation.length > 0, `missing editorial interpretation for qian ${qian.id}`);
    assert(qian.scenarios.length > 0, `missing scenarios for qian ${qian.id}`);

    const snapshot = createQianReadingSnapshot(qian.id, `测试第${qian.id}签`, '2026-07-18T12:00:00.000Z');
    assertEqual(`snapshot ${qian.id} canonical title`, snapshot.qian.title, qian.title);
    assertEqual(`snapshot ${qian.id} library version`, snapshot.libraryVersion, QIAN_LIBRARY_VERSION);
    assert(!('interpretation' in snapshot.qian), `snapshot ${qian.id} must not expose legacy deterministic interpretation`);
  }

  assertEqual('getQian valid id', getQian(1)?.title, '开天辟地');
  assertEqual('getQian invalid id', getQian(999), null);
  const seededIds = Array.from({ length: 50 }, (_, seed) => getRandomQian(seed).id);
  assertEqual('seeded draw covers all 50 ids', new Set(seededIds).size, 50);
  assertEqual('seed 0 is first qian', getRandomQian(0).id, 1);
  assertEqual('seed 49 is fiftieth qian', getRandomQian(49).id, 50);
  assertEqual('seed 50 wraps to first qian', getRandomQian(50).id, 1);
  assertThrows('non-finite seed rejected', () => getRandomQian(Number.NaN));
  assertEqual('fixed daily qian', getQianByDate('2026-07-04').id, 30);
  assertThrows('invalid date format rejected', () => getQianByDate('07/04/2026'));
  assertThrows('invalid calendar date rejected', () => getQianByDate('2026-02-30'));

  const canonical = createQianReadingSnapshot(9, '服务端问题', '2026-07-18T12:00:00.000Z');
  const tampered = {
    ...canonical,
    question: '浏览器伪造问题',
    qian: {
      ...canonical.qian,
      number: '伪造签号',
      category: '上上',
      title: '伪造签题',
      poem: '伪造签诗',
      element: '火',
      scenarios: ['伪造场景'],
    },
  };
  const restored = restoreQianReadingSnapshot(JSON.stringify(tampered), '数据库问题');
  assertEqual('stored qian id preserved', restored.qian.id, 9);
  assertEqual('tampered title rebuilt', restored.qian.title, getQian(9)?.title);
  assertEqual('tampered poem rebuilt', restored.qian.poem, getQian(9)?.poem);
  assertEqual('database question wins', restored.question, '数据库问题');
  assertThrows('unknown library version rejected', () => restoreQianReadingSnapshot({
    ...canonical,
    libraryVersion: 'unknown-v2',
  }, '问题'));
  assertThrows('unknown qian id rejected', () => restoreQianReadingSnapshot({
    qian: { id: 99 },
    drawnAt: canonical.drawnAt,
  }, '问题'));

  const qian = getRandomQian(8);
  const context = {
    mode: 'qian' as const,
    question: '近期事业是否该主动争取?',
    qianNumber: qian.number,
    qianCategory: qian.category,
    qianTitle: qian.title,
    qianPoem: qian.poem,
    qianElement: qian.element,
    scenarios: qian.scenarios,
  };
  const languages = ['zh-CN', 'zh-TW', 'en'] as const;
  for (const language of languages) {
    const prompt = buildInterpretPrompt(context, language);
    assert(prompt.user.includes(qian.number), `${language} prompt should include qian number`);
    assert(prompt.user.includes(qian.title), `${language} prompt should include qian title`);
    assert(prompt.user.includes(qian.poem), `${language} prompt should include qian poem`);
    assert(prompt.user.includes('文化创作签诗库'), `${language} prompt should disclose library provenance`);
    assert(!prompt.user.includes('[object Object]'), `${language} prompt must not serialize objects`);
    assert(!prompt.user.includes('undefined'), `${language} prompt must not leak undefined`);
    for (const section of getQianSections(language)) {
      assert(prompt.user.includes(section.title), `${language} prompt should require ${section.title}`);
    }
    assert(prompt.system.includes('不得把签诗写成确定预言'), `${language} prompt should prohibit deterministic predictions`);
    assert(prompt.system.includes('捏造具体日期、星期、人物'), `${language} prompt should prohibit fabricated timing`);
    if (language === 'en') {
      assert(prompt.user.includes('do not reproduce Chinese characters'), 'English prompt should prohibit Chinese source text in output');
    }
    if (language === 'zh-TW') {
      assert(prompt.user.includes('不得輸出簡繁混排'), 'Traditional prompt should prohibit mixed scripts');
    }

    const mockText = await collect(mockQianStream(context, language));
    const parsed = parseInterpretSections(mockText, 'qian', language);
    assert(parsed.sections.overview.length > 0, `${language} mock should parse overview section`);
    assert(parsed.sections.master.length > 0, `${language} mock should parse master section`);
    assert(parsed.sections.targeted.length > 0, `${language} mock should parse targeted section`);
    assert(parsed.sections.action.length > 0, `${language} mock should parse action section`);
    assert(!/周三|周六|自愈力|问题不大|佩金属|穿深色/.test(mockText), `${language} mock must not fabricate omens or medical claims`);
    if (language === 'en') {
      assert(!/[\u3400-\u9fff]/u.test(mockText), 'English mock should not contain Chinese characters');
    }
    if (language === 'zh-TW') {
      assert(!/[签诗这来为发后里与从书见体]/u.test(mockText), 'Traditional mock should not contain common simplified characters');
    }
  }

  const repeatedLines = new Map<string, number[]>();
  for (const item of QIAN_LIST) {
    for (const line of item.poem.split('\n')) {
      repeatedLines.set(line, [...(repeatedLines.get(line) || []), item.id]);
    }
  }
  const repeatedLineGroups = [...repeatedLines.values()].filter((ids) => ids.length > 1);

  console.log(JSON.stringify({
    ok: true,
    checks: {
      libraryCount: QIAN_LIST.length,
      libraryVersion: QIAN_LIBRARY_VERSION,
      libraryFingerprint,
      categoryCount: QIAN_CATEGORY_COUNT,
      allIdsCovered: seededIds.length,
      fixedDailyQian: getQianByDate('2026-07-04').number,
      storedReadingIntegrity: true,
      localizedSections: languages,
      deterministicClaimsBlocked: true,
      repeatedPoemLineGroups: repeatedLineGroups.length,
    },
  }, null, 2));
}

main();
