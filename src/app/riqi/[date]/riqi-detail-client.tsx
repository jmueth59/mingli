"use client";

import Link from "next/link";
import type { HuangliResult } from "@/lib/huangli/huangli";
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

export function RiqiDetailClient({
  dateKey,
  labelZh,
  result,
  faq,
  prevKey,
  nextKey,
}: {
  dateKey: string;
  labelZh: string;
  result: HuangliResult;
  faq: FaqItem[];
  prevKey: string;
  nextKey: string;
}) {
  const { c } = useC();
  const fields: { labelZh: string; labelEn: string; value: string }[] = [
    {
      labelZh: "农历",
      labelEn: "Lunar date",
      value: `${result.lunar.yearInChinese}年${result.lunar.monthInChinese}月${result.lunar.dayInChinese}（${result.lunar.ganzhi}）`,
    },
    { labelZh: "生肖", labelEn: "Zodiac", value: `年${result.lunar.yearShengXiao} · 月${result.lunar.monthShengXiao} · 日${result.lunar.dayShengXiao}` },
    { labelZh: "冲煞", labelEn: "Clash", value: `冲${result.chong}，煞${result.sha}` },
    { labelZh: "二十八宿", labelEn: "Lunar mansion", value: `${result.xiu.name}宿（${result.xiu.luck}）` },
    { labelZh: "五行", labelEn: "Five elements", value: result.wuxing },
    { labelZh: "胎神", labelEn: "Tai position", value: result.position.tai },
    { labelZh: "彭祖百忌（天干）", labelEn: "Pengzu (stem)", value: result.pengzu.gan },
    { labelZh: "彭祖百忌（地支）", labelEn: "Pengzu (branch)", value: result.pengzu.zhi },
  ];
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "黄历日期查询", labelEn: "Almanac by Date", href: "/riqi" },
          { labelZh: `${labelZh}黄历`, labelEn: dateKey },
        ]}
      />
      <h1 className="mt-6 font-heading text-3xl text-foreground md:text-4xl">
        {c(`${labelZh}黄历`, `Almanac for ${dateKey}`)}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {c(
          `农历${result.lunar.monthInChinese}月${result.lunar.dayInChinese} · ${result.lunar.ganzhi} · 冲${result.chong}`,
          `Lunar ${result.lunar.monthInChinese} ${result.lunar.dayInChinese}`,
        )}
      </p>
      <div className="mt-6">
        <EnSummary
          titleEn={`Almanac for ${dateKey}`}
          summaryEn="Traditional almanac fields for this date, in Chinese. For today's almanac with English terms, open the almanac tool."
        />
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-jade/30 bg-card/60 px-5 py-4">
          <h2 className="font-heading text-lg text-jade">{c("宜", "Suitable")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {c(result.yi.join("、") || "无特别标注", result.yi.join(", ") || "—")}
          </p>
        </div>
        <div className="rounded-xl border border-vermilion/30 bg-card/60 px-5 py-4">
          <h2 className="font-heading text-lg text-vermilion">{c("忌", "Unsuitable")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {c(result.ji.join("、") || "无特别标注", result.ji.join(", ") || "—")}
          </p>
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle zh="历法字段" en="Almanac fields" />
        <dl className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10">
          {fields.map((f) => (
            <div key={f.labelZh} className="flex gap-4 py-3 text-sm">
              <dt className="w-36 shrink-0 text-muted-foreground">{c(f.labelZh, f.labelEn)}</dt>
              <dd className="text-foreground">{c(f.value, f.value)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {result.limitations.map((line) => c(line, line)).join(" ")}
        </p>
      </section>

      <section className="mt-10">
        <SectionTitle zh="十二时辰" en="Twelve hours" />
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-foreground/15 text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-normal">{c("时辰", "Hour")}</th>
                <th className="py-2 pr-3 font-normal">{c("时间", "Range")}</th>
                <th className="py-2 pr-3 font-normal">{c("天神", "Deity")}</th>
                <th className="py-2 pr-3 font-normal">{c("吉凶", "Luck")}</th>
                <th className="py-2 font-normal">{c("时辰宜忌", "Activities")}</th>
              </tr>
            </thead>
            <tbody>
              {result.hours.map((h) => (
                <tr key={h.index} className="border-b border-foreground/5 align-top">
                  <td className="py-2 pr-3 text-foreground">{c(`${h.zhi}时`, h.zhi)}</td>
                  <td className="py-2 pr-3 text-muted-foreground">{h.range}</td>
                  <td className="py-2 pr-3 text-muted-foreground">
                    {c(`${h.tianShen}（${h.tianShenType}）`, h.tianShen)}
                  </td>
                  <td className="py-2 pr-3 text-muted-foreground">{c(h.luck, h.luck)}</td>
                  <td className="py-2 text-xs leading-relaxed text-muted-foreground">
                    {c(
                      `宜：${h.yi.join("、") || "—"}；忌：${h.ji.join("、") || "—"}`,
                      `Suitable: ${h.yi.join(", ") || "—"}`,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <FaqBlock items={faq} />

      <nav className="mt-10 flex items-center justify-between text-sm">
        <Link href={`/riqi/${prevKey}`} className="text-brand underline hover:text-jade">
          {c(`← ${prevKey}`, `← ${prevKey}`)}
        </Link>
        <Link href="/riqi" className="text-muted-foreground underline hover:text-jade">
          {c("未来三十天", "Next 30 days")}
        </Link>
        <Link href={`/riqi/${nextKey}`} className="text-brand underline hover:text-jade">
          {c(`${nextKey} →`, `${nextKey} →`)}
        </Link>
      </nav>

      <CtaCard
        href="/huangli"
        titleZh="今日黄历与每日一签"
        titleEn="Today's almanac and daily verse"
        descZh="今日宜忌免费浏览；每日一签从 50 支文化签诗固定抽取一支，作为今日思考参考。"
        descEn="Browse today's almanac free; the daily verse is drawn from our 50 cultural verses."
        buttonZh="打开今日黄历"
        buttonEn="Open almanac"
      />
      <Disclaimer />
    </div>
  );
}
