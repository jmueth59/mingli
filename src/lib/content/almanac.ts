// 黄历日期滚动页辅助 (P2): 日期键以 Asia/Shanghai 为准, 与 huangli 工具同口径
import { getHuangliDateKey } from "@/lib/huangli/huangli";

export const ALMANAC_WINDOW_DAYS = 30;

export function addDaysToKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** 今天起未来 ALMANAC_WINDOW_DAYS 天的日期键 (Asia/Shanghai) */
export function upcomingDateKeys(): string[] {
  const today = getHuangliDateKey();
  return Array.from({ length: ALMANAC_WINDOW_DAYS }, (_, i) => addDaysToKey(today, i));
}

export function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const [y, m, d] = key.split("-").map(Number);
  if (y < 1900 || y > 2100) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
  );
}

const WEEKDAYS_ZH = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

export function formatDateKeyZh(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = WEEKDAYS_ZH[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}年${m}月${d}日${weekday}`;
}
