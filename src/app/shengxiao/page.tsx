import { pageMetadata } from "@/lib/seo";
import { SHENGXIAO_LIST } from "@/lib/content/shengxiao";
import { BreadcrumbJsonLd } from "@/components/content/json-ld";
import { ShengxiaoIndexClient } from "./shengxiao-index-client";

export const metadata = pageMetadata("shengxiao");

export default function ShengxiaoIndexPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "十二生肖详解", path: "/shengxiao" },
        ]}
      />
      <ShengxiaoIndexClient
        items={SHENGXIAO_LIST.map((s) => ({
          slug: s.slug,
          nameZh: s.nameZh,
          nameEn: s.nameEn,
          branchZh: s.branchZh,
          elementZh: s.elementZh,
          summaryZh: s.summaryZh,
        }))}
      />
    </>
  );
}
