import ZiweiDeepClient from "./ziwei-deep-client";
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("ziwei-deep");

export default function ZiweiDeepPage() {
  return (
    <>
      <ToolIntro outputZh="紫微深度报告：八字分析、紫微分析与综合长文三步印证" outputEn="Zi Wei deep report: Ba Zi analysis, Zi Wei analysis and a combined long-form report" noteZh="完整报告共扣 3 次（每步 1 次）· Pro 不扣" noteEn="Full report: 3 credits total (1 per step) · Pro unlimited" />
      <ZiweiDeepClient />
    </>
  );
}
