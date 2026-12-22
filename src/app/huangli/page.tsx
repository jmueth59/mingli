import { pageMetadata } from "@/lib/seo";
import { getHuangliDateKey, getTodayHuangli } from "@/lib/huangli/huangli";
import { HuangliClient } from "./huangli-client";

export const metadata = pageMetadata("huangli");

// 每小时重新生成, 避免构建时静态化把「今日」冻结在部署日
export const revalidate = 3600;

export default function HuangliPage() {
  const result = getTodayHuangli();
  const dateKey = getHuangliDateKey();
  return <HuangliClient initial={result} initialDate={dateKey} />;
}
