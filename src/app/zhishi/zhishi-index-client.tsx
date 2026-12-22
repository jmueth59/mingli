"use client";

import Link from "next/link";
import {
  Breadcrumb,
  Disclaimer,
  EnSummary,
  useC,
} from "@/components/content/content-ui";

export interface ZhishiIndexItem {
  slug: string;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
}

export function ZhishiIndexClient({ items }: { items: ZhishiIndexItem[] }) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "命理科普", labelEn: "Guides" },
        ]}
      />
      <h1 className="mt-4 font-heading text-3xl text-foreground md:text-4xl">
        {c("命理科普", "Guides & Basics")}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(
          "周易、八字、紫微、起名、风水、黄历入门：概念讲清、边界讲明。排盘按固定规则计算、可复验；解读为文化研究与娱乐参考，不保证预测结果。",
          "Beginner guides to I Ching, Ba Zi, Zi Wei, naming, feng shui and the almanac — concepts and limits stated plainly. Charts are rule-based and reproducible; readings are cultural reference.",
        )}
      </p>
      <div className="mt-4">
        <EnSummary
          titleEn="Guides & basics"
          summaryEn="Introductory articles in Chinese, each with an English summary. They explain the concepts behind our tools and where the honest limits are."
        />
      </div>
      <ol className="mt-8 divide-y divide-foreground/10 border-y border-foreground/10">
        {items.map((item) => (
          <li key={item.slug}>
            <Link href={`/zhishi/${item.slug}`} className="block py-5 transition-colors hover:bg-card/40">
              <span className="font-heading text-lg text-foreground">
                {c(item.titleZh, item.titleEn)}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                {c(item.descriptionZh, item.descriptionZh)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Disclaimer />
    </div>
  );
}
