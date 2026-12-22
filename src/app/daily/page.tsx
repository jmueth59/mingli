import { pageMetadata } from "@/lib/seo";
import { getDateKeyInTimeZone, getTodayQian } from "@/lib/qian/qian-list";
import { DailyPageClient } from "./daily-client";
import { ToolIntro } from "@/components/tool-intro";

export const metadata = pageMetadata("daily");

// 每小时重新生成, 避免构建时静态化把「今日」冻结在部署日
export const revalidate = 3600;

export default function DailyPage() {
  const today = getDateKeyInTimeZone();
  const todayQian = getTodayQian();
  return (
    <>
      <ToolIntro outputZh="每日一签：每日固定一支文化签诗" outputEn="Daily verse: one cultural verse a day" timeZh="每日更新" timeEn="Updated daily" noteZh="免费浏览 · 不扣次数" noteEn="Free to browse · no credits used" />
      <DailyPageClient
        qian={todayQian}
        dateStr={today}
      />
    </>
  );
}
