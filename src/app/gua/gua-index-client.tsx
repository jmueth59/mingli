"use client";

import Link from "next/link";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  HexagramFigure,
  useC,
} from "@/components/content/content-ui";

export interface GuaIndexItem {
  sequence: number;
  name: string;
  fullName: string;
  lines: boolean[];
  upper: string;
  lower: string;
}

export function GuaIndexClient({ items }: { items: GuaIndexItem[] }) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "六十四卦详解", labelEn: "64 Hexagrams" },
        ]}
      />
      <h1 className="mt-4 font-heading text-3xl text-foreground md:text-4xl">
        {c("六十四卦详解", "The 64 Hexagrams")}
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(
          "按文王卦序排列的六十四卦逐卦详解：每卦含卦象、上下卦、卦辞白话译文、六爻爻辞与象传，以及动爻变卦、互卦、错卦、综卦对照。卦辞为现代白话译文而非《周易》原文，页内已如实标注；爻辞与象传保留繁体字形文本。",
          "All 64 hexagrams in King Wen order, each with its figure, upper/lower trigrams, a modern Chinese rendering of the judgment, the six line texts, and changed/nuclear/opposite/reversed relations.",
        )}
      </p>
      <div className="mt-4">
        <EnSummary
          titleEn="The 64 Hexagrams — detailed pages"
          summaryEn="Browse every hexagram in King Wen order. Each page shows the figure, trigrams, judgment in modern Chinese (clearly labeled as a rendering, not the classical original), line texts, and how each moving line transforms the hexagram."
        />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.sequence}
            href={`/gua/${item.sequence}`}
            className="flex flex-col items-center gap-2 rounded-xl border border-foreground/10 bg-card/50 px-3 py-4 text-center transition-colors hover:border-brand/50"
          >
            <HexagramFigure lines={item.lines} size="sm" />
            <span className="font-heading text-base text-foreground">
              {c(`第${item.sequence}卦 · ${item.fullName}`, `#${item.sequence} ${item.fullName}`)}
            </span>
            <span className="text-xs text-muted-foreground">
              {c(`上${item.upper} · 下${item.lower}`, `Upper ${item.upper} · Lower ${item.lower}`)}
            </span>
          </Link>
        ))}
      </div>
      <CtaCard
        href="/hexagram"
        titleZh="想就你的问题起一卦？"
        titleEn="Cast a hexagram for your question"
        descZh="三枚铜钱自下而上起六爻，呈现本卦、动爻与变卦，AI 结合卦辞爻辞辅助梳理处境与行动边界。注册送 5 次免费解读。"
        descEn="Cast six lines with three coins and get an AI-assisted reading of the primary, moving and changed hexagrams. Sign-up includes 5 free readings."
        buttonZh="在线起卦"
        buttonEn="Cast now"
      />
      <Disclaimer />
    </div>
  );
}
