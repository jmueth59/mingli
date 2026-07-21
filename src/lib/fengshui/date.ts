import * as lunar from 'lunar-javascript';

const { Solar } = lunar as any;

export const DATE_METHOD_VERSION = 'twelve-day-officer-reference-v1' as const;
export const MAX_DATE_RANGE_DAYS = 62;

export type EventType = 'moveIn' | 'open' | 'marry' | 'renovate';

export interface DateInput {
  eventType: EventType;
  startDate: string;
  endDate: string;
  birthYear?: number;
}

export interface DayInfo {
  date: string;
  ganzhi: string;
  yearBranch: string;
  monthBranch: string;
  dayBranch: string;
  jianXing: string;
  clashesUser: boolean;
  isYearBreak: boolean;
}

export interface DateResult {
  method: {
    id: typeof DATE_METHOD_VERSION;
    evidenceGrade: 'named-cultural-method';
    rankingUsed: false;
    outcomeClaims: false;
  };
  range: { start: string; end: string; days: number };
  eventType: EventType;
  userZodiac: string | null;
  days: DayInfo[];
  officerCounts: Record<string, number>;
  flaggedDates: Array<{ date: string; clashesUser: boolean; isYearBreak: boolean }>;
  limitations: string[];
}

const ZHI_LIST = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const JIAN_OFFICERS = ['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭'];

function parseDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('date must use YYYY-MM-DD');
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1900 || year > 2100) throw new Error('date year must be between 1900 and 2100');
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error('invalid Gregorian date');
  }
  return date;
}

function formatDate(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function getJianXing(dayBranch: string, monthBranch: string): string {
  const monthIndex = ZHI_LIST.indexOf(monthBranch);
  const dayIndex = ZHI_LIST.indexOf(dayBranch);
  if (monthIndex === -1 || dayIndex === -1) throw new Error('calendar library returned an unknown earthly branch');
  return JIAN_OFFICERS[(dayIndex - monthIndex + 12) % 12];
}

function getUserZodiac(birthYear: number): string {
  const offset = (birthYear - 4) % 12;
  return ZHI_LIST[offset >= 0 ? offset : offset + 12];
}

function analyzeDay(date: string, userZodiac: string | null): DayInfo {
  const [year, month, day] = date.split('-').map(Number);
  const lunarDate = Solar.fromYmd(year, month, day).getLunar();
  const ganzhi = lunarDate.getDayInGanZhi();
  const yearBranch = lunarDate.getYearInGanZhi()[1];
  const monthBranch = lunarDate.getMonthInGanZhi()[1];
  const dayBranch = ganzhi[1];
  const dayIndex = ZHI_LIST.indexOf(dayBranch);
  const yearIndex = ZHI_LIST.indexOf(yearBranch);
  const userIndex = userZodiac ? ZHI_LIST.indexOf(userZodiac) : -1;

  return {
    date,
    ganzhi,
    yearBranch,
    monthBranch,
    dayBranch,
    jianXing: getJianXing(dayBranch, monthBranch),
    clashesUser: userIndex >= 0 && dayIndex === (userIndex + 6) % 12,
    isYearBreak: yearIndex >= 0 && dayIndex === (yearIndex + 6) % 12,
  };
}

export function calcDate(input: DateInput): DateResult {
  const start = parseDate(input.startDate);
  const end = parseDate(input.endDate);
  const rangeDays = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (rangeDays < 1) throw new Error('end date must not be before start date');
  if (rangeDays > MAX_DATE_RANGE_DAYS) throw new Error(`date range cannot exceed ${MAX_DATE_RANGE_DAYS} days`);
  if (input.birthYear !== undefined && (!Number.isInteger(input.birthYear) || input.birthYear < 1900 || input.birthYear > 2100)) {
    throw new Error('birth year must be between 1900 and 2100');
  }

  const userZodiac = input.birthYear ? getUserZodiac(input.birthYear) : null;
  const days: DayInfo[] = [];
  for (let offset = 0; offset < rangeDays; offset += 1) {
    const current = new Date(start.getTime() + offset * 86_400_000);
    days.push(analyzeDay(formatDate(current), userZodiac));
  }

  const officerCounts = days.reduce<Record<string, number>>((counts, day) => {
    counts[day.jianXing] = (counts[day.jianXing] || 0) + 1;
    return counts;
  }, {});

  return {
    method: {
      id: DATE_METHOD_VERSION,
      evidenceGrade: 'named-cultural-method',
      rankingUsed: false,
      outcomeClaims: false,
    },
    range: { start: input.startDate, end: input.endDate, days: rangeDays },
    eventType: input.eventType,
    userZodiac,
    days,
    officerCounts,
    flaggedDates: days
      .filter((day) => day.clashesUser || day.isYearBreak)
      .map(({ date, clashesUser, isYearBreak }) => ({ date, clashesUser, isYearBreak })),
    limitations: [
      'shows-twelve-day-officer-and-branch-comparisons-only',
      'does-not-rank-recommend-or-prohibit-dates',
      'birth-year-zodiac-uses-gregorian-year-only',
      'does-not-replace-contract-venue-weather-or-professional-scheduling-checks',
    ],
  };
}
