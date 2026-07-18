import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { callAIStream } from '../src/lib/interpret/client';
import { parseInterpretSections } from '../src/lib/interpret/format';
import { mockInterpretFull } from '../src/lib/interpret/mock';
import {
  HEXAGRAMS,
  castCoinLine,
  castSixLines,
  changedHexagramFromLineValues,
  changedLineValues,
  coinsToHexagram,
  getChangingHexagrams,
  getHexagramById,
  lineValuesToHexagram,
  movingLinePositions,
  type LineValue,
} from '../src/lib/zhouyi/hexagram';
import {
  createHexagramReadingSnapshot,
  restoreHexagramReadingSnapshot,
} from '../src/lib/zhouyi/reading';
import enrichedHexagrams from '../src/lib/zhouyi/hexagrams-enriched.json' with { type: 'json' };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertThrows(label: string, fn: () => unknown) {
  let threw = false;
  try {
    fn();
  } catch {
    threw = true;
  }
  assert(threw, label);
}

const ids = new Set<number>();
const sequences = new Set<number>();
for (let id = 0; id < 64; id++) {
  const coins = Array.from({ length: 6 }, (_, position) => (id >> position) & 1);
  const hexagram = coinsToHexagram(coins);
  assertEqual(`hexagram id mapping ${id}`, hexagram.id, id);
  assertEqual(`getHexagramById ${id}`, getHexagramById(id).name, hexagram.name);
  ids.add(hexagram.id);
  sequences.add(hexagram.sequence);
}
assertEqual('hexagram id count', ids.size, 64);
assertEqual('hexagram sequence count', sequences.size, 64);
assertEqual('hexagram source count', HEXAGRAMS.length, 64);
assertEqual('enriched hexagram source count', enrichedHexagrams.length, 64);
for (const enriched of enrichedHexagrams) {
  const canonical = getHexagramById(enriched.id);
  assertEqual(`enriched hexagram name ${enriched.id}`, enriched.name, canonical.name);
  assertEqual(`enriched lower trigram ${enriched.id}`, enriched.lowerTrigram, canonical.lowerTrigram);
  assertEqual(`enriched upper trigram ${enriched.id}`, enriched.upperTrigram, canonical.upperTrigram);
  assertEqual(`enriched sequence ${enriched.id}`, enriched.sequence, canonical.sequence);
  assertEqual(`enriched line text count ${enriched.id}`, enriched.yaos.length, 6);
}

const values: LineValue[] = [6, 7, 8, 9];
let exhaustiveStates = 0;
let staticStates = 0;
for (let encoded = 0; encoded < 4 ** 6; encoded++) {
  let cursor = encoded;
  const lineValues: LineValue[] = [];
  for (let position = 0; position < 6; position++) {
    lineValues.push(values[cursor % 4]);
    cursor = Math.floor(cursor / 4);
  }
  const ben = lineValuesToHexagram(lineValues);
  const moving = movingLinePositions(lineValues);
  const changedValues = changedLineValues(lineValues);
  const changed = changedHexagramFromLineValues(lineValues);
  assert(changedValues.every((value) => value === 7 || value === 8), `changed lines must be stable: ${encoded}`);
  if (moving.length === 0) {
    staticStates += 1;
    assertEqual(`static state has no changed hexagram ${encoded}`, changed, null);
  } else {
    assert(changed, `moving state must have changed hexagram: ${encoded}`);
    assertEqual(`changed hexagram mapping ${encoded}`, changed.id, lineValuesToHexagram(changedValues).id);
    const expectedChangedId = ben.id ^ moving.reduce((mask, position) => mask | (1 << position), 0);
    assertEqual(`changed bit mask ${encoded}`, changed.id, expectedChangedId);
  }
  exhaustiveStates += 1;
}
assertEqual('all line-value states checked', exhaustiveStates, 4096);
assertEqual('all static line-value states counted', staticStates, 64);

