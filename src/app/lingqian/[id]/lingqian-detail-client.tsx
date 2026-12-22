"use client";

import Link from "next/link";
import type { Qian } from "@/lib/qian/qian-list";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  FaqBlock,
  SectionTitle,
  useC,
  type FaqItem,
} from "@/components/content/content-ui";

interface RelatedItem {
  id: number;
  number: string;
  title: string;
}

export function LingqianDetailClient({
  qian,
  faq,
  related,
  prev,
  next,
}: {
  qian: Qian;
  faq: FaqItem[];
  related: RelatedItem[];
  prev: RelatedItem | null;
  next: RelatedItem | null;
}) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "灵签详解", labelEn: "Fortune Verses", href: "/lingqian" },
          { labelZh: `${qian.number} ${qian.title}`, labelEn: `No. ${qian.id}` },
        ]}
      />
      <h1 className="mt-6 font-heading text-3xl text-foreground md:text-4xl">
        {c(`${qian.number} · ${qian.title}`, `Verse ${qian.id} · ${qian.title}`)}
      </h1>
      <p className="mt-2 text-sm text-brand">
        {c(
          `${qian.category}签 · 五行${qian.element} · 适用场景：${qian.scenarios.join("、")}`,
          `${qian.category} verse · Element ${qian.element}`,
        )}
      </p>
      <div className="mt-6">
        <EnSummary
          titleEn={`Verse ${qian.id}: ${qian.title}`}
          summaryEn={`A ${qian.category} verse in Mingli's original 50-verse cultural set (not a temple or classical canon). The poem and editorial reading below are in Chinese; draw a verse in the tool for an AI reading tied to your question.`}
        />
      </div>

      <section className="mt-10">
        <SectionTitle zh="签诗" en="The verse" />
        <blockquote className="mt-4 rounded-xl border border-brand/25 bg-card/60 px-5 py-5 text-center">
          {qian.poem.split("\n").map((line, i) => (
            <p key={i} className="font-heading text-lg leading-loose text-foreground">
              {c(line, line)}
            </p>
          ))}
        </blockquote>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {c(
            "来源性质：本站文化创作签诗，不对应特定寺庙、古籍或传统签谱。",
            "Original cultural verse by Mingli; not from a temple or classical canon.",
          )}
        </p>
      </section>

      <section className="mt-10">
        <SectionTitle zh="本站编辑签意" en="Editorial reading" />
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
          {c(qian.interpretation, qian.interpretation)}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {c(
            `读签方法：先看签题「${qian.title}」的意象，再对照签意与你所问之事（本站标注的常见场景为${qian.scenarios.join("、")}）。签意是审慎提示而非结果保证；同一支签问不同事，着力点也不同。`,
            "Read the title image first, then the editorial reading against your question. A verse is a prompt for reflection, not a guaranteed outcome.",
          )}
        </p>
      </section>

      {related.length > 0 && (
        <section className="mt-10">
          <SectionTitle zh={`同为${qian.category}签`} en="Same grade" />
          <div className="mt-5 flex flex-wrap gap-2">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/lingqian/${r.id}`}
                className="rounded-full border border-foreground/15 px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground"
              >
                {c(`${r.number} ${r.title}`, `No. ${r.id} ${r.title}`)}
              </Link>
            ))}
          </div>
        </section>
      )}

      <FaqBlock items={faq} />

      <nav className="mt-10 flex items-center justify-between text-sm">
        {prev ? (
          <Link href={`/lingqian/${prev.id}`} className="text-brand underline hover:text-jade">
            {c(`← ${prev.number} ${prev.title}`, `← No. ${prev.id}`)}
          </Link>
        ) : (
          <span />
        )}
        <Link href="/lingqian" className="text-muted-foreground underline hover:text-jade">
          {c("50 支签总览", "All verses")}
        </Link>
        {next ? (
          <Link href={`/lingqian/${next.id}`} className="text-brand underline hover:text-jade">
            {c(`${next.number} ${next.title} →`, `No. ${next.id} →`)}
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <CtaCard
        href="/qian"
        titleZh="抽一支签，结合你的问题解"
        titleEn="Draw a verse for your question"
        descZh="随机抽取一支文化签诗，AI 结合你的问题审慎解签。抽签免费，AI 解签扣 1 次，注册送 5 次。"
        descEn="Draw at random and get an AI reading tied to your question. Drawing is free; 5 free readings on sign-up."
        buttonZh="在线抽签"
        buttonEn="Draw now"
      />
      <Disclaimer />
    </div>
  );
}
