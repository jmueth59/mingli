const DEFAULT_TIME_ZONE = 'Asia/Shanghai';

export interface CurrentDateContext {
  year: number;
  month: number;
  day: number;
  date: string;
  timeZone: string;
}

export function getCurrentDateContext(now = new Date(), timeZone = DEFAULT_TIME_ZONE): CurrentDateContext {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || '';
  const year = Number(get('year'));
  const month = Number(get('month'));
  const day = Number(get('day'));
  return {
    year,
    month,
    day,
    date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    timeZone,
  };
}

export function getCurrentYearInTimeZone(now = new Date(), timeZone = DEFAULT_TIME_ZONE): number {
  return getCurrentDateContext(now, timeZone).year;
}

export function buildCurrentDatePrompt(language?: string, now = new Date()): string {
  const current = getCurrentDateContext(now);
  if (language === 'en') {
    return [
      `Current system date: ${current.date} (${current.timeZone}).`,
      `Current Gregorian year: ${current.year}. Treat "now", "this year", and "current year" as ${current.year}, not 2025 or any model-default date.`,
    ].join('\n');
  }
  if (language === 'zh-TW') {
    return [
      `當前系統日期：${current.date}（${current.timeZone}）。`,
      `當前公曆年份：${current.year}。凡涉及「現在」「今年」「當前流年」，一律以 ${current.year} 年為準，不得自行判作 2025 或模型預設日期。`,
    ].join('\n');
  }
  return [
    `当前系统日期：${current.date}（${current.timeZone}）。`,
    `当前公历年份：${current.year}。凡涉及“现在”“今年”“当前流年”，一律以 ${current.year} 年为准，不得自行判作 2025 或模型默认日期。`,
  ].join('\n');
}
