"use client";

import Link from "next/link";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  useC,
} from "@/components/content/content-ui";

export interface ShengxiaoIndexItem {
  slug: string;
  nameZh: string;
  nameEn: string;
  branchZh: string;
  elementZh: string;
  summaryZh: string;
}

export function ShengxiaoIndexClient({ items }: { items: ShengxiaoIndexItem[] }) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "十二生肖详解", labelEn: "12 Zodiac Signs" },
        ]}
      />
      <h1 className="mt-4 font-heading text-3xl text-foreground md:text-4xl">
        {c("十二生肖详解", "The 12 Chinese Zodiac Signs")}
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(
          "子鼠、丑牛、寅虎、卯兔、辰龙、巳蛇、午马、未羊、申猴、酉鸡、戌狗、亥猪——逐个生肖的地支五行、性格特点、事业与关系提醒，以及民间说法整理。生肖以农历正月初一为界；内容为传统文化参考，不作运势吉凶断言。想看个人命盘，请用八字或紫微排盘。",
          "Rat through Pig: earthly branch, element, character notes, career and relationship reminders, and folk sayings for each sign. Cultural reference only; for a personal chart use Ba Zi or Zi Wei.",
        )}
      </p>
      <div className="mt-4">
        <EnSummary
          titleEn="The 12 Chinese zodiac signs"
          summaryEn="Each sign page covers its branch and element, character strengths and watch-outs, career and relationship notes, and folk sayings — clearly labeled as cultural reference."
        />
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={`/shengxiao/${item.slug}`}
            className="rounded-xl border border-foreground/10 bg-card/50 px-4 py-4 transition-colors hover:border-brand/50"
          >
            <span className="font-heading text-lg text-foreground">
              {c(
                `${item.branchZh}${item.nameZh} · 五行${item.elementZh}`,
                `${item.nameEn} · ${item.branchZh}`,
              )}
            </span>
            <span className="mt-1.5 line-clamp-3 block text-sm leading-relaxed text-muted-foreground">
              {c(item.summaryZh, item.summaryZh)}
            </span>
          </Link>
        ))}
      </div>
      <CtaCard
        href="/bazi"
        titleZh="生肖之外，看你的四柱命盘"
        titleEn="Beyond your sign: your Four Pillars chart"
        descZh="八字排盘呈现四柱、十神、五行旺衰与大运流年，排盘免费，AI 解盘扣 1 次，注册送 5 次。"
        descEn="Ba Zi charting shows your Four Pillars, ten gods, element balance and luck cycles. Charting is free; 5 free readings on sign-up."
        buttonZh="八字排盘"
        buttonEn="Open Ba Zi"
      />
      <Disclaimer />
    </div>
  );
}
