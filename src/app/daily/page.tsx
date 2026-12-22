import { pageMetadata } from "@/lib/seo";
import { getDateKeyInTimeZone, getTodayQian } from "@/lib/qian/qian-list";
import { DailyPageClient } from "./daily-client";

export const metadata = pageMetadata("daily");

// 每小时重新生成, 避免构建时静态化把「今日」冻结在部署日
export const revalidate = 3600;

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
