import ZiweiClient from "./ziwei-client";
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("ziwei");

export default function ZiweiPage() {
  return (
    <>
      <ToolIntro outputZh="紫微斗数：十二宫命盘与四化飞星" outputEn="Zi Wei: 12-palace chart and transformations" timeZh="约 2 分钟" timeEn="~2 min" noteZh="排盘免费 · 深度报告完整流程共扣 3 次（Pro 不扣）" noteEn="Charting free · full deep report 3 credits (Pro unlimited)" />
      <ZiweiClient />
    </>
  );
}
