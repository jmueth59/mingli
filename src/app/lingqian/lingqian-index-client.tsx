"use client";

import Link from "next/link";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  useC,
} from "@/components/content/content-ui";

export interface LingqianIndexItem {
  id: number;
  number: string;
  category: string;
  title: string;
  element: string;
}

export function LingqianIndexClient({ items }: { items: LingqianIndexItem[] }) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "灵签详解", labelEn: "Fortune Verses" },
        ]}
      />
      <h1 className="mt-4 font-heading text-3xl text-foreground md:text-4xl">
        {c("灵签详解 · 50 支文化签诗", "50 Cultural Fortune Verses")}
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(
          "本站 50 支签诗为文化创作内容，不对应特定寺庙、古籍或传统签谱。按上上、上、中上、中、中下、下、下下七类分级，每支含签诗、本站编辑签意、适用场景与五行归属。逐签点开可看详解，也可以直接抽一支结合你的问题解签。",
          "Our 50 verses are original cultural writing, not tied to any temple or classical fortune-stick canon. Each verse page gives the poem, editorial reading, suitable topics and five-element attribution.",
        )}
      </p>
      <div className="mt-4">
        <EnSummary
          titleEn="50 cultural fortune verses"
          summaryEn="Each verse is original cultural writing by Mingli, graded from most to least favorable. Open a verse for its poem and reading, or draw one and ask about your own question."
        />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/lingqian/${item.id}`}
            className="rounded-xl border border-foreground/10 bg-card/50 px-3 py-4 text-center transition-colors hover:border-brand/50"
          >
            <span className="block text-xs text-muted-foreground">
              {c(item.number, `No. ${item.id}`)}
            </span>
            <span className="mt-1 block font-heading text-base text-foreground">
              {c(item.title, item.title)}
            </span>
            <span className="mt-1 block text-xs text-brand">
              {c(`${item.category}签 · 五行${item.element}`, `${item.category} · ${item.element}`)}
            </span>
          </Link>
        ))}
      </div>
      <CtaCard
        href="/qian"
        titleZh="抽一支属于你的签"
        titleEn="Draw your own verse"
        descZh="随机抽取一支文化签诗，AI 结合你的问题审慎解签。抽签免费，AI 解签扣 1 次，注册送 5 次。"
        descEn="Draw a verse at random and get an AI reading tied to your question. Drawing is free; sign-up includes 5 free readings."
        buttonZh="在线抽签"
        buttonEn="Draw now"
      />
      <Disclaimer />
    </div>
  );
}