assertThrows('invalid line value should be rejected', () => {
  lineValuesToHexagram([7, 7, 7, 7, 7, 5] as unknown as LineValue[]);
});
assertThrows('negative moving line should be rejected', () => getChangingHexagrams([1, 1, 1, 1, 1, 1], -1));
assertThrows('moving line above top should be rejected', () => getChangingHexagrams([1, 1, 1, 1, 1, 1], 6));

const allOldYin = [6, 6, 6, 6, 6, 6] as LineValue[];
const allOldYinBen = lineValuesToHexagram(allOldYin);
const allOldYinZhi = changedHexagramFromLineValues(allOldYin);
assertEqual('all old yin ben hexagram', allOldYinBen.name, '坤');
assertEqual('all old yin changed hexagram', allOldYinZhi?.name, '乾');
assertEqual('all old yin moving count', movingLinePositions(allOldYin).length, 6);
assertEqual('all old yin changed values', changedLineValues(allOldYin).join(','), '7,7,7,7,7,7');

const firstOldYang = [9, 7, 7, 7, 7, 7] as LineValue[];
const firstOldYangBen = lineValuesToHexagram(firstOldYang);
const firstOldYangZhi = changedHexagramFromLineValues(firstOldYang);
assertEqual('first old yang ben hexagram', firstOldYangBen.name, '乾');
assertEqual('first old yang moving line', movingLinePositions(firstOldYang).join(','), '0');
assert(firstOldYangZhi && firstOldYangZhi.name !== firstOldYangBen.name, 'first old yang should produce changed hexagram');

const noMoving = [7, 8, 7, 8, 7, 8] as LineValue[];
assertEqual('no moving lines', movingLinePositions(noMoving).length, 0);
assertEqual('no moving changed hexagram', changedHexagramFromLineValues(noMoving), null);

const deterministicLines = castSixLines(() => 0.9);
assertEqual('all high coin values produce old yang', deterministicLines.map((line) => line.value).join(','), '9,9,9,9,9,9');
assert(deterministicLines.every((line) => line.moving && line.yinYang === 1), 'old yang lines should be moving yang');
for (let mask = 0; mask < 8; mask++) {
  let coinIndex = 0;
  const line = castCoinLine(() => {
    const coin = (mask >> coinIndex) & 1;
    coinIndex += 1;
    return coin ? 0.9 : 0.1;
  });
  const heads = [0, 1, 2].reduce((count, position) => count + ((mask >> position) & 1), 0);
  assertEqual(`three-coin line value ${mask}`, line.value, 6 + heads);
}

const storedSnapshot = createHexagramReadingSnapshot(
  castSixLines(() => 0.1),
  '服务端保存的问题',
  '2026-07-18T08:00:00.000Z'
);
assertEqual('snapshot uses canonical all-old-yin hexagram', storedSnapshot.name, '坤');
const manipulatedPayload = { ...storedSnapshot, name: '乾', question: '浏览器篡改的问题' };
const restoredSnapshot = restoreHexagramReadingSnapshot(manipulatedPayload, '数据库中的真实问题');
assertEqual('stored derived hexagram name is rebuilt', restoredSnapshot.name, '坤');
assertEqual('stored question comes from database row', restoredSnapshot.question, '数据库中的真实问题');
const invalidStoredPayload = structuredClone(storedSnapshot);
invalidStoredPayload.lines[0].value = 7;
assertThrows('inconsistent stored coin and line value should be rejected', () => {
  restoreHexagramReadingSnapshot(invalidStoredPayload, storedSnapshot.question);
});

