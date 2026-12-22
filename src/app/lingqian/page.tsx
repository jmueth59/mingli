import { pageMetadata } from "@/lib/seo";
import { QIAN_LIST } from "@/lib/qian/qian-list";
import { BreadcrumbJsonLd } from "@/components/content/json-ld";
import { LingqianIndexClient } from "./lingqian-index-client";

export const metadata = pageMetadata("lingqian");

export default function LingqianIndexPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "灵签详解", path: "/lingqian" },
        ]}
      />
      <LingqianIndexClient
        items={QIAN_LIST.map((q) => ({
          id: q.id,
          number: q.number,
          category: q.category,
          title: q.title,
          element: q.element,
        }))}
      />
    </>
  );
}
