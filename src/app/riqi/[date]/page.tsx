import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentMetadata } from "@/lib/seo";
import { getHuangli } from "@/lib/huangli/huangli";
import {
  addDaysToKey,
  formatDateKeyZh,
  isValidDateKey,
  upcomingDateKeys,
} from "@/lib/content/almanac";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/content/json-ld";
import { RiqiDetailClient } from "./riqi-detail-client";

// 日期页每日量级变化; 窗口外日期按需生成后缓存一天
export const revalidate = 86400;
export const dynamicParams = true;

export function generateStaticParams() {
  return upcomingDateKeys().map((date) => ({ date }));
}

function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ date: string }>;
}): Promise<Metadata> {
  const { date } = await params;
  if (!isValidDateKey(date)) return {};
  const { y, m, d } = parseKey(date);
  const result = getHuangli(y, m, d);
  const label = formatDateKeyZh(date);
  return contentMetadata({
    title: `${label}黄历 · 宜忌冲煞查询`,
    description: `${label}（农历${result.lunar.monthInChinese}月${result.lunar.dayInChinese}，${result.lunar.ganzhi}）黄历：宜${result.yi.slice(0, 5).join("、")}；忌${result.ji.slice(0, 5).join("、")}；冲${result.chong}，煞${result.sha}。传统历法字段仅作文化参考。`,
    path: `/riqi/${date}`,
    keywords: [`${label}黄历`, "黄历宜忌", "老黄历查询", "冲煞", "彭祖百忌"],
    image: "/og-huangli.svg",
  });
}

export default async function RiqiDetailPage({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  if (!isValidDateKey(date)) notFound();
  const { y, m, d } = parseKey(date);
  const result = getHuangli(y, m, d);
  const label = formatDateKeyZh(date);
  const faq = [
    {
      qZh: `${label}宜做什么、忌做什么？`,
      aZh: `按传统黄历字段，${label}宜：${result.yi.join("、") || "无特别标注"}；忌：${result.ji.join("、") || "无特别标注"}。宜忌为传统历法分类，仅作文化参考，不构成现实建议。`,
    },
    {
      qZh: `${label}冲什么生肖？`,
      aZh: `${label}日支冲${result.chong}，煞${result.sha}。冲煞是传统历法中的方位/生肖对照字段，民间择日时会参考，本站不据此作吉凶断言。`,
    },
    {
      qZh: `黄历宜忌可以当作决策依据吗？`,
      aZh: `不可以作为唯一依据。黄历字段来自传统历法规则整理，适合做文化参考与日程氛围对照；婚嫁、开业、出行等重要事项，请结合实际情况与专业意见决定。`,
    },
  ];
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "黄历日期查询", path: "/riqi" },
          { name: `${label}黄历`, path: `/riqi/${date}` },
        ]}
      />
      <FaqJsonLd items={faq} />
      <RiqiDetailClient
        dateKey={date}
        labelZh={label}
        result={result}
        faq={faq}
        prevKey={addDaysToKey(date, -1)}
        nextKey={addDaysToKey(date, 1)}
      />
    </>
  );
}
