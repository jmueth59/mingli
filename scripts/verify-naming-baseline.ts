import { calcBazi } from '../src/lib/bazi/bazi';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { suggestNames } from '../src/lib/naming/suggest';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertCandidateShape(candidate: ReturnType<typeof suggestNames>[number], label: string) {
  assert(candidate.name.length === 2, `${label} should produce two-character given name`);
  assert(candidate.pinyin.length > 0, `${label} should include pinyin`);
  assert(candidate.meaning.length > 0, `${label} should include meaning`);
  assert(Number.isFinite(candidate.score), `${label} should include finite score`);
  assert(Number.isFinite(candidate.wuge.tianGe), `${label} should include tianGe`);
  assert(Number.isFinite(candidate.wuge.renGe), `${label} should include renGe`);
  assert(Number.isFinite(candidate.wuge.diGe), `${label} should include diGe`);
  assert(Number.isFinite(candidate.wuge.waiGe), `${label} should include waiGe`);
  assert(Number.isFinite(candidate.wuge.zongGe), `${label} should include zongGe`);
  assert(candidate.wuge.sancai.length === 3, `${label} should include three-talent string`);
}

const maleLateZiBazi = calcBazi(2024, 1, 1, 23, 0, 'male', 'clock');
const maleNames = suggestNames('王', 2024, 1, 1, 23, 'male', 3);
assertEqual('male candidate count', maleNames.length, 3);
assertEqual('late zi naming dayMaster', (maleNames[0] as any).dayMaster, maleLateZiBazi.dayMaster);
assertEqual('late zi naming useGod', (maleNames[0] as any).useGod, maleLateZiBazi.useGod);
assertEqual('male use case', maleNames[0].useCase, '男孩更佳');
assertEqual('male names unique', new Set(maleNames.map((candidate) => candidate.name)).size, maleNames.length);
maleNames.forEach((candidate, index) => assertCandidateShape(candidate, `male candidate ${index + 1}`));

const femaleNames = suggestNames('李', 2024, 6, 1, 11, 'female', 3);
assertEqual('female candidate count', femaleNames.length, 3);
assertEqual('female use case', femaleNames[0].useCase, '女孩更佳');
assert(
  femaleNames.some((candidate) => !maleNames.map((m) => m.name).includes(candidate.name)),
  'female pool should not collapse to the exact male result set',
);
femaleNames.forEach((candidate, index) => assertCandidateShape(candidate, `female candidate ${index + 1}`));

const trueSolarBazi = calcBazi(2024, 1, 1, 1, 10, 'male', 'clock', {
  trueSolarTime: true,
  longitude: 104.07,
});
const trueSolarNames = suggestNames('赵', 2024, 1, 1, 1, 'male', 3, {
  minute: 10,
  trueSolarTime: true,
  longitude: 104.07,
});
assertEqual('true solar candidate count', trueSolarNames.length, 3);
assertEqual('true solar naming dayMaster', (trueSolarNames[0] as any).dayMaster, trueSolarBazi.dayMaster);
assertEqual('true solar naming useGod', (trueSolarNames[0] as any).useGod, trueSolarBazi.useGod);
assertEqual('true solar naming effective hour', trueSolarNames[0].solar?.hour, 0);
assertEqual('true solar naming effective minute', trueSolarNames[0].solar?.minute, 3);
assertEqual('true solar naming longitude correction', trueSolarNames[0].timeAdjustment?.longitudeCorrectionMinutes, -63.72);
trueSolarNames.forEach((candidate, index) => assertCandidateShape(candidate, `true solar candidate ${index + 1}`));

let invalidDateRejected = false;
try {
  suggestNames('陈', 2023, 2, 29, 12, 'male', 3);
} catch {
  invalidDateRejected = true;
}
assert(invalidDateRejected, 'naming should reject invalid Gregorian dates through calcBazi');

const prompt = buildInterpretPrompt({
  mode: 'naming',
  question: '希望名字稳重一些',
  surname: '王',
  birthInfo: { year: 2024, month: 1, day: 1, hour: 23, minute: 0 },
  dayMaster: (maleNames[0] as any).dayMaster,
  useGod: (maleNames[0] as any).useGod,
  candidates: maleNames,
});
assert(prompt.user.includes(`王${maleNames[0].name}`), 'naming prompt should include full candidate name');
assert(prompt.user.includes('三才'), 'naming prompt should include three talents');
assert(!prompt.user.includes('[object Object]'), 'naming prompt must not serialize wuge as objects');
assert(!prompt.user.includes('undefined'), 'naming prompt must not leak undefined');

const trueSolarPrompt = buildInterpretPrompt({
  mode: 'naming',
  question: '希望名字稳重一些',
  surname: '赵',
  birthInfo: {
    year: 2024,
    month: 1,
    day: 1,
    hour: 1,
    minute: 10,
    trueSolarTime: true,
    longitude: 104.07,
    standardMeridian: 120,
  },
  inputSolar: trueSolarNames[0].inputSolar,
  solar: trueSolarNames[0].solar,
  timeAdjustment: trueSolarNames[0].timeAdjustment,
  dayMaster: (trueSolarNames[0] as any).dayMaster,
  useGod: (trueSolarNames[0] as any).useGod,
  candidates: trueSolarNames,
});
assert(trueSolarPrompt.user.includes('真太阳时校正'), 'naming prompt should include true solar time correction');
assert(trueSolarPrompt.user.includes('1:10'), 'naming prompt should include original birth time');
assert(trueSolarPrompt.user.includes('0:03'), 'naming prompt should include corrected birth time');

console.log(JSON.stringify({
  ok: true,
  checks: {
    clockHourMode: {
      hour: 23,
      dayMaster: maleLateZiBazi.dayMaster,
      useGod: maleLateZiBazi.useGod,
    },
    maleCandidates: maleNames.map((candidate) => ({
      name: `王${candidate.name}`,
      score: candidate.score,
      sancai: candidate.wuge.sancai,
    })),
    femaleCandidates: femaleNames.map((candidate) => ({
      name: `李${candidate.name}`,
      score: candidate.score,
      sancai: candidate.wuge.sancai,
    })),
    trueSolarMode: {
      input: trueSolarNames[0].inputSolar,
      effective: trueSolarNames[0].solar,
      dayMaster: (trueSolarNames[0] as any).dayMaster,
      useGod: (trueSolarNames[0] as any).useGod,
      longitudeCorrectionMinutes: trueSolarNames[0].timeAdjustment?.longitudeCorrectionMinutes,
    },
    invalidDateRejected,
    promptReadable: true,
  },
}, null, 2));
