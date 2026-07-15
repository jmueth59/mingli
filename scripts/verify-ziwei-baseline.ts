import { generateChart } from '../src/lib/ziwei/algorithm';
import { createChart, formatChartResult } from '../src/lib/ziwei-skill/calculator/yiqi-core';
import { buildZiweiCorpusQueries } from '../src/lib/corpus';
import { getCurrentDateContext } from '../src/lib/current-time';
import {
  DEFAULT_BIRTH_LONGITUDE,
  generateLocationAdjustedZiweiChart,
} from '../src/lib/ziwei/time-policy';

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

function assertEqual<T>(label: string, actual: T, expected: T) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function mainStarFromOldChart(input: Parameters<typeof generateChart>[0]) {
  const chart = generateChart(input);
  const ming = chart.palaces.find((p) => p.isMingGong);
  return {
    mingBranch: BRANCHES[chart.mingGongBranch],
    shenBranch: BRANCHES[chart.shenGongBranch],
    ziweiBranch: BRANCHES[chart.ziweiPos],
    mingStars: ming?.stars.filter((s) => s.type === 'major').map((s) => s.name).join('·') || '',
  };
}

function summaryFromSkillChart(input: Parameters<typeof createChart>[0]) {
  const chart = createChart(input);
  if (!chart.ziwei.siZhu) {
    throw new Error('skill chart missing siZhu');
  }
  const ming = chart.ziwei.gongs.find((g) => g.gong === '命宫');
  const secondGong = chart.ziwei.gongs.find((g) => g.gong === '兄弟宫');
  const ziweiGong = chart.ziwei.gongs.find((g) => g.mainStars.includes('紫微'));
  return {
    lunarYearGanZhi: `${chart.ziwei.siZhu.year.gan}${chart.ziwei.siZhu.year.zhi}`,
    yinYang: chart.ziwei.yinYang,
    mingBranch: ming?.dizhi || '',
    shenBranch: BRANCHES[chart.ziwei.shenGongIndex],
    ziweiBranch: ziweiGong?.dizhi || '',
    mingStars: ming?.mainStars.join('·') || '',
    mingDaXian: ming?.daXian ? `${ming.daXian.startAge}-${ming.daXian.endAge}` : '',
    secondDaXian: secondGong?.daXian ? `${secondGong.daXian.startAge}-${secondGong.daXian.endAge}` : '',
  };
}

