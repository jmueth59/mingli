// 八字计算 — 基于 lunar-javascript
// 排出: 四柱 (年月日时) + 大运 + 流年 + 十神 + 用神

import * as lunar from 'lunar-javascript';
import { getCurrentDateContext } from '@/lib/current-time';
const { Solar } = lunar as any;

export interface BaziPillar {
  /** 干支, 如 "甲子" */
  ganzhi: string;
  /** 天干 */
  gan: string;
  /** 地支 */
  zhi: string;
  /** 纳音 */
  nayin: string;
  /** 主星 (天干十神) */
  mainStar: string;
  /** 地支藏干 + 十神 */
  hiddenStars: { gan: string; star: string }[];
  /** 地支十神 (本气) */
  branchStar: string;
}

export interface BaziResult {
  /** 用户输入的出生时间, 未做真太阳时修正 */
  inputSolar: { year: number; month: number; day: number; hour: number; minute: number };
  /** 实际用于排盘的时间。未启用真太阳时时等于 inputSolar */
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  /** 真太阳时校正信息 */
  timeAdjustment?: BaziTimeAdjustment;
  lunar: { year: number; month: number; day: number; hour: number; isLeapMonth: boolean; yearInChinese: string };
  fourPillars: {
    year: BaziPillar;
    month: BaziPillar;
    day: BaziPillar;
    hour: BaziPillar;
  };
  dayMaster: string;             // 日主天干, e.g. "甲"
  dayMasterElement: '木' | '火' | '土' | '金' | '水';
  /** 旺 / 弱 / 中和 */
  strongWeak: '旺' | '弱' | '中和';
  /** 用神 (基于日主强弱推) */
  useGod: string;
  /** 喜神 (次要补益) */
  likeGod: string;
  /** 忌神 (要避免) */
  avoidGod: string;
  /** 大运列表 (前 8 步) */
  dayun: { age: number; year: number; ganzhi: string; gan: string; zhi: string }[];
  /** 当前流年 */
  currentYear: { year: number; ganzhi: string; gan: string; zhi: string };
  /** 五行计数 */
  elementCount: Record<'木' | '火' | '土' | '金' | '水', number>;
  /** 纳音 (年柱) */
  yearNayin: string;
}

export type BaziGender = 'male' | 'female';
export type BaziHourMode = 'clock' | 'branchIndex';

export interface BaziCalcOptions {
  /** 是否按真太阳时修正出生时间。默认 false, 保持历史排盘结果不变。 */
  trueSolarTime?: boolean;
  /** 出生地经度, 东经为正, 西经为负。中国标准时间以东经 120 度为标准经线。 */
  longitude?: number;
  /** 标准经线。北京时间/中国标准时间默认东经 120 度。 */
  standardMeridian?: number;
}

export interface BaziTimeAdjustment {
  enabled: boolean;
  longitude?: number;
  standardMeridian: number;
  equationOfTimeMinutes: number;
  longitudeCorrectionMinutes: number;
  totalCorrectionMinutes: number;
  dayOffset: number;
  method: 'mean-solar-longitude-eot';
}

/** 0-11 时辰支, 跟 iztro 一致 (lunar-javascript 期望 0-23 但能接受 0-12) */
const HOUR_ZHI_MAP: { name: string; start: number; end: number; zhi: string }[] = [
  { name: '子时 (23-01)', start: 23, end: 24, zhi: '子' },
  { name: '丑时 (01-03)', start: 1, end: 3, zhi: '丑' },
  { name: '寅时 (03-05)', start: 3, end: 5, zhi: '寅' },
  { name: '卯时 (05-07)', start: 5, end: 7, zhi: '卯' },
  { name: '辰时 (07-09)', start: 7, end: 9, zhi: '辰' },
  { name: '巳时 (09-11)', start: 9, end: 11, zhi: '巳' },
  { name: '午时 (11-13)', start: 11, end: 13, zhi: '午' },
  { name: '未时 (13-15)', start: 13, end: 15, zhi: '未' },
  { name: '申时 (15-17)', start: 15, end: 17, zhi: '申' },
  { name: '酉时 (17-19)', start: 17, end: 19, zhi: '酉' },
  { name: '戌时 (19-21)', start: 19, end: 21, zhi: '戌' },
  { name: '亥时 (21-23)', start: 21, end: 23, zhi: '亥' },
];

/** 时辰支 → 0-23 钟点 (取中间) */
export function zhiToHour(zhiIndex: number): number {
  const map = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
  return map[zhiIndex] ?? 12;
}

