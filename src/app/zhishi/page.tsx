import { pageMetadata } from "@/lib/seo";
import { ARTICLES } from "@/lib/content/articles";
import { BreadcrumbJsonLd } from "@/components/content/json-ld";
import { ZhishiIndexClient } from "./zhishi-index-client";

export const metadata = pageMetadata("zhishi");

export default function ZhishiIndexPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "命理科普", path: "/zhishi" },
        ]}
      />
      <ZhishiIndexClient
        items={ARTICLES.map((a) => ({
          slug: a.slug,
          titleZh: a.titleZh,
          titleEn: a.titleEn,
          descriptionZh: a.descriptionZh,
        }))}
      />
    </>
  );
}
