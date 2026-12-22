"use client";

import Link from "next/link";
import type { Article } from "@/lib/content/articles";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  FaqBlock,
  SectionTitle,
  useC,
} from "@/components/content/content-ui";

export function ZhishiDetailClient({
  article,
  others,
}: {
  article: Article;
  others: { slug: string; titleZh: string; titleEn: string }[];
}) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "命理科普", labelEn: "Guides", href: "/zhishi" },
          { labelZh: article.titleZh, labelEn: article.titleEn },
        ]}
      />
      <h1 className="mt-6 font-heading text-3xl text-foreground md:text-4xl">
        {c(article.titleZh, article.titleEn)}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(article.descriptionZh, article.descriptionZh)}
      </p>
      <div className="mt-6">
        <EnSummary titleEn={article.titleEn} summaryEn={article.summaryEn} />
      </div>

      {article.sections.map((section) => (
        <section key={section.headingZh} className="mt-10">
          <SectionTitle zh={section.headingZh} en={section.headingZh} />
          {section.paragraphsZh.map((p, i) => (
            <p
              key={i}
              className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base"
            >
              {c(p, p)}
            </p>
          ))}
          {section.listZh && section.listZh.length > 0 && (
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground md:text-base">
              {section.listZh.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden className="text-brand">·</span>
                  <span>{c(line, line)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <FaqBlock items={article.faq} />

      <section className="mt-12">
        <SectionTitle zh="继续阅读" en="More guides" />
        <ul className="mt-4 space-y-2 text-sm">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/zhishi/${o.slug}`} className="text-brand underline hover:text-jade">
                {c(o.titleZh, o.titleEn)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CtaCard
        href={article.toolHref}
        titleZh={article.toolLabelZh}
        titleEn={article.toolLabelEn}
        descZh="排盘按固定规则计算、可复验；AI 解读为文化研究与娱乐参考。注册送 5 次免费解读。"
        descEn="Charts follow fixed, reproducible rules; AI readings are cultural reference. 5 free readings on sign-up."
        buttonZh="打开工具"
        buttonEn="Open tool"
      />
      <Disclaimer />
    </div>
  );
}