function normalizeHour(hour: number, mode: BaziHourMode): number {
  if (!Number.isInteger(hour)) throw new Error('hour 必须是整数');
  if (mode === 'branchIndex') {
    if (hour < 0 || hour > 11) throw new Error('hour 时辰索引必须是 0-11');
    return zhiToHour(hour);
  }
  if (hour < 0 || hour > 23) throw new Error('hour 必须是 0-23 的小时');
  return hour;
}

function assertValidSolarDate(year: number, month: number, day: number, hour: number, minute: number) {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) throw new Error('year 必须在 1900-2100 之间');
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error('month 必须是 1-12');
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('day 必须是有效日期');
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) throw new Error('minute 必须是 0-59');
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    throw new Error('日期不存在，请检查年月日');
  }
  normalizeHour(hour, 'clock');
}

function assertValidLongitude(longitude: number) {
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('longitude 必须在 -180 到 180 之间');
  }
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86400000) + 1;
}

/** 均时差近似值, 单位分钟。用于真太阳时校正, 误差通常在 1 分钟级别。 */
export function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const n = dayOfYear(year, month, day);
  const b = (2 * Math.PI * (n - 81)) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

function applyTrueSolarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  options?: BaziCalcOptions
): {
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  adjustment?: BaziTimeAdjustment;
} {
  if (!options?.trueSolarTime) {
    return { solar: { year, month, day, hour, minute } };
  }

  const longitude = options.longitude;
  if (longitude === undefined) {
    throw new Error('启用真太阳时需要填写出生地经度');
  }
  assertValidLongitude(longitude);

  const standardMeridian = options.standardMeridian ?? 120;
  assertValidLongitude(standardMeridian);

  const equation = equationOfTimeMinutes(year, month, day);
  const longitudeCorrection = (longitude - standardMeridian) * 4;
  const totalCorrection = equation + longitudeCorrection;
  const inputUtcMs = Date.UTC(year, month - 1, day, hour, minute);
  const adjusted = new Date(inputUtcMs + Math.round(totalCorrection) * 60000);
  const inputDayStart = Date.UTC(year, month - 1, day);
  const adjustedDayStart = Date.UTC(adjusted.getUTCFullYear(), adjusted.getUTCMonth(), adjusted.getUTCDate());

  return {
    solar: {
      year: adjusted.getUTCFullYear(),
      month: adjusted.getUTCMonth() + 1,
      day: adjusted.getUTCDate(),
      hour: adjusted.getUTCHours(),
      minute: adjusted.getUTCMinutes(),
    },
    adjustment: {
      enabled: true,
      longitude,
      standardMeridian,
      equationOfTimeMinutes: Math.round(equation * 100) / 100,
      longitudeCorrectionMinutes: Math.round(longitudeCorrection * 100) / 100,
      totalCorrectionMinutes: Math.round(totalCorrection * 100) / 100,
      dayOffset: Math.round((adjustedDayStart - inputDayStart) / 86400000),
      method: 'mean-solar-longitude-eot',
    },
  };
}

const GAN_ELEMENT: Record<string, '木' | '火' | '土' | '金' | '水'> = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水',
};
const ZHI_ELEMENT: Record<string, '木' | '火' | '土' | '金' | '水'> = {
  '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水',
};
const ZHI_HIDDEN: Record<string, string[]> = {
  '子': ['癸'], '丑': ['己', '癸', '辛'], '寅': ['甲', '丙', '戊'], '卯': ['乙'],
  '辰': ['戊', '乙', '癸'], '巳': ['丙', '戊', '庚'], '午': ['丁', '己'], '未': ['己', '丁', '乙'],
  '申': ['庚', '壬', '戊'], '酉': ['辛'], '戌': ['戊', '辛', '丁'], '亥': ['壬', '甲'],
};

/** 十神 — 相对日主 */
const SHEN_MAP: Record<string, Record<string, string>> = {
  // 日主 五行 -> 不同天干 的十神
  '木': { '甲': '比肩', '乙': '劫财', '丙': '食神', '丁': '伤官', '戊': '偏财', '己': '正财', '庚': '七杀', '辛': '正官', '壬': '偏印', '癸': '正印' },
  '火': { '甲': '正印', '乙': '偏印', '丙': '比肩', '丁': '劫财', '戊': '食神', '己': '伤官', '庚': '偏财', '辛': '正财', '壬': '七杀', '癸': '正官' },
  '土': { '甲': '七杀', '乙': '正官', '丙': '偏印', '丁': '正印', '戊': '比肩', '己': '劫财', '庚': '食神', '辛': '伤官', '壬': '偏财', '癸': '正财' },
  '金': { '甲': '偏财', '乙': '正财', '丙': '七杀', '丁': '正官', '戊': '偏印', '己': '正印', '庚': '比肩', '辛': '劫财', '壬': '食神', '癸': '伤官' },
  '水': { '甲': '食神', '乙': '伤官', '丙': '偏财', '丁': '正财', '戊': '七杀', '己': '正官', '庚': '偏印', '辛': '正印', '壬': '比肩', '癸': '劫财' },
};

