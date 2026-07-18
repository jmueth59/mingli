import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { mockInterpretFull } from '../src/lib/interpret/mock';
import {
  castSixLines,
  changedHexagramFromLineValues,
  changedLineValues,
  lineValuesToHexagram,
  movingLinePositions,
  type LineValue,
} from '../src/lib/zhouyi/hexagram';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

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

const prompt = buildInterpretPrompt({
  mode: 'hexagram',
  question: '是否应该换工作?',
  hexagramName: firstOldYangBen.name,
  guaci: '乾卦：大吉大利，吉利的貞卜。',
  xiang: '天行健，君子以自強不息。',
  yaociList: [
    { position: 0, text: '潛龍勿用。' },
    { position: 1, text: '見龍在田，利見大人。' },
    { position: 2, text: '君子終日乾乾，夕惕若;厲，無咎。' },
    { position: 3, text: '或躍在淵，無咎。' },
    { position: 4, text: '飛龍在天，利見大人。' },
    { position: 5, text: '亢龍有悔。' },
  ],
  movingLines: [{ position: 0, value: 9, text: '潛龍勿用。' }],
  changedHexagramName: firstOldYangZhi?.name || null,
  nihaiQuotes: ['动爻是断事关键。'],
  classicsQuotes: ['乾，元亨利贞。'],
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
assert(!prompt.user.includes('[object Object]'), 'hexagram prompt must not serialize objects');
assert(!prompt.user.includes('undefined'), 'hexagram prompt must not leak undefined');

async function main() {
  const kunMock = await mockInterpretFull({
    mode: 'hexagram',
    question: '是否应该守住当前节奏?',
    hexagramName: allOldYinBen.name,
    guaci: '坤卦：元亨，利牝马之贞。',
    xiang: '地势坤，君子以厚德载物。',
    yaociList: [
      { position: 0, text: '履霜，坚冰至。' },
      { position: 1, text: '直方大，不习无不利。' },
      { position: 2, text: '含章可贞。' },
      { position: 3, text: '括囊，无咎无誉。' },
      { position: 4, text: '黄裳，元吉。' },
      { position: 5, text: '龙战于野，其血玄黄。' },
    ],
    movingLines: [],
    changedHexagramName: null,
    nihaiQuotes: [],
    classicsQuotes: [],
  });
  assert(kunMock.includes('本卦下坤上坤'), 'mock interpretation should use exact Zhouyi trigram names');
  assert(!kunMock.includes('本卦下乾上乾'), 'mock interpretation must not guess Kun as Qian');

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
      deterministicCoinCasting: true,
      mockUsesExactTrigramNames: true,
      promptReadable: true,
    },
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
