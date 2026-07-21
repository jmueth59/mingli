import { getCurrentDateContext } from '../src/lib/current-time';
import { getYinyuanSections, parseInterpretSections } from '../src/lib/interpret/format';
import { mockYinyuanRedStream } from '../src/lib/interpret/mock';
import { calcRedLine, getXianchiTargetZhi, YINYUAN_METHOD_VERSION } from '../src/lib/yinyuan/red';
import { buildRedPrompt, type RedContext } from '../src/lib/yinyuan/red-prompts';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

async function collect(stream: AsyncGenerator<string, void, void>) {
  let output = '';
  for await (const chunk of stream) output += chunk;
  return output;
}

async function main() {
const mapping: Record<string, string> = {
  寅: '卯', 午: '卯', 戌: '卯',
  申: '酉', 子: '酉', 辰: '酉',
  巳: '午', 酉: '午', 丑: '午',
  亥: '子', 卯: '子', 未: '子',
};
for (const [source, expected] of Object.entries(mapping)) {
  assertEqual(`xianchi mapping ${source}`, getXianchiTargetZhi(source), expected);
}

const femaleMidnight = calcRedLine({
  gender: 'female',
  year: 1995,
  month: 6,
  day: 15,
  hour: 0,
  minute: 0,
  relationship: 'single',
  focus: 'timing',
  question: '我该如何理解未来五年的地支重合?',
});
const currentDate = getCurrentDateContext();
assertEqual('method version', femaleMidnight.method.id, YINYUAN_METHOD_VERSION);
assertEqual('method source', femaleMidnight.method.sourceId, 'SRC-030');
assertEqual('method evidence', femaleMidnight.method.evidenceGrade, 'S2-cross-verification');
assertEqual('current year uses app date', femaleMidnight.currentYear.year, currentDate.year);
assertEqual('yearly window starts now', femaleMidnight.yearlyReferences[0]?.year, currentDate.year);
assertEqual('yearly window count', femaleMidnight.yearlyReferences.length, 5);
assertEqual('female midnight day master', femaleMidnight.bazi.dayMaster, '丁');
assertEqual('female midnight year branch', femaleMidnight.bazi.yearZhi, '亥');
assertEqual('female midnight day branch', femaleMidnight.bazi.dayZhi, '丑');
assertEqual('default longitude', femaleMidnight.bazi.timeAdjustment?.longitude, 121.47);

const yearReference = femaleMidnight.xianchiReferences.find((item) => item.basis === 'year');
const dayReference = femaleMidnight.xianchiReferences.find((item) => item.basis === 'day');
assert(yearReference, 'year reference should be present');
assert(dayReference, 'day reference should be present');
assertEqual('year reference target', yearReference.targetZhi, '子');
assertEqual('year reference natal match', yearReference.presentInNatalBranches, true);
assertEqual('year reference matched pillar', yearReference.presentPillars.join(','), 'hour');
assertEqual('day reference target', dayReference.targetZhi, '午');
assertEqual('day reference natal match', dayReference.presentInNatalBranches, true);
assertEqual('day reference matched pillar', dayReference.presentPillars.join(','), 'month');

const maleNoon = calcRedLine({
  gender: 'male',
  year: 1988,
  month: 8,
  day: 8,
  hour: 12,
  minute: 0,
});
assertEqual('male noon year branch', maleNoon.bazi.yearZhi, '辰');
assertEqual('male noon day branch', maleNoon.bazi.dayZhi, '未');
assert(maleNoon.xianchiReferences.every((item) => !item.presentInNatalBranches), 'male noon should have no natal target match');
assertEqual('2029 year target overlap', maleNoon.yearlyReferences.find((item) => item.year === 2029)?.matchedBases.join(','), 'year');
assert(!('portrait' in maleNoon), 'unsupported partner portrait must be absent');
assert(!('yearlyFortune' in maleNoon), 'unsupported fortune intensity must be absent');
assert(!('taohua' in maleNoon), 'legacy peach-blossom trait object must be absent');

const anKangTrueSolar = calcRedLine({
  gender: 'male',
  year: 1980,
  month: 10,
  day: 23,
  hour: 1,
  minute: 23,
  trueSolarTime: true,
  longitude: 109,
  timeZone: 8,
  standardMeridian: 120,
});
assertEqual('true solar effective hour', anKangTrueSolar.bazi.effectiveSolar.hour, 0);
assertEqual('true solar effective minute', anKangTrueSolar.bazi.effectiveSolar.minute, 55);
assertEqual('true solar total correction', anKangTrueSolar.bazi.timeAdjustment?.totalCorrectionMinutes, -27.8);

for (const invalid of [
  { year: 2023, month: 2, day: 29, hour: 0, minute: 0 },
  { year: 1990, month: 1, day: 1, hour: 24, minute: 0 },
  { year: 1990, month: 1, day: 1, hour: 12, minute: 60 },
]) {
  let rejected = false;
  try {
    calcRedLine({ gender: 'female', ...invalid });
  } catch {
    rejected = true;
  }
  assert(rejected, `invalid input should be rejected: ${JSON.stringify(invalid)}`);
}

const ctx: RedContext = {
  mode: 'yinyuan-red',
  input: {
    gender: 'female',
    year: 1995,
    month: 6,
    day: 15,
    hour: 0,
    minute: 0,
    relationship: 'single',
    focus: 'timing',
    question: '我该如何理解未来五年的地支重合?',
  },
  result: femaleMidnight,
  question: '我该如何理解未来五年的地支重合?',
};

for (const language of ['zh-CN', 'zh-TW', 'en'] as const) {
  const prompt = buildRedPrompt(ctx, language);
  const sections = getYinyuanSections(language);
  for (const section of sections) {
    assert(prompt.system.includes(section.title), `${language} prompt should require ${section.title}`);
  }
  assert(prompt.system.includes(language === 'en' ? 'Do not infer' : language === 'zh-TW' ? '不推斷' : '不推断'), `${language} prompt should ban partner inference`);
  assert(!/正缘画像|外貌倾向|职业倾向|相遇场景|强度 \d\/5/.test(prompt.user), `${language} prompt must not contain legacy fabricated fields`);
  assert(!prompt.user.includes('[object Object]'), `${language} prompt must not serialize objects`);
  assert(!prompt.user.includes('undefined'), `${language} prompt must not leak undefined`);

  const output = await collect(mockYinyuanRedStream(ctx, language));
  const parsed = parseInterpretSections(output, 'yinyuan-red', language);
  for (const section of sections) {
    assert(parsed.sections[section.key].length > 0, `${language} mock should render ${section.title}`);
  }
  assert(!/正缘画像|职业上,你最容易|桃花指数|桃花走势|⭐|该来的人/.test(output), `${language} mock must not contain legacy predictions`);
  if (language === 'en') {
    assert(!/[\u3400-\u9fff]/.test(output), 'English mock should not contain CJK characters');
  } else if (language === 'zh-TW') {
    assert(!/命盘|未来|现实建议|出现|关系概率/.test(output), 'Traditional mock should not leak key simplified terms');
  }
}

console.log(JSON.stringify({
  ok: true,
  checks: {
    methodVersion: YINYUAN_METHOD_VERSION,
    mappingCount: Object.keys(mapping).length,
    natalPresence: {
      year: yearReference.presentPillars,
      day: dayReference.presentPillars,
    },
    yearlyReferenceCount: femaleMidnight.yearlyReferences.length,
    trueSolarTime: anKangTrueSolar.bazi.effectiveSolar,
    unsupportedFieldsRemoved: true,
    languages: ['zh-CN', 'zh-TW', 'en'],
  },
}, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