function tenShen(dayMaster: string, other: string): string {
  const el = GAN_ELEMENT[dayMaster];
  if (!el) return '';
  return SHEN_MAP[el]?.[other] || '';
}

/** 排八字 */
export function calcBazi(
  year: number,
  month: number,
  day: number,
  hour: number,
  _minute = 0,
  gender: BaziGender = 'male',
  hourMode: BaziHourMode = 'clock',
  options?: BaziCalcOptions
): BaziResult {
  const clockHour = normalizeHour(hour, hourMode);
  assertValidSolarDate(year, month, day, clockHour, _minute);
  const inputSolar = { year, month, day, hour: clockHour, minute: _minute };
  const adjusted = applyTrueSolarTime(year, month, day, clockHour, _minute, options);
  const effectiveSolar = adjusted.solar;
  assertValidSolarDate(effectiveSolar.year, effectiveSolar.month, effectiveSolar.day, effectiveSolar.hour, effectiveSolar.minute);

  const solar = (Solar as any).fromYmdHms(effectiveSolar.year, effectiveSolar.month, effectiveSolar.day, effectiveSolar.hour, effectiveSolar.minute, 0);
  const lunar = solar.getLunar();
  const ec: any = lunar.getEightChar();
  const solarForDay = effectiveSolar.hour === 23 ? solar.next(1) : solar;
  const ecForDay: any = solarForDay.getLunar().getEightChar();

  // 四柱干支
  const yz = ec.getYear();
  const mz = ec.getMonth();
  const dz = ecForDay.getDay();
  const hz = ec.getTime();

  const dayGan = dz[0]; // 日主
  const dayElement = GAN_ELEMENT[dayGan] || '木';

  const pillars: BaziResult['fourPillars'] = {
    year: buildPillar(yz, dayGan),
    month: buildPillar(mz, dayGan),
    day: buildPillar(dz, dayGan),
    hour: buildPillar(hz, dayGan),
  };

  // 五行计数
  const elementCount: BaziResult['elementCount'] = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of Object.values(pillars)) {
    elementCount[GAN_ELEMENT[p.gan] || '土']++;
    for (const h of p.hiddenStars) {
      elementCount[GAN_ELEMENT[h.gan] || '土']++;
    }
  }

  // 旺衰: 月令主气 + 日主同类 vs 异类
  const monthBranch = mz[1];
  const monthElement = ZHI_ELEMENT[monthBranch];
  const monthStrongElement = monthElement;

  const myCount = elementCount[dayElement];
  const totalHidden = Object.values(pillars).reduce((s, p) => s + p.hiddenStars.length, 0);
  const total = 4 + totalHidden; // 4 干 + 所有藏干

  let strongWeak: '旺' | '弱' | '中和';
  if (myCount >= total * 0.4) strongWeak = '旺';
  else if (myCount <= total * 0.2) strongWeak = '弱';
  else strongWeak = '中和';

  // 用神推断: 旺则克泄 (用官杀 / 食伤), 弱则生扶 (用印比)
  const shengElement: Record<string, string> = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
  const keElement: Record<string, string> = { 木: '金', 火: '水', 土: '木', 金: '火', 水: '土' };
  // 反: 水生木, 我是木, 生我者水
  const isGeneratingMe: Record<string, string> = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
  const sameAsMe = dayElement;
  const isWeakeningMe = keElement[dayElement]; // 我克

  let useGod = '';
  let likeGod = '';
  let avoidGod = '';

  if (strongWeak === '旺') {
    // 旺: 用官杀 (克我) + 食伤 (泄我) + 财 (耗我)
    useGod = `${keElement[dayElement]} (克)`; // 我克 -> 财
    likeGod = `${isWeakeningMe} (克)`;
    avoidGod = `${isGeneratingMe[dayElement]} (生) + ${sameAsMe} (比劫)`; // 忌印比
  } else if (strongWeak === '弱') {
    // 弱: 用印 (生我) + 比劫 (助我)
    useGod = `${isGeneratingMe[dayElement]} (生)`;
    likeGod = `${sameAsMe} (比劫)`;
    avoidGod = `${keElement[dayElement]} (克) + ${shengElement[dayElement]} (泄)`;
  } else {
    // 中和: 看月令,顺势
    useGod = `${monthStrongElement} (顺势)`;
    likeGod = isGeneratingMe[dayElement] === monthStrongElement ? sameAsMe : isGeneratingMe[dayElement];
    avoidGod = keElement[dayElement];
  }

  const dayun: BaziResult['dayun'] = [];
  const yun = ec.getYun(gender === 'male' ? 1 : 0);
  for (const d of yun.getDaYun().slice(1, 9)) {
    const gz = d.getGanZhi();
    if (!gz) continue;
    dayun.push({
      age: d.getStartAge(),
      year: d.getStartYear(),
      ganzhi: gz,
      gan: gz[0],
      zhi: gz[1] || '',
    });
  }

  // 当前流年
  const now = getCurrentDateContext();
  const curYearSolar = Solar.fromYmd(now.year, now.month, now.day);
  const curYearLunar = curYearSolar.getLunar();
  const curYearGZ = (curYearLunar as any).getYearInGanZhi?.() || (curYearLunar as any).getYearInGanZhi;

  return {
    inputSolar,
    solar: effectiveSolar,
    timeAdjustment: adjusted.adjustment,
    lunar: {
      year: lunar.getYear(),
      month: lunar.getMonth(),
      day: lunar.getDay(),
      hour: effectiveSolar.hour,
      isLeapMonth: (lunar as any).isLeapMonth?.() || false,
      yearInChinese: lunar.getYearInChinese(),
    },
    fourPillars: pillars,
    dayMaster: dayGan,
    dayMasterElement: dayElement,
    strongWeak,
    useGod,
    likeGod,
    avoidGod,
    dayun,
    currentYear: {
      year: now.year,
      ganzhi: curYearGZ,
      gan: curYearGZ[0],
      zhi: curYearGZ[1] || '',
    },
    elementCount,
    yearNayin: pillars.year.nayin,
  };
}

