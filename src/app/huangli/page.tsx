import { pageMetadata } from "@/lib/seo";
import { getHuangliDateKey, getTodayHuangli } from "@/lib/huangli/huangli";
import { HuangliClient } from "./huangli-client";
import { ToolIntro } from "@/components/tool-intro";
import { ContentLinkStrip } from "@/components/content/content-ui";

export const metadata = pageMetadata("huangli");

// 每小时重新生成, 避免构建时静态化把「今日」冻结在部署日
export const revalidate = 3600;

export default function HuangliPage() {
  const result = getTodayHuangli();
  const dateKey = getHuangliDateKey();
  return (
    <>
      <ToolIntro outputZh="黄历：今日宜忌、冲煞、时辰与彭祖百忌" outputEn="Almanac: today's activities, clashes and hours" timeZh="每日更新" timeEn="Updated daily" noteZh="免费浏览 · 不扣次数" noteEn="Free to browse · no credits used" />
      <ContentLinkStrip href="/riqi" labelZh="按日期查未来三十天黄历宜忌 →" labelEn="Almanac for the next 30 days →" />
      <HuangliClient initial={result} initialDate={dateKey} />
    </>
  );
}
