import HexagramClient from "./hexagram-client";
import { ToolIntro } from "@/components/tool-intro";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("hexagram");

export default function HexagramPage() {
  return (
    <>
      <ToolIntro outputZh="周易问卦：本卦、动爻、变卦与白话解读" outputEn="I Ching: primary, moving and changed hexagrams" timeZh="约 1 分钟" timeEn="~1 min" />
      <HexagramClient />
    </>
  );
}
