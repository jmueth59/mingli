import { pageMetadata } from "@/lib/seo";
import { allGuaBySequence, guaLines, TRIGRAMS } from "@/lib/content/gua";
import { BreadcrumbJsonLd } from "@/components/content/json-ld";
import { GuaIndexClient } from "./gua-index-client";

export const metadata = pageMetadata("gua");

export default function GuaIndexPage() {
  const items = allGuaBySequence().map((g) => ({
    sequence: g.sequence,
    name: g.name,
    fullName: g.fullName,
    lines: guaLines(g),
    upper: `${TRIGRAMS[g.upperTrigram].name}${TRIGRAMS[g.upperTrigram].nature}`,
    lower: `${TRIGRAMS[g.lowerTrigram].name}${TRIGRAMS[g.lowerTrigram].nature}`,
  }));
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "六十四卦详解", path: "/gua" },
        ]}
      />
      <GuaIndexClient items={items} />
    </>
  );
}
