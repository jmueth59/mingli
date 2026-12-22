import { NamingClient } from "./naming-client";
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("naming");

export default function NamingPage() {
  return (
    <>
      <ToolIntro outputZh="起名：3 个中文姓名候选、读音字义与入选依据" outputEn="Naming: 3 Chinese name candidates with pronunciation, meaning and rationale" noteZh="生成候选免费 · AI 点评扣 1 次（Pro 不扣）" noteEn="Candidates free · AI commentary 1 credit (Pro unlimited)" />
      <NamingClient />
    </>
  );
}