const prompt = buildInterpretPrompt({
  mode: 'hexagram',
  question: '是否应该换工作?',
  hexagramName: firstOldYangBen.name,
  upperTrigramName: '乾',
  lowerTrigramName: '乾',
  guaci: '乾卦：大吉大利，吉利的貞卜。',
  xiang: '天行健，君子以自強不息。',
  lineValues: firstOldYang,
  yaociList: [
    { position: 0, text: '潛龍勿用。' },
    { position: 1, text: '見龍在田，利見大人。' },
    { position: 2, text: '君子終日乾乾，夕惕若;厲，無咎。' },
    { position: 3, text: '或躍在淵，無咎。' },
    { position: 4, text: '飛龍在天，利見大人。' },
    { position: 5, text: '亢龍有悔。' },
  ],
  movingLines: [{ position: 0, value: 9, text: '潛龍勿用。' }],
  changedHexagram: firstOldYangZhi
    ? {
        name: firstOldYangZhi.name,
        upperTrigramName: '乾',
        lowerTrigramName: '兑',
        guaci: '履虎尾，不咥人，亨。',
      }
    : null,
  sourceCitations: [{
    skillId: 'liuyao-quanshu-corpus',
    sourceName: '六爻全书原文库',
    usageClass: 'mixed',
    priority: 100,
    volume: '天玄赋',
    file: 'liuyao-quanshu-corpus/references/天玄赋.txt',
    line: 12,
    query: '动爻',
    snippet: '动爻为事之机。',
    sourceId: 'SRC-002',
    evidenceGrade: 'S1',
    allowedUse: 'short_quote_only',
  }],
});
assert(prompt.user.includes('【动爻】'), 'prompt should include moving lines block');
assert(prompt.user.includes('初爻(9): 潛龍勿用。'), 'prompt should include actual moving line text');
assert(prompt.user.includes(`【变卦】${firstOldYangZhi?.name}`), 'prompt should include changed hexagram');
assert(prompt.user.includes('【可核验资料短引】'), 'prompt should include corpus citation block when provided');
assert(prompt.user.includes('动爻为事之机'), 'prompt should include short corpus citation snippet');
assert(prompt.system.includes('不得声称已完成纳甲'), 'prompt must state the current calculation boundary');
assert(!prompt.system.includes('倪海厦'), 'prompt must not claim an unverified named-school source');
assert(!prompt.user.includes('[object Object]'), 'hexagram prompt must not serialize objects');
assert(!prompt.user.includes('undefined'), 'hexagram prompt must not leak undefined');

const englishPrompt = buildInterpretPrompt({ ...promptContext(), sourceCitations: [] }, 'en');
assert(englishPrompt.user.includes('【Hexagram Overview】'), 'English prompt should require English section headings');
const englishParsed = parseInterpretSections(
  '【Hexagram Overview】Overview\n【Changing Lines】Change\n【Question Analysis】Analysis\n【Practical Guidance】Guidance',
  'hexagram',
  'en'
);
assertEqual('English section parser', englishParsed.sections.master, 'Change');
const englishMarkdownParsed = parseInterpretSections(
  '## Hexagram Overview\nOverview\n\n**Changing Lines:**\nChange\n\n## Question Analysis\nAnalysis\n\nPractical Guidance:\nGuidance',
  'hexagram',
  'en'
);
assertEqual('English Markdown heading parser', englishMarkdownParsed.sections.action, 'Guidance');

const traditionalPrompt = buildInterpretPrompt({ ...promptContext(), sourceCitations: [] }, 'zh-TW');
assert(traditionalPrompt.user.includes('【動變關係】'), 'Traditional Chinese prompt should require Traditional Chinese headings');
const traditionalParsed = parseInterpretSections(
  '【卦象直讀】直讀\n【動變關係】動變\n【針對你的問題】分析\n【行動參考】參考',
  'hexagram',
  'zh-TW'
);
assertEqual('Traditional Chinese section parser', traditionalParsed.sections.action, '參考');
const headinglessParsed = parseInterpretSections('模型未按标题输出，但正文仍应显示。', 'hexagram', 'zh-CN');
assertEqual('headingless output falls back to overview', headinglessParsed.sections.overview, '模型未按标题输出，但正文仍应显示。');

