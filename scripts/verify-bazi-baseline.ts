import { calcBazi, equationOfTimeMinutes } from '../src/lib/bazi/bazi';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { getCurrentDateContext } from '../src/lib/current-time';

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

const minutePrecision = calcBazi(2024, 1, 1, 1, 10, 'male', 'clock');
assertEqual('minute precision keeps input minute', minutePrecision.solar.minute, 10);
assertEqual('clock 01:10 uses chou hour pillar', pillarsOf(minutePrecision).hour, '乙丑');

const trueSolarChengdu = calcBazi(2024, 1, 1, 1, 10, 'male', 'clock', {
  trueSolarTime: true,
  longitude: 104.07,
});
assertEqual('true solar keeps original input hour', trueSolarChengdu.inputSolar.hour, 1);
assertEqual('true solar keeps original input minute', trueSolarChengdu.inputSolar.minute, 10);
assertEqual('true solar chengdu adjusts hour to zi', trueSolarChengdu.solar.hour, 0);
assertEqual('true solar chengdu adjusts minute', trueSolarChengdu.solar.minute, 3);
assertEqual('true solar chengdu hour pillar changes to zi', pillarsOf(trueSolarChengdu).hour, '甲子');
assertEqual('true solar chengdu day offset stays same day', trueSolarChengdu.timeAdjustment?.dayOffset, 0);
assertEqual('true solar chengdu longitude correction', trueSolarChengdu.timeAdjustment?.longitudeCorrectionMinutes, -63.72);

const trueSolarCrossDay = calcBazi(2024, 1, 1, 0, 20, 'male', 'clock', {
  trueSolarTime: true,
  longitude: 104.07,
});
assertEqual('true solar can cross to previous civil day', trueSolarCrossDay.solar.day, 31);
assertEqual('true solar cross day records offset', trueSolarCrossDay.timeAdjustment?.dayOffset, -1);
assertEqual('true solar cross day keeps late zi day pivot', pillarsOf(trueSolarCrossDay).day, '甲子');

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
  year: trueSolarChengdu.solar.year,
  month: trueSolarChengdu.solar.month,
  day: trueSolarChengdu.solar.day,
  hour: trueSolarChengdu.solar.hour,
  minute: trueSolarChengdu.solar.minute,
  gender: 'male',
  fourPillars: trueSolarChengdu.fourPillars,
  dayMaster: trueSolarChengdu.dayMaster,
  dayMasterElement: trueSolarChengdu.dayMasterElement,
  strongWeak: trueSolarChengdu.strongWeak,
  useGod: trueSolarChengdu.useGod,
  likeGod: trueSolarChengdu.likeGod,
  avoidGod: trueSolarChengdu.avoidGod,
  currentYear: trueSolarChengdu.currentYear,
  sourceCitations: [{
    skillId: 'shaoweihua-zhouyi-corpus',
    sourceName: '邵伟华周易体系',
    usageClass: 'modern_reference',
    priority: 90,
    volume: '四柱预测学入门',
    file: 'shaoweihua-zhouyi-corpus/references/example.txt',
    line: 8,
    query: '用神',
    snippet: '命局取用神，须察日主旺衰。',
  }],
  inputSolar: trueSolarChengdu.inputSolar,
  timeAdjustment: trueSolarChengdu.timeAdjustment,
});
const currentDate = getCurrentDateContext();
assertEqual('bazi current year uses app current date', trueSolarChengdu.currentYear.year, currentDate.year);
assert(!prompt.user.includes('[object Object]'), 'bazi prompt must not serialize pillars as objects');
assert(prompt.user.includes(`当前公历年份：${currentDate.year}`), 'bazi prompt should include current Gregorian year');
assert(prompt.user.includes(`当前系统日期：${currentDate.date}`), 'bazi prompt should include current system date');
assert(prompt.user.includes('年柱: 癸卯'), 'bazi prompt should include readable year pillar');
assert(prompt.user.includes('真太阳时校正'), 'bazi prompt should include true solar time adjustment');
assert(prompt.user.includes('原始输入: 2024 年 1 月 1 日 1:10'), 'bazi prompt should include original input time');
assert(prompt.user.includes('排盘采用: 2024 年 1 月 1 日 0:03'), 'bazi prompt should include adjusted chart time');
assert(prompt.user.includes('【可核验原典短引】'), 'bazi prompt should include corpus citation block when provided');
assert(prompt.user.includes('命局取用神'), 'bazi prompt should include short corpus citation snippet');

let missingLongitudeRejected = false;
try {
  calcBazi(2024, 1, 1, 1, 10, 'male', 'clock', { trueSolarTime: true });
} catch {
  missingLongitudeRejected = true;
}
assert(missingLongitudeRejected, 'true solar time should require longitude');

console.log(JSON.stringify({
  ok: true,
  checks: {
    hourMode: {
      branchZiHour: branchZi.solar.hour,
      lateZiDay: pillarsOf(lateZi).day,
    },
    trueSolarTime: {
      equationOfTimeJan1: Math.round(equationOfTimeMinutes(2024, 1, 1) * 100) / 100,
      chengduInput: trueSolarChengdu.inputSolar,
      chengduAdjusted: trueSolarChengdu.solar,
      chengduPillars: pillarsOf(trueSolarChengdu),
      crossDayAdjusted: trueSolarCrossDay.solar,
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
    trueSolarPromptReadable: true,
    invalidDateRejected,
    missingLongitudeRejected,
  },
}, null, 2));
