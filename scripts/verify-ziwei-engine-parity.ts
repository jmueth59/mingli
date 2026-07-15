import { generateChart } from '../src/lib/ziwei/algorithm';
import { createChart } from '../src/lib/ziwei-skill/calculator/yiqi-core';
import { clockHourToIztroIndex } from '../src/lib/ziwei/time-policy';

const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'] as const;

type Gender = 'male'|'female';
type CaseInput = {
  id: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: Gender;
  trueSolarTime?: boolean;
  longitude?: number;
  standardMeridian?: number;
};

type Difference = {
  caseId: string;
  field: string;
  iztro: unknown;
  yiqi: unknown;
};

const CASES: CaseInput[] = [
  { id: 'standard_male_1980', year: 1980, month: 10, day: 23, hour: 1, minute: 23, gender: 'male' },
  { id: 'early_zi_male_2000', year: 2000, month: 1, day: 1, hour: 0, minute: 0, gender: 'male' },
  { id: 'late_zi_male_2000', year: 2000, month: 1, day: 1, hour: 23, minute: 0, gender: 'male' },
  { id: 'leap_month_female_2023', year: 2023, month: 3, day: 23, hour: 10, minute: 0, gender: 'female' },
  { id: 'lichun_male_2024', year: 2024, month: 2, day: 4, hour: 10, minute: 0, gender: 'male' },
  { id: 'summer_female_1990', year: 1990, month: 6, day: 15, hour: 12, minute: 0, gender: 'female' },
  { id: 'yin_year_male_1979', year: 1979, month: 5, day: 4, hour: 6, minute: 0, gender: 'male' },
  {
    id: 'ankang_true_solar_1980',
    year: 1980,
    month: 10,
    day: 23,
    hour: 1,
    minute: 23,
    gender: 'male',
    trueSolarTime: true,
    longitude: 109,
    standardMeridian: 120,
  },
];

function normalizePalaceName(name: string): string {
  if (name === '仆役') return '交友宫';
  return name.endsWith('宫') ? name : `${name}宫`;
}

