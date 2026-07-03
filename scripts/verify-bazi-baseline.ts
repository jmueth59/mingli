import { calcBazi } from '../src/lib/bazi/bazi';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assert(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error(label);
}

function pillarsOf(bazi: ReturnType<typeof calcBazi>) {
  return {
    year: bazi.fourPillars.year.ganzhi,
    month: bazi.fourPillars.month.ganzhi,
    day: bazi.fourPillars.day.ganzhi,
    hour: bazi.fourPillars.hour.ganzhi,
  };
}

const male1979 = calcBazi(1979, 5, 4, 6, 0, 'male', 'clock');
assertEqual('1979 male year pillar', pillarsOf(male1979).year, '己未');
assertEqual('1979 male month pillar', pillarsOf(male1979).month, '戊辰');
assertEqual('1979 male day pillar', pillarsOf(male1979).day, '辛未');
assertEqual('1979 male hour pillar', pillarsOf(male1979).hour, '辛卯');
assertEqual('1979 yin-year male first dayun reverses', male1979.dayun[0]?.ganzhi, '丁卯');
assertEqual('1979 male first dayun start age uses library Yun', male1979.dayun[0]?.age, 10);

const female1979 = calcBazi(1979, 5, 4, 6, 0, 'female', 'clock');
assertEqual('1979 yin-year female first dayun goes forward', female1979.dayun[0]?.ganzhi, '己巳');
assertEqual('1979 female first dayun differs from male', female1979.dayun[0]?.age, 2);

const beforeLichun = calcBazi(2024, 2, 4, 15, 0, 'male', 'clock');
const afterLichun = calcBazi(2024, 2, 4, 17, 0, 'male', 'clock');
assertEqual('before precise lichun keeps previous year pillar', pillarsOf(beforeLichun).year, '癸卯');
assertEqual('before precise lichun keeps previous month pillar', pillarsOf(beforeLichun).month, '乙丑');
assertEqual('after precise lichun switches year pillar', pillarsOf(afterLichun).year, '甲辰');
assertEqual('after precise lichun switches month pillar', pillarsOf(afterLichun).month, '丙寅');

const lateZi = calcBazi(2024, 1, 1, 23, 0, 'male', 'clock');
assertEqual('late zi uses next day pillar', pillarsOf(lateZi).day, '乙丑');
assertEqual('late zi keeps zi hour pillar', pillarsOf(lateZi).hour, '丙子');

const branchZi = calcBazi(2024, 1, 1, 0, 0, 'male', 'branchIndex');
assertEqual('branch index 0 maps to late zi clock hour', branchZi.solar.hour, 23);
assertEqual('branch index 0 matches late zi day pillar', pillarsOf(branchZi).day, pillarsOf(lateZi).day);

let invalidDateRejected = false;
try {
  calcBazi(2023, 2, 29, 12, 0, 'male', 'clock');
} catch {
  invalidDateRejected = true;
}
assert(invalidDateRejected, 'invalid Gregorian date should be rejected');

const prompt = buildInterpretPrompt({
  mode: 'bazi',
  question: '事业如何?',
  year: 1979,
  month: 5,
  day: 4,
  hour: 6,
  gender: 'male',
  fourPillars: male1979.fourPillars,
  dayMaster: male1979.dayMaster,
  dayMasterElement: male1979.dayMasterElement,
  strongWeak: male1979.strongWeak,
  useGod: male1979.useGod,
  likeGod: male1979.likeGod,
  avoidGod: male1979.avoidGod,
  currentYear: male1979.currentYear,
});
assert(!prompt.user.includes('[object Object]'), 'bazi prompt must not serialize pillars as objects');
assert(prompt.user.includes('年柱: 己未'), 'bazi prompt should include readable year pillar');

console.log(JSON.stringify({
  ok: true,
  checks: {
    hourMode: {
      branchZiHour: branchZi.solar.hour,
      lateZiDay: pillarsOf(lateZi).day,
    },
    preciseJieqi: {
      beforeLichun: pillarsOf(beforeLichun),
      afterLichun: pillarsOf(afterLichun),
    },
    dayun: {
      male1979: male1979.dayun.slice(0, 3).map((d) => `${d.age}:${d.ganzhi}`),
      female1979: female1979.dayun.slice(0, 3).map((d) => `${d.age}:${d.ganzhi}`),
    },
    promptReadable: true,
    invalidDateRejected,
  },
}, null, 2));
