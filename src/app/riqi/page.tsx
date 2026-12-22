import { pageMetadata } from "@/lib/seo";
import { getHuangli } from "@/lib/huangli/huangli";
import { formatDateKeyZh, upcomingDateKeys } from "@/lib/content/almanac";
import { BreadcrumbJsonLd } from "@/components/content/json-ld";
import { RiqiIndexClient } from "./riqi-index-client";

export const metadata = pageMetadata("riqi");

// 每小时重新生成, 滚动窗口随 Asia/Shanghai 日期推进
export const revalidate = 3600;

export default function RiqiIndexPage() {
  const items = upcomingDateKeys().map((key) => {
    const [y, m, d] = key.split("-").map(Number);
    const result = getHuangli(y, m, d);
    return {
      key,
      labelZh: formatDateKeyZh(key),
      lunarZh: `农历${result.lunar.monthInChinese}月${result.lunar.dayInChinese} · ${result.lunar.ganzhi}`,
      yi: result.yi.slice(0, 6),
      ji: result.ji.slice(0, 6),
      chong: result.chong,
    };
  });
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "黄历日期查询", path: "/riqi" },
        ]}
      />
      <RiqiIndexClient items={items} />
    </>
  );
}
