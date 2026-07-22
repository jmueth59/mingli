import { pageMetadata } from "@/lib/seo";
import { getHuangliDateKey, getTodayHuangli } from "@/lib/huangli/huangli";
import { HuangliClient } from "./huangli-client";

export const metadata = pageMetadata("huangli");

export default function HuangliPage() {
  const result = getTodayHuangli();
  const dateKey = getHuangliDateKey();
  return <HuangliClient initial={result} initialDate={dateKey} />;
}
