import HexagramClient from "./hexagram-client";
import { ToolIntro } from "@/components/tool-intro";
import { ContentLinkStrip } from "@/components/content/content-ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("hexagram");

export default function HexagramPage() {
  return (
    <>
      <ToolIntro outputZh="周易问卦：本卦、动爻、变卦与白话解读" outputEn="I Ching: primary, moving and changed hexagrams" timeZh="约 1 分钟" timeEn="~1 min" />
      <ContentLinkStrip href="/gua" labelZh="查六十四卦详解：卦辞爻辞与变卦对照 →" labelEn="Browse all 64 hexagrams →" />
      <HexagramClient />
    </>
  );
}
