import { YinyuanClient } from './yinyuan-client';
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("yinyuan");

export default function YinyuanPage() {
  return (
    <>
      <ToolIntro outputZh="姻缘：四柱咸池查法对照与关系参考" outputEn="Relationships: Xianchi reference check across the Four Pillars" />
      <YinyuanClient />
    </>
  );
}
