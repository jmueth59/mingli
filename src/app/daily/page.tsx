import { pageMetadata } from "@/lib/seo";
import { getDateKeyInTimeZone, getTodayQian } from "@/lib/qian/qian-list";
import { DailyPageClient } from "./daily-client";

export const metadata = pageMetadata("daily");

export default function DailyPage() {
  const today = getDateKeyInTimeZone();
  const todayQian = getTodayQian();
  return (
    <DailyPageClient
      qian={todayQian}
      dateStr={today}
    />
  );
}
