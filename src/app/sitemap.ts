// app/sitemap.ts — Next.js 16 内置 sitemap
// P2: 工具页 (PAGES) + 内容长尾页 (64卦/50签/12生肖/黄历日期滚动/科普)
import type { MetadataRoute } from "next";
import { PAGES, SITE_URL } from "@/lib/seo";
import { allGuaBySequence } from "@/lib/content/gua";
import { QIAN_LIST } from "@/lib/qian/qian-list";
import { SHENGXIAO_LIST } from "@/lib/content/shengxiao";
import { ARTICLES } from "@/lib/content/articles";
import { upcomingDateKeys } from "@/lib/content/almanac";

// 不被搜索引擎爬的路径
const EXCLUDED_PATHS = new Set<string>([
  "/my", // 用户历史 (含 personal reading + email)
  "/home", // 已合并到 / 并重定向, 不再单独索引
  "/intro", // 引导页 (全屏动画, 不需 SEO)
  "/admin", // 预留
]);

// 黄历日期窗口随 Asia/Shanghai 日期滚动, sitemap 每小时重新生成
export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const toolPages: MetadataRoute.Sitemap = Object.values(PAGES)
    .filter((p) => !EXCLUDED_PATHS.has(p.path))
    .map((p) => ({
      url: `${SITE_URL}${p.path}`,
      lastModified,
      changeFrequency: p.path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: p.path === "/" ? 1.0 : p.path === "/pricing" ? 0.9 : 0.8,
    }));

  const content = (
    path: string,
    priority: number,
    changeFrequency: "weekly" | "monthly" | "daily" = "monthly",
  ): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });

  return [
    ...toolPages,
    ...allGuaBySequence().map((g) => content(`/gua/${g.sequence}`, 0.7)),
    ...QIAN_LIST.map((q) => content(`/lingqian/${q.id}`, 0.6)),
    ...SHENGXIAO_LIST.map((s) => content(`/shengxiao/${s.slug}`, 0.7)),
    ...ARTICLES.map((a) => content(`/zhishi/${a.slug}`, 0.7)),
    ...upcomingDateKeys().map((key) => content(`/riqi/${key}`, 0.6, "daily")),
  ];
}
