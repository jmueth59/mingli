import { pageMetadata } from "@/lib/seo";
import { DreamClient } from "./dream-client";
import { ToolIntro } from "@/components/tool-intro";

export const metadata = pageMetadata("dream");

export default function DreamPage() {
  return (
    <>
      <ToolIntro outputZh="解梦：梦境意象梳理与自我反思参考" outputEn="Dreams: imagery reflection, not prediction" noteZh="AI 梳理扣 1 次（Pro 不扣）" noteEn="AI reflection 1 credit (Pro unlimited)" />
      <DreamClient />
    </>
  );
}
