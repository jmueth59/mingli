import { pageMetadata } from "@/lib/seo";
import { getTodayHuangli } from "@/lib/huangli/huangli";
import { HuangliClient } from "./huangli-client";

export const metadata = pageMetadata("huangli");

export default function HuangliPage() {
  const today = new Date();
  const result = getTodayHuangli();
  const dateStr = today.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
  return <HuangliClient initial={result} initialDate={dateStr} />;
}
