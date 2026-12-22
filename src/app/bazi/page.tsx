import { BaziClient } from "./bazi-client";
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("bazi");

export default function BaziPage() {
  return (
    <>
      <ToolIntro outputZh="八字命盘：四柱、五行旺衰、大运流年" outputEn="Ba Zi: Four Pillars, elements, luck cycles" timeZh="约 2 分钟" timeEn="~2 min" />
      <BaziClient />
    </>
  );
}
