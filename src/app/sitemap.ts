// app/sitemap.ts — Next.js 16 内置 sitemap
import type { MetadataRoute } from "next";
import { PAGES, SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return Object.values(PAGES).map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified,
    changeFrequency: p.path === "/" || p.path === "/home" ? "weekly" : "monthly",
    priority: p.path === "/" ? 1.0 : p.path === "/home" ? 0.95 : 0.8,
  }));
}
