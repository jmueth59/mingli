// app/robots.ts — Next.js 16 内置 robots
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/my"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
