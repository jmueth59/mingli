import ZiweiClient from "./ziwei-client";
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("ziwei");

export default function ZiweiPage() {
  return (
    <>
      <ToolIntro outputZh="紫微斗数：十二宫命盘与四化飞星" outputEn="Zi Wei: 12-palace chart and transformations" timeZh="约 2 分钟" timeEn="~2 min" />
      <ZiweiClient />
    </>
  );
}
