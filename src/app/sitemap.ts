// app/sitemap.ts — Next.js 16 内置 sitemap
// P0 #4 — 排除 /my (用户历史敏感) + /intro (引导页) + /admin
import type { MetadataRoute } from "next";
import { PAGES, SITE_URL } from "@/lib/seo";

// P0 #4 — 不被搜索引擎爬的路径
const EXCLUDED_PATHS = new Set<string>([
  "/my",      // 用户历史 (含 personal reading + email)
  "/home",    // 已合并到 / 并重定向, 不再单独索引
  "/intro",   // 引导页 (全屏动画, 不需 SEO)
  "/admin",   // 预留
]);

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return Object.values(PAGES)
    .filter((p) => !EXCLUDED_PATHS.has(p.path))
    .map((p) => ({
      url: `${SITE_URL}${p.path}`,
      lastModified,
      changeFrequency: p.path === "/" ? "weekly" : "monthly",
      priority: p.path === "/" ? 1.0 : p.path === "/pricing" ? 0.9 : 0.8,
    }));
}
