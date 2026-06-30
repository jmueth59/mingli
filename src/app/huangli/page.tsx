import { pageMetadata } from "@/lib/seo";
import { getTodayHuangli } from "@/lib/huangli/huangli";
import { HuangliClient } from "./huangli-client";

export const metadata = pageMetadata("huangli");

export default function HuangliPage() {
  const today = new Date();
  const result = getTodayHuangli();
  const dateStr = today.toISOString();
  return <HuangliClient initial={result} initialDate={dateStr} />;
}
