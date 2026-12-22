"use client";

import Link from "next/link";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  useC,
} from "@/components/content/content-ui";

export interface RiqiIndexItem {
  key: string;
  labelZh: string;
  lunarZh: string;
  yi: string[];
  ji: string[];
  chong: string;
}

export function RiqiIndexClient({ items }: { items: RiqiIndexItem[] }) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "黄历日期查询", labelEn: "Almanac by Date" },
        ]}
      />
      <h1 className="mt-4 font-heading text-3xl text-foreground md:text-4xl">
        {c("黄历日期查询 · 未来三十天", "Almanac: Next 30 Days")}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
        {c(
          "按日期查询传统黄历字段：宜忌、冲煞、彭祖百忌、二十八宿、胎神方位与十二时辰吉凶。日期以 Asia/Shanghai 为准滚动更新；历法字段为传统文化参考，不构成结果预测或现实建议，重要事项请结合实际情况决定。",
          "Look up traditional almanac fields by date: suitable/unsuitable activities, clashes, Pengzu taboos, lunar mansions and hourly luck. Dates roll forward in Asia/Shanghai time; fields are cultural reference only.",
        )}
      </p>
      <div className="mt-4">
        <EnSummary
          titleEn="Almanac by date — next 30 days"
          summaryEn="Each date page lists traditional almanac fields in Chinese. For today's full almanac with English terms, use the almanac tool."
        />
      </div>
      <ol className="mt-8 divide-y divide-foreground/10 border-y border-foreground/10">
        {items.map((item, i) => (
          <li key={item.key}>
            <Link
              href={`/riqi/${item.key}`}
              className="block py-4 transition-colors hover:bg-card/40"
            >
              <span className="font-heading text-base text-foreground">
                {c(
                  `${item.labelZh}${i === 0 ? "（今天）" : i === 1 ? "（明天）" : ""}`,
                  `${item.key}${i === 0 ? " (today)" : ""}`,
                )}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {c(item.lunarZh, item.lunarZh)}
                {item.chong ? c(` · 冲${item.chong}`, "") : ""}
              </span>
              <span className="mt-1.5 block text-sm text-muted-foreground">
                {c(
                  `宜：${item.yi.join("、") || "—"}　忌：${item.ji.join("、") || "—"}`,
                  `Suitable: ${item.yi.join(", ") || "—"}`,
                )}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <CtaCard
        href="/huangli"
        titleZh="看今日完整黄历"
        titleEn="Today's full almanac"
        descZh="今日宜忌、冲煞、时辰与彭祖百忌一页看全，免费浏览不扣次数。"
        descEn="Today's activities, clashes, hours and taboos in one page. Free to browse."
        buttonZh="今日黄历"
        buttonEn="Open almanac"
      />
      <Disclaimer />
    </div>
  );
}
