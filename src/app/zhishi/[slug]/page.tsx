import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentMetadata } from "@/lib/seo";
import { ARTICLES } from "@/lib/content/articles";
import {
  ArticleJsonLd,
  BreadcrumbJsonLd,
  FaqJsonLd,
} from "@/components/content/json-ld";
import { ZhishiDetailClient } from "./zhishi-detail-client";

function getArticle(slug: string) {
  return ARTICLES.find((a) => a.slug === slug);
}

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return contentMetadata({
    title: article.titleZh,
    description: article.descriptionZh,
    path: `/zhishi/${article.slug}`,
    keywords: article.keywords,
    image: "/og-image.svg",
  });
}

export default async function ZhishiDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();
  const others = ARTICLES.filter((a) => a.slug !== slug)
    .slice(0, 4)
    .map((a) => ({ slug: a.slug, titleZh: a.titleZh, titleEn: a.titleEn }));
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "命理科普", path: "/zhishi" },
          { name: article.titleZh, path: `/zhishi/${article.slug}` },
        ]}
      />
      <ArticleJsonLd
        title={article.titleZh}
        description={article.descriptionZh}
        path={`/zhishi/${article.slug}`}
      />
      <FaqJsonLd items={article.faq} />
      <ZhishiDetailClient article={article} others={others} />
    </>
  );
}
