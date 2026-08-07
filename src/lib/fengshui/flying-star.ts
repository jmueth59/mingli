import * as lunar from 'lunar-javascript';

const { Solar } = lunar as any;

export const FLYING_STAR_METHOD_VERSION = 'annual-nine-palace-lichun-v1' as const;

export type FlyingStarDirection = '中' | '西北' | '西' | '东北' | '南' | '北' | '西南' | '东' | '东南';
export type FlyingStarElement = '水' | '土' | '木' | '金' | '火';

export interface FlyingStarInput {
  date: string;
  question?: string;
}

export interface FlyingStarDefinition {
  number: number;
  name: string;
  shortName: string;
  element: FlyingStarElement;
  colorLabel: string;
}

export interface FlyingStarPalace {
  flightOrder: number;
  direction: FlyingStarDirection;
  palaceNumber: number;
  palaceName: string;
  star: FlyingStarDefinition;
}

export interface FlyingStarResult {
  method: {
    id: typeof FLYING_STAR_METHOD_VERSION;
    evidenceGrade: 'named-cultural-method';
    yearBoundary: 'exact-lichun-china-standard-time-date-at-noon';
    centerRule: 'eleven-minus-digital-root-wrapped-one-to-nine';
    flightDirection: 'forward';
    annualBoardOnly: true;
    outcomeClaims: false;
  };
  inputDate: string;
  boundary: {
    liChun: string;
    effectiveYear: number;
    timeZone: 'Asia/Shanghai';
    sampleTime: '12:00:00';
    sameDayBoundary: boolean;
  };
  period: {
    number: number;
    startYear: number;
    endYear: number;
  };
  centerStar: FlyingStarDefinition;
  palaces: FlyingStarPalace[];
  flightPath: FlyingStarDirection[];
  displayOrientation: 'traditional-south-up';
  limitations: string[];
}

const FLIGHT_PATH: FlyingStarDirection[] = ['中', '西北', '西', '东北', '南', '北', '西南', '东', '东南'];

const PALACE_NUMBER: Record<FlyingStarDirection, number> = {
  中: 5,
  西北: 6,
  西: 7,
  东北: 8,
  南: 9,
  北: 1,
  西南: 2,
  东: 3,
  东南: 4,
};

const PALACE_NAME: Record<FlyingStarDirection, string> = {
  中: '中宫',
  西北: '乾宫',
  西: '兑宫',
  东北: '艮宫',
  南: '离宫',
  北: '坎宫',
  西南: '坤宫',
  东: '震宫',
  东南: '巽宫',
};

const STARS: Record<number, FlyingStarDefinition> = {
  1: { number: 1, name: '一白贪狼', shortName: '一白', element: '水', colorLabel: '白' },
  2: { number: 2, name: '二黑巨门', shortName: '二黑', element: '土', colorLabel: '黑' },
  3: { number: 3, name: '三碧禄存', shortName: '三碧', element: '木', colorLabel: '碧' },
  4: { number: 4, name: '四绿文曲', shortName: '四绿', element: '木', colorLabel: '绿' },
  5: { number: 5, name: '五黄廉贞', shortName: '五黄', element: '土', colorLabel: '黄' },
  6: { number: 6, name: '六白武曲', shortName: '六白', element: '金', colorLabel: '白' },
  7: { number: 7, name: '七赤破军', shortName: '七赤', element: '金', colorLabel: '赤' },
  8: { number: 8, name: '八白左辅', shortName: '八白', element: '土', colorLabel: '白' },
  9: { number: 9, name: '九紫右弼', shortName: '九紫', element: '火', colorLabel: '紫' },
};

function parseDate(value: string): { year: number; month: number; day: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('date must use YYYY-MM-DD');
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1900 || year > 2100) throw new Error('date year must be between 1900 and 2100');
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error('invalid Gregorian date');
  }
  return { year, month, day };
}

function timestamp(parts: number[]): number {
  return Date.UTC(parts[0], parts[1] - 1, parts[2], parts[3] || 0, parts[4] || 0, parts[5] || 0);
}

function parseSolarTimestamp(value: string): number[] {
  const parts = value.match(/\d+/g)?.map(Number);
  if (!parts || parts.length < 6) throw new Error('calendar library returned an invalid solar timestamp');
  return parts;
}

function wrapStar(value: number): number {
  return ((value - 1) % 9 + 9) % 9 + 1;
}

function digitalRoot(value: number): number {
  let current = value;
  while (current > 9) {
    current = String(current).split('').reduce((sum, digit) => sum + Number(digit), 0);
  }
  return current;
}

export function annualCenterStar(year: number): number {
  if (!Number.isInteger(year)) throw new Error('year must be an integer');
  return wrapStar(11 - digitalRoot(year));
}

function periodForYear(year: number): FlyingStarResult['period'] {
  const cycleOffset = ((year - 1864) % 180 + 180) % 180;
  const number = Math.floor(cycleOffset / 20) + 1;
  const cycleStart = year - cycleOffset;
  const startYear = cycleStart + (number - 1) * 20;
  return { number, startYear, endYear: startYear + 19 };
}

export function calcFlyingStar(input: FlyingStarInput): FlyingStarResult {
  const { year, month, day } = parseDate(input.date);
  const lunarDate = Solar.fromYmdHms(year, month, day, 12, 0, 0).getLunar();
  const liChunSolar = lunarDate.getJieQiTable()['立春'];
  if (!liChunSolar) throw new Error('calendar library did not return Li Chun');

  const liChun = liChunSolar.toYmdHms();
  const liChunParts = parseSolarTimestamp(liChun);
  const selectedNoon = timestamp([year, month, day, 12, 0, 0]);
  const effectiveYear = selectedNoon >= timestamp(liChunParts) ? year : year - 1;
  const centerNumber = annualCenterStar(effectiveYear);

  return {
    method: {
      id: FLYING_STAR_METHOD_VERSION,
      evidenceGrade: 'named-cultural-method',
      yearBoundary: 'exact-lichun-china-standard-time-date-at-noon',
      centerRule: 'eleven-minus-digital-root-wrapped-one-to-nine',
      flightDirection: 'forward',
      annualBoardOnly: true,
      outcomeClaims: false,
    },
    inputDate: input.date,
    boundary: {
      liChun,
      effectiveYear,
      timeZone: 'Asia/Shanghai',
      sampleTime: '12:00:00',
      sameDayBoundary: year === liChunParts[0] && month === liChunParts[1] && day === liChunParts[2],
    },
    period: periodForYear(effectiveYear),
    centerStar: STARS[centerNumber],
    palaces: FLIGHT_PATH.map((direction, index) => ({
      flightOrder: index + 1,
      direction,
      palaceNumber: PALACE_NUMBER[direction],
      palaceName: PALACE_NAME[direction],
      star: STARS[wrapStar(centerNumber + index)],
    })),
    flightPath: [...FLIGHT_PATH],
    displayOrientation: 'traditional-south-up',
    limitations: [
      'annual-time-board-only',
      'not-a-dwelling-natal-or-facing-chart',
      'calendar-date-is-evaluated-at-china-standard-time-noon',
      'no-auspicious-inauspicious-health-wealth-or-remedy-claims',
      'full-dwelling-analysis-requires-verified-building-period-24-mountain-bearing-floor-plan-and-site-survey',
    ],
  };
}
