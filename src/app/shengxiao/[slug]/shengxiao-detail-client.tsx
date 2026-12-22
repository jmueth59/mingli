"use client";

import Link from "next/link";
import type { Shengxiao } from "@/lib/content/shengxiao";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  FaqBlock,
  SectionTitle,
  useC,
} from "@/components/content/content-ui";

export function ShengxiaoDetailClient({
  item,
  prev,
  next,
}: {
  item: Shengxiao;
  prev: { slug: string; nameZh: string };
  next: { slug: string; nameZh: string };
}) {
  const { c } = useC();
  const listSection = (zh: string, en: string, items: string[]) => (
    <section className="mt-10">
      <SectionTitle zh={zh} en={en} />
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground md:text-base">
        {items.map((line) => (
          <li key={line} className="flex gap-2">
            <span aria-hidden className="text-brand">·</span>
            <span>{c(line, line)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
  const paraSection = (zh: string, en: string, text: string) => (
    <section className="mt-10">
      <SectionTitle zh={zh} en={en} />
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(text, text)}
      </p>
    </section>
  );
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "十二生肖详解", labelEn: "12 Zodiac Signs", href: "/shengxiao" },
          { labelZh: `属${item.nameZh}`, labelEn: item.nameEn },
        ]}
      />
      <h1 className="mt-6 font-heading text-3xl text-foreground md:text-4xl">
        {c(`属${item.nameZh} · ${item.branchZh}${item.nameZh}`, `${item.nameEn} (${item.branchZh})`)}
      </h1>
      <p className="mt-2 text-sm text-brand">
        {c(`地支${item.branchZh} · 五行${item.elementZh} · ${item.yearsZh}`, item.yearsZh)}
      </p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(item.summaryZh, item.summaryZh)}
      </p>
      <div className="mt-6">
        <EnSummary titleEn={`${item.nameEn} — zodiac sign`} summaryEn={item.summaryEn} />
      </div>

      {listSection("性格特点", "Character", item.personalityZh)}
      {listSection("优势", "Strengths", item.strengthsZh)}
      {listSection("提醒", "Watch-outs", item.watchZh)}
      {paraSection("事业", "Career", item.careerZh)}
      {paraSection("关系", "Relationships", item.relationshipZh)}
      {paraSection("生活习惯", "Lifestyle", item.lifestyleZh)}
      {paraSection("民间说法", "Folk sayings", item.folkZh)}

      <FaqBlock items={item.faq} />

      <nav className="mt-10 flex items-center justify-between text-sm">
        <Link href={`/shengxiao/${prev.slug}`} className="text-brand underline hover:text-jade">
          {c(`← 属${prev.nameZh}`, `← ${prev.nameZh}`)}
        </Link>
        <Link href="/shengxiao" className="text-muted-foreground underline hover:text-jade">
          {c("十二生肖总览", "All signs")}
        </Link>
        <Link href={`/shengxiao/${next.slug}`} className="text-brand underline hover:text-jade">
          {c(`属${next.nameZh} →`, `${next.nameZh} →`)}
        </Link>
      </nav>

      <CtaCard
        href="/bazi"
        titleZh={`属${item.nameZh}之外，看你的四柱命盘`}
        titleEn="Your Four Pillars chart"
        descZh="生肖只看年支；八字排盘结合年月日时四柱看十神、五行旺衰与大运流年。排盘免费，AI 解盘扣 1 次，注册送 5 次。"
        descEn="Your sign is only the year branch. Ba Zi uses all four pillars. Charting is free; 5 free readings on sign-up."
        buttonZh="八字排盘"
        buttonEn="Open Ba Zi"
      />
      <Disclaimer />
    </div>
  );
}
