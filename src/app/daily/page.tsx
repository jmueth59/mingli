import { pageMetadata } from "@/lib/seo";
import { getTodayQian } from "@/lib/qian/qian-list";
import { DailyPageClient } from "./daily-client";

export const metadata = pageMetadata("daily");

export default function DailyPage() {
  const today = new Date();
  const todayQian = getTodayQian();
  return (
    <DailyPageClient
      qian={todayQian}
      dateStr={today.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
    />
  );
}