function sorted(values: string[]): string[] {
  return [...values].sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

function compare(differences: Difference[], caseId: string, field: string, iztro: unknown, yiqi: unknown) {
  if (JSON.stringify(iztro) !== JSON.stringify(yiqi)) {
    differences.push({ caseId, field, iztro, yiqi });
  }
}

function oldKeySummary(chart: ReturnType<typeof generateChart>) {
  const ming = chart.palaces.find((palace) => palace.isMingGong);
  return {
    mingGongBranch: BRANCHES[chart.mingGongBranch],
    shenGongBranch: BRANCHES[chart.shenGongBranch],
    wuXingJu: chart.wuxingJuName,
    mingGongMainStars: sorted(ming?.stars.filter((star) => star.type === 'major').map((star) => star.name) ?? []),
  };
}

function yiqiKeySummary(chart: ReturnType<typeof createChart>) {
  const ming = chart.ziwei.gongs.find((palace) => palace.gong === '命宫');
  return {
    mingGongBranch: BRANCHES[chart.ziwei.mingGongIndex],
    shenGongBranch: BRANCHES[chart.ziwei.shenGongIndex],
    wuXingJu: chart.ziwei.wuXingJu?.name,
    mingGongMainStars: sorted(ming?.mainStars ?? []),
  };
}

function runCase(input: CaseInput) {
  const yiqiResult = createChart({
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    gender: input.gender,
    isLunar: false,
    timeZone: 8,
    trueSolarTime: input.trueSolarTime,
    longitude: input.longitude,
    standardMeridian: input.standardMeridian,
  });
  const effective = yiqiResult.effectiveBirthInfo ?? yiqiResult.inputBirthInfo;
  if (!effective) throw new Error(`${input.id}: yiqi-core 未返回有效出生时间`);

  const iztroTimeIndex = clockHourToIztroIndex(effective.hour);
  const rawTimeIndex = clockHourToIztroIndex(input.hour);
  const iztroResult = generateChart({
    year: effective.year,
    month: effective.month,
    day: effective.day,
    hour: iztroTimeIndex,
    gender: input.gender,
  });

  const iztroByBranch = new Map(iztroResult.palaces.map((palace) => [BRANCHES[palace.branch], palace]));
  const yiqiByBranch = new Map(yiqiResult.ziwei.gongs.map((palace) => [palace.dizhi, palace]));
  const differences: Difference[] = [];

  compare(differences, input.id, 'mingGongBranch', BRANCHES[iztroResult.mingGongBranch], BRANCHES[yiqiResult.ziwei.mingGongIndex]);
  compare(differences, input.id, 'shenGongBranch', BRANCHES[iztroResult.shenGongBranch], BRANCHES[yiqiResult.ziwei.shenGongIndex]);
  compare(differences, input.id, 'wuXingJuNumber', iztroResult.wuxingJu, yiqiResult.ziwei.wuXingJu?.number);
  compare(differences, input.id, 'wuXingJuName', iztroResult.wuxingJuName, yiqiResult.ziwei.wuXingJu?.name);

  const yiqiLunar = yiqiResult.ziwei.lunarDate;
  compare(differences, input.id, 'lunarYear', iztroResult.lunarInfo.lunarYear, yiqiLunar?.year);
  compare(differences, input.id, 'lunarMonth', Math.abs(iztroResult.lunarInfo.lunarMonth), yiqiLunar?.month);
  compare(differences, input.id, 'lunarDay', iztroResult.lunarInfo.lunarDay, yiqiLunar?.day);
  compare(differences, input.id, 'isLeapMonth', iztroResult.lunarInfo.isLeapMonth, yiqiLunar?.isLeapMonth ?? false);

  for (const branch of BRANCHES) {
    const iztroPalace = iztroByBranch.get(branch);
    const yiqiPalace = yiqiByBranch.get(branch);
    compare(differences, input.id, `palace.${branch}.present`, Boolean(iztroPalace), Boolean(yiqiPalace));
    if (!iztroPalace || !yiqiPalace) continue;

    compare(differences, input.id, `palace.${branch}.name`, normalizePalaceName(iztroPalace.name), yiqiPalace.gong);
    compare(
      differences,
      input.id,
      `palace.${branch}.mainStars`,
      sorted(iztroPalace.stars.filter((star) => star.type === 'major').map((star) => star.name)),
      sorted(yiqiPalace.mainStars)
    );
    compare(
      differences,
      input.id,
      `palace.${branch}.siHua`,
      sorted(iztroPalace.stars.filter((star) => star.siHua).map((star) => `${star.name}${star.siHua}`)),
      sorted(yiqiPalace.sihua.map(({ star, hua }) => `${star}${hua.replace(/^化/, '')}`))
    );
    compare(
      differences,
      input.id,
      `palace.${branch}.daXian`,
      iztroPalace.daXianAge ?? null,
      yiqiPalace.daXian ? [yiqiPalace.daXian.startAge, yiqiPalace.daXian.endAge] : null
    );
  }

  const iztroZiweiBranch = BRANCHES[iztroResult.ziweiPos];
  const yiqiZiweiBranch = yiqiResult.ziwei.gongs.find((palace) => palace.mainStars.includes('紫微'))?.dizhi;
  compare(differences, input.id, 'ziweiStarBranch', iztroZiweiBranch, yiqiZiweiBranch);

  const timePolicyChangesPalaceInput = rawTimeIndex !== iztroTimeIndex || input.day !== effective.day;
  const timePolicyImpact = timePolicyChangesPalaceInput
    ? {
        rawClockChart: oldKeySummary(generateChart({
          year: input.year,
          month: input.month,
          day: input.day,
          hour: rawTimeIndex,
          gender: input.gender,
        })),
        effectiveTimeChart: yiqiKeySummary(yiqiResult),
      }
    : undefined;

  return {
    id: input.id,
    originalClock: `${input.year}-${String(input.month).padStart(2, '0')}-${String(input.day).padStart(2, '0')} ${String(input.hour).padStart(2, '0')}:${String(input.minute).padStart(2, '0')}`,
    effectiveClock: `${effective.year}-${String(effective.month).padStart(2, '0')}-${String(effective.day).padStart(2, '0')} ${String(effective.hour).padStart(2, '0')}:${String(effective.minute).padStart(2, '0')}`,
    rawTimeIndex,
    effectiveTimeIndex: iztroTimeIndex,
    timePolicyChangesPalaceInput,
    timePolicyImpact,
    comparedFields: 9 + BRANCHES.length * 5,
    differences,
  };
}

const cases = CASES.map(runCase);
const differences = cases.flatMap((item) => item.differences);
const result = {
  ok: differences.length === 0,
  scope: '同一有效出生时间下比较 iztro 与 yiqi-core；真太阳时先由 yiqi-core 统一校正，再把有效时间传给 iztro。',
  caseCount: cases.length,
  comparedFieldCount: cases.reduce((total, item) => total + item.comparedFields, 0),
  timePolicyDifferences: cases
    .filter((item) => item.timePolicyChangesPalaceInput)
    .map(({ id, originalClock, effectiveClock, rawTimeIndex, effectiveTimeIndex, timePolicyImpact }) => ({
      id,
      originalClock,
      effectiveClock,
      rawTimeIndex,
      effectiveTimeIndex,
      timePolicyImpact,
    })),
  differences,
  cases: cases.map(({ differences: caseDifferences, timePolicyImpact: _timePolicyImpact, ...item }) => ({
    ...item,
    differenceCount: caseDifferences.length,
  })),
};

console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exitCode = 1;
