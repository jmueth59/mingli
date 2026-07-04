// 黄历 — 基于 lunar-javascript
// 输出: 今日宜忌 + 冲煞 + 彭祖百忌 + 胎神 + 28 宿 + 12 时辰吉凶

import * as lunar from 'lunar-javascript';

export interface HourlyLuck {
  index: number;        // 0-11 (子丑寅卯辰巳午未申酉戌亥)
  zhi: string;          // 子/丑/...
  range: string;        // "23-01"
  yi: string[];         // 宜
  ji: string[];         // 忌
  /** 简化吉凶: 吉/平/凶 */
  luck: '吉' | '平' | '凶';
}

export interface HuangliResult {
  solar: { year: number; month: number; day: number };
  lunar: {
    yearInChinese: string;     // 丙午
    monthInChinese: string;    // 五月
    dayInChinese: string;      // 初十
    yearShengXiao: string;     // 马
    monthShengXiao: string;
    dayShengXiao: string;      // 鼠
    ganzhi: string;            // 丙午年 甲午月 癸亥日
  };
  yi: string[];                 // 宜
  ji: string[];                 // 忌
  chong: string;                // (癸亥)猪
  sha: string;                  // 东
  /** 28 宿 + 吉凶 */
  xiu: { name: string; luck: string };
  pengzu: { gan: string; zhi: string };
  /** 胎神 + 五行 */
  position: { tai: string; fu: string };
  wuxing: string;
  /** 12 时辰吉凶 */
  hours: HourlyLuck[];
}

const ZHI_LIST = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZHI_RANGE = [
  '23-01', '01-03', '03-05', '05-07', '07-09', '09-11',
  '11-13', '13-15', '15-17', '17-19', '19-21', '21-23',
];
const ZHI_SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

function luckFromYiJi(yi: string[], ji: string[]): '吉' | '平' | '凶' {
  if (ji.length === 0) return '吉';
  if (ji.length >= 3 || ji.some((j) => /嫁娶|动土|安葬/.test(j))) return '凶';
  return '平';
}

function assertValidSolarDate(year: number, month: number, day: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error('date must use integer year/month/day');
  }
  if (year < 1900 || year > 2100) {
    throw new Error('year must be between 1900 and 2100');
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  const isValid = date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
  if (!isValid) {
    throw new Error('invalid Gregorian date');
  }
}

export function getHuangliDateKey(date: Date = new Date(), timeZone = 'Asia/Shanghai'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new Error('failed to format huangli date key');
  }
  return `${year}-${month}-${day}`;
}

export function getHuangli(year: number, month: number, day: number): HuangliResult {
  assertValidSolarDate(year, month, day);

  const Solar = (lunar as any).Solar;
  const s = Solar.fromYmd(year, month, day);
  const l1 = s.getLunar();

  const yi: string[] = (l1.getDayYi && l1.getDayYi()) || [];
  const ji: string[] = (l1.getDayJi && l1.getDayJi()) || [];

  // 12 时辰
  const hours: HourlyLuck[] = [];
  for (let i = 0; i < 12; i++) {
    let hYi: string[] = [];
    let hJi: string[] = [];
    try {
      hYi = l1.getTimeYi ? (l1.getTimeYi(i) || []) : [];
      hJi = l1.getTimeJi ? (l1.getTimeJi(i) || []) : [];
    } catch (_e) {
      hYi = [];
      hJi = [];
    }
    hours.push({
      index: i,
      zhi: ZHI_LIST[i],
      range: ZHI_RANGE[i],
      yi: hYi,
      ji: hJi,
      luck: luckFromYiJi(hYi, hJi),
    });
  }

  return {
    solar: { year, month, day },
    lunar: {
      yearInChinese: l1.getYearInChinese?.() || '',
      monthInChinese: l1.getMonthInChinese?.() || '',
      dayInChinese: l1.getDayInChinese?.() || '',
      yearShengXiao: l1.getYearShengXiao?.() || '',
      monthShengXiao: l1.getMonthShengXiao?.() || '',
      dayShengXiao: l1.getDayShengXiao?.() || '',
      ganzhi: `${l1.getYearInGanZhi?.() || ''}年 ${l1.getMonthInGanZhi?.() || ''}月 ${l1.getDayInGanZhi?.() || ''}日`,
    },
    yi,
    ji,
    chong: l1.getDayChongDesc?.() || '',
    sha: l1.getDaySha?.() || '',
    xiu: {
      name: l1.getXiu?.() || '',
      luck: l1.getXiuLuck?.() || '',
    },
    pengzu: {
      gan: l1.getPengZuGan?.() || '',
      zhi: l1.getPengZuZhi?.() || '',
    },
    position: {
      tai: l1.getDayPositionTai?.() || '',
      fu: l1.getDayPositionFu?.() || '',
    },
    wuxing: l1.getDayWuXing?.() || '',
    hours,
  };
}

export function getTodayHuangli(): HuangliResult {
  const [year, month, day] = getHuangliDateKey().split('-').map(Number);
  return getHuangli(year, month, day);
}

export const HOURS_META = ZHI_LIST.map((z, i) => ({
  index: i,
  zhi: z,
  range: ZHI_RANGE[i],
  shengxiao: ZHI_SHENGXIAO[i],
}));
