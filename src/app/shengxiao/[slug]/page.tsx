import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentMetadata } from "@/lib/seo";
import { SHENGXIAO_LIST } from "@/lib/content/shengxiao";
import {
  ArticleJsonLd,
  BreadcrumbJsonLd,
  FaqJsonLd,
} from "@/components/content/json-ld";
import { ShengxiaoDetailClient } from "./shengxiao-detail-client";

function getShengxiao(slug: string) {
  return SHENGXIAO_LIST.find((s) => s.slug === slug);
}

export function generateStaticParams() {
  return SHENGXIAO_LIST.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const s = getShengxiao(slug);
  if (!s) return {};
  return contentMetadata({
    title: `属${s.nameZh}详解 · ${s.branchZh}${s.nameZh}性格事业与民间说法`,
    description: `属${s.nameZh}（${s.branchZh}${s.nameZh}，五行${s.elementZh}）详解：${s.summaryZh.slice(0, 60)}…含性格特点、事业关系提醒、出生年份与民间说法，文化参考不作吉凶断言。`,
    path: `/shengxiao/${s.slug}`,
    keywords: [`属${s.nameZh}`, `${s.branchZh}${s.nameZh}`, `属${s.nameZh}性格`, `属${s.nameZh}的年份`, "十二生肖"],
    image: "/og-bazi.svg",
  });
}

export default async function ShengxiaoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const s = getShengxiao(slug);
  if (!s) notFound();
  const index = SHENGXIAO_LIST.findIndex((x) => x.slug === slug);
  const prev = SHENGXIAO_LIST[(index + 11) % 12];
  const next = SHENGXIAO_LIST[(index + 1) % 12];
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "十二生肖详解", path: "/shengxiao" },
          { name: `属${s.nameZh}`, path: `/shengxiao/${s.slug}` },
        ]}
      />
      <ArticleJsonLd
        title={`属${s.nameZh}详解`}
        description={s.summaryZh}
        path={`/shengxiao/${s.slug}`}
      />
      <FaqJsonLd items={s.faq} />
      <ShengxiaoDetailClient
        item={s}
        prev={{ slug: prev.slug, nameZh: prev.nameZh }}
        next={{ slug: next.slug, nameZh: next.nameZh }}
      />
    </>
  );
}