async function main() {
  const kunMock = await mockInterpretFull({
    mode: 'hexagram',
    question: '是否应该守住当前节奏?',
    hexagramName: allOldYinBen.name,
    upperTrigramName: '坤',
    lowerTrigramName: '坤',
    guaci: '坤卦：元亨，利牝马之贞。',
    xiang: '地势坤，君子以厚德载物。',
    lineValues: allOldYin,
    yaociList: [
      { position: 0, text: '履霜，坚冰至。' },
      { position: 1, text: '直方大，不习无不利。' },
      { position: 2, text: '含章可贞。' },
      { position: 3, text: '括囊，无咎无誉。' },
      { position: 4, text: '黄裳，元吉。' },
      { position: 5, text: '龙战于野，其血玄黄。' },
    ],
    movingLines: [],
    changedHexagram: allOldYinZhi
      ? {
          name: allOldYinZhi.name,
          upperTrigramName: '乾',
          lowerTrigramName: '乾',
          guaci: '元亨利贞。',
        }
      : null,
  });
  assert(kunMock.includes('坤上、坤下'), 'mock interpretation should use exact Zhouyi trigram names');
  assert(!kunMock.includes('倪师'), 'mock interpretation must not fabricate named-school quotations');
  assert(!kunMock.includes('周二'), 'mock interpretation must not fabricate specific dates');
  const englishMock = await mockInterpretFull(promptContext(), 'en');
  assert(englishMock.includes('【Hexagram Overview】'), 'English mock must use English section headings');
  assert(!englishMock.includes('【卦象直读】'), 'English mock must not mix Simplified Chinese section headings');
  const traditionalMock = await mockInterpretFull(promptContext(), 'zh-TW');
  assert(traditionalMock.includes('【動變關係】'), 'Traditional mock must use Traditional Chinese section headings');
  assert(!traditionalMock.includes('【动变关系】'), 'Traditional mock must not mix Simplified Chinese section headings');

  const originalApiKey = process.env.MINIMAX_API_KEY;
  process.env.MINIMAX_API_KEY = 'mock';
  const abortController = new AbortController();
  abortController.abort();
  let abortErrorName = '';
  await callAIStream(promptContext(), {
    onChunk: () => {},
    onDone: () => {
      throw new Error('aborted AI stream must not finish successfully');
    },
    onError: (error) => {
      abortErrorName = error.name;
    },
  }, 'zh-CN', abortController.signal);
  if (originalApiKey === undefined) delete process.env.MINIMAX_API_KEY;
  else process.env.MINIMAX_API_KEY = originalApiKey;
  assertEqual('aborted AI stream propagates AbortError', abortErrorName, 'AbortError');

  console.log(JSON.stringify({
    ok: true,
    checks: {
      allOldYin: {
        ben: allOldYinBen.name,
        changed: allOldYinZhi?.name,
        movingLines: movingLinePositions(allOldYin),
      },
      firstOldYang: {
        ben: firstOldYangBen.name,
        changed: firstOldYangZhi?.name,
        movingLines: movingLinePositions(firstOldYang),
      },
      noMoving: true,
      hexagramMappings: ids.size,
      exhaustiveLineStates: exhaustiveStates,
      staticLineStates: staticStates,
      deterministicCoinCasting: true,
      storedReadingIntegrity: true,
      localizedSections: ['zh-CN', 'zh-TW', 'en'],
      abortedStreamHandled: true,
      mockUsesExactTrigramNames: true,
      promptReadable: true,
    },
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

function promptContext() {
  return {
    mode: 'hexagram' as const,
    question: '是否应该换工作?',
    hexagramName: firstOldYangBen.name,
    upperTrigramName: '乾',
    lowerTrigramName: '乾',
    guaci: '乾卦：大吉大利，吉利的貞卜。',
    xiang: '天行健，君子以自強不息。',
    lineValues: firstOldYang,
    yaociList: [
      { position: 0, text: '潛龍勿用。' },
      { position: 1, text: '見龍在田，利見大人。' },
      { position: 2, text: '君子終日乾乾，夕惕若;厲，無咎。' },
      { position: 3, text: '或躍在淵，無咎。' },
      { position: 4, text: '飛龍在天，利見大人。' },
      { position: 5, text: '亢龍有悔。' },
    ],
    movingLines: [{ position: 0, value: 9, text: '潛龍勿用。' }],
    changedHexagram: firstOldYangZhi
      ? {
          name: firstOldYangZhi.name,
          upperTrigramName: '乾',
          lowerTrigramName: '兑',
          guaci: '履虎尾，不咥人，亨。',
        }
      : null,
  };
}