function buildPillar(ganzhi: string, dayGan: string): BaziPillar {
  const gan = ganzhi[0];
  const zhi = ganzhi[1] || '';
  const hidden = ZHI_HIDDEN[zhi] || [];
  return {
    ganzhi,
    gan,
    zhi,
    nayin: getNayin(ganzhi),
    mainStar: tenShen(dayGan, gan),
    hiddenStars: hidden.map((g) => ({ gan: g, star: tenShen(dayGan, g) })),
    branchStar: tenShen(dayGan, hidden[0] || ''),
  };
}

/** 纳音 (60 甲子) */
const NAYIN_60: Record<string, string> = {
  '甲子': '海中金', '乙丑': '海中金', '丙寅': '炉中火', '丁卯': '炉中火', '戊辰': '大林木', '己巳': '大林木',
  '庚午': '路旁土', '辛未': '路旁土', '壬申': '剑锋金', '癸酉': '剑锋金', '甲戌': '山头火', '乙亥': '山头火',
  '丙子': '涧下水', '丁丑': '涧下水', '戊寅': '城头土', '己卯': '城头土', '庚辰': '白蜡金', '辛巳': '白蜡金',
  '壬午': '杨柳木', '癸未': '杨柳木', '甲申': '泉中水', '乙酉': '泉中水', '丙戌': '屋上土', '丁亥': '屋上土',
  '戊子': '霹雳火', '己丑': '霹雳火', '庚寅': '松柏木', '辛卯': '松柏木', '壬辰': '长流水', '癸巳': '长流水',
  '甲午': '沙中金', '乙未': '沙中金', '丙申': '山下火', '丁酉': '山下火', '戊戌': '平地木', '己亥': '平地木',
  '庚子': '壁上土', '辛丑': '壁上土', '壬寅': '金箔金', '癸卯': '金箔金', '甲辰': '覆灯火', '乙巳': '覆灯火',
  '丙午': '天河水', '丁未': '天河水', '戊申': '大驿土', '己酉': '大驿土', '庚戌': '钗钏金', '辛亥': '钗钏金',
  '壬子': '桑柘木', '癸丑': '桑柘木', '甲寅': '大溪水', '乙卯': '大溪水', '丙辰': '沙中土', '丁巳': '沙中土',
  '戊午': '天上火', '己未': '天上火', '庚申': '石榴木', '辛酉': '石榴木', '壬戌': '大海水', '癸亥': '大海水',
};
function getNayin(ganzhi: string): string {
  return NAYIN_60[ganzhi] || '';
}

/** 12 时辰 name list (前端 select 用) */
export const HOURS_LIST = HOUR_ZHI_MAP.map((h, idx) => ({
  index: idx,
  name: h.name,
  zhi: h.zhi,
  hour: zhiToHour(idx),
}));