function run() {
  const oldEarlyZi = mainStarFromOldChart({ year: 2000, month: 1, day: 1, hour: 0, gender: 'male' });
  const oldLateZi = mainStarFromOldChart({ year: 2000, month: 1, day: 1, hour: 12, gender: 'male' });

  assertEqual('old early zi ming star', oldEarlyZi.mingStars, '天机');
  assertEqual('old late zi ming star', oldLateZi.mingStars, '破军');
  assertEqual('old late zi ziwei branch', oldLateZi.ziweiBranch, '寅');

  const skillNoonBeforeLunarNewYear = summaryFromSkillChart({
    year: 2000,
    month: 1,
    day: 1,
    hour: 11,
    minute: 0,
    gender: 'male',
    isLunar: false,
    timeZone: 8,
  });

  assertEqual('skill lunar year gan-zhi before CNY', skillNoonBeforeLunarNewYear.lunarYearGanZhi, '己卯');
  assertEqual('skill yin-yang before CNY uses lunar year stem', skillNoonBeforeLunarNewYear.yinYang, '阴男');
  assertEqual('skill second da-xian direction for yin male', skillNoonBeforeLunarNewYear.secondDaXian, '15-24');

  const skillLateZi = summaryFromSkillChart({
    year: 2000,
    month: 1,
    day: 1,
    hour: 23,
    minute: 0,
    gender: 'male',
    isLunar: false,
    timeZone: 8,
  });

  assertEqual('skill late zi ming star', skillLateZi.mingStars, '破军');
  assertEqual('skill late zi ziwei branch', skillLateZi.ziweiBranch, '寅');

  const anKangTrueSolar = createChart({
    year: 1980,
    month: 10,
    day: 23,
    hour: 1,
    minute: 23,
    gender: 'male',
    isLunar: false,
    timeZone: 8,
    trueSolarTime: true,
    longitude: 109,
    standardMeridian: 120,
  });
  assertEqual('true solar adjusted hour crosses from chou to zi', anKangTrueSolar.effectiveBirthInfo?.hour, 0);
  assertEqual('true solar adjusted minute keeps minute precision', anKangTrueSolar.effectiveBirthInfo?.minute, 55);
  assertEqual('true solar longitude correction', anKangTrueSolar.timeAdjustment?.longitudeCorrectionMinutes, -44);
  assertEqual('true solar changes ziwei hour branch', anKangTrueSolar.ziwei.siZhu?.hour.zhi, '子');

  const adjustedZiweiEntry = generateLocationAdjustedZiweiChart({
    year: 1980,
    month: 10,
    day: 23,
    hour: 1,
    minute: 23,
    gender: 'male',
    longitude: 109,
    timeZone: 8,
    standardMeridian: 120,
  });
  assertEqual('ziwei entry uses adjusted day', adjustedZiweiEntry.effectiveBirthInfo.day, 23);
  assertEqual('ziwei entry uses adjusted hour', adjustedZiweiEntry.effectiveBirthInfo.hour, 0);
  assertEqual('ziwei entry uses adjusted minute', adjustedZiweiEntry.effectiveBirthInfo.minute, 55);
  assertEqual('ziwei entry uses adjusted ming palace', BRANCHES[adjustedZiweiEntry.mingGongBranch], '戌');

  const defaultLocationEntry = generateLocationAdjustedZiweiChart({
    year: 1990,
    month: 6,
    day: 15,
    hour: 13,
    minute: 0,
    gender: 'male',
  });
  assertEqual('ziwei entry default longitude', defaultLocationEntry.timeAdjustment.longitude, DEFAULT_BIRTH_LONGITUDE);

  const leapMonthChart = createChart({
    year: 2023,
    month: 3,
    day: 23,
    hour: 10,
    minute: 0,
    gender: 'female',
    isLunar: false,
    timeZone: 8,
  });
  assertEqual('skill leap month keeps positive month', leapMonthChart.ziwei.lunarDate?.month, 2);
  assertEqual('skill leap month flag', leapMonthChart.ziwei.lunarDate?.isLeapMonth, true);
  const currentDate = getCurrentDateContext();
  const currentAge = currentDate.year - leapMonthChart.ziwei.birthInfo.year + 1;
  const currentDaXianGong = leapMonthChart.ziwei.gongs.find((g) => g.daXian?.isCurrent);
  if (!currentDaXianGong?.daXian || currentAge < currentDaXianGong.daXian.startAge || currentAge > currentDaXianGong.daXian.endAge) {
    throw new Error(`current da-xian should use app current year ${currentDate.year}`);
  }

  const leapMonthFromLunarInput = summaryFromSkillChart({
    year: 2023,
    month: -2,
    day: 2,
    hour: 10,
    minute: 0,
    gender: 'female',
    isLunar: true,
    timeZone: 8,
  });
  const leapMonthFromSolarInput = summaryFromSkillChart({
    year: 2023,
    month: 3,
    day: 23,
    hour: 10,
    minute: 0,
    gender: 'female',
    isLunar: false,
    timeZone: 8,
  });
  assertEqual('lunar leap input matches solar equivalent ming branch', leapMonthFromLunarInput.mingBranch, leapMonthFromSolarInput.mingBranch);
  assertEqual('lunar leap input matches solar equivalent ming stars', leapMonthFromLunarInput.mingStars, leapMonthFromSolarInput.mingStars);
  assertEqual('lunar leap input matches solar equivalent ziwei branch', leapMonthFromLunarInput.ziweiBranch, leapMonthFromSolarInput.ziweiBranch);

  const lunarCrossYear = createChart({
    year: 2023,
    month: 12,
    day: 25,
    hour: 10,
    minute: 0,
    gender: 'male',
    isLunar: true,
    timeZone: 8,
  });
  const solarCrossYear = createChart({
    year: 2024,
    month: 2,
    day: 4,
    hour: 10,
    minute: 0,
    gender: 'male',
    isLunar: false,
    timeZone: 8,
  });
  assertEqual('lunar cross-year input matches solar current age', lunarCrossYear.ziwei.gongs[0]?.daXian?.startAge, solarCrossYear.ziwei.gongs[0]?.daXian?.startAge);
  assertEqual('lunar cross-year input matches solar ming branch', lunarCrossYear.ziwei.gongs[0]?.dizhi, solarCrossYear.ziwei.gongs[0]?.dizhi);

  const formatted = formatChartResult(createChart({
    year: 2000,
    month: 1,
    day: 1,
    hour: 11,
    minute: 0,
    gender: 'male',
    isLunar: false,
    timeZone: 8,
  }));
  if (!formatted.includes('身宫: 午宫')) {
    throw new Error('formatChartResult should display shen gong by dizhi index');
  }
  const corpusQueries = buildZiweiCorpusQueries({ chartJson: leapMonthChart });
  if (!corpusQueries.includes('命宫') || corpusQueries.some((query) => typeof query !== 'string')) {
    throw new Error('buildZiweiCorpusQueries should return string queries only');
  }

  console.log(JSON.stringify({
    ok: true,
    checks: {
      oldEarlyZi,
      oldLateZi,
      skillNoonBeforeLunarNewYear,
      skillLateZi,
      anKangTrueSolar: {
        effectiveBirthInfo: anKangTrueSolar.effectiveBirthInfo,
        timeAdjustment: anKangTrueSolar.timeAdjustment,
        hourPillar: anKangTrueSolar.ziwei.siZhu?.hour,
      },
      unifiedZiweiEntry: {
        effectiveBirthInfo: adjustedZiweiEntry.effectiveBirthInfo,
        mingBranch: BRANCHES[adjustedZiweiEntry.mingGongBranch],
        defaultLongitude: defaultLocationEntry.timeAdjustment.longitude,
      },
      leapMonth: {
        lunarDate: leapMonthChart.ziwei.lunarDate,
        fromLunarInput: leapMonthFromLunarInput,
        fromSolarInput: leapMonthFromSolarInput,
      },
      lunarCrossYear: {
        lunarInputBirthYear: lunarCrossYear.ziwei.birthInfo.year,
        lunarInputMingBranch: lunarCrossYear.ziwei.gongs[0]?.dizhi,
        solarEquivalentMingBranch: solarCrossYear.ziwei.gongs[0]?.dizhi,
      },
    },
  }, null, 2));
}

run();
