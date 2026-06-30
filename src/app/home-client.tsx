"use client";

// Home — A 墨韵风格 (Ciridae-aligned)
// 原则: 无装饰, 单列居中, 80-120px section gap, 字体只 weight 400,
// letter-spacing -0.02em, 朱砂红只做印章, CTA/hover 走黑金 + 青玉,
// 按钮 1440px 胶囊 ghost outline, 不用 shadow

import Link from "next/link";
import { MingliSealMark } from "@/components/mingli-seal-mark";
import { useLang } from "@/lib/i18n";

// 11 个工具的 sigil (单字 + pinyin, 不用 Lucide icon — 跟 Ciridae "no icons" 对齐)
const TOOLS = [
  { href: "/hexagram", label: "周易", labelEn: "I Ching", sigil: "乾", sigilEn: "☰", en: "I Ching" },
  { href: "/qian", label: "灵签", labelEn: "Fortune", sigil: "签", sigilEn: "⟡", en: "Fortune" },
  { href: "/ziwei", label: "紫微", labelEn: "Zi Wei", sigil: "星", sigilEn: "✦", en: "Zi Wei" },
  { href: "/bazi", label: "八字", labelEn: "Ba Zi", sigil: "命", sigilEn: "◈", en: "Ba Zi" },
  { href: "/naming", label: "起名", labelEn: "Naming", sigil: "名", sigilEn: "◇", en: "Naming" },
  { href: "/yinyuan", label: "姻缘", labelEn: "Love", sigil: "缘", sigilEn: "♡", en: "Love" },
  { href: "/fengshui", label: "风水", labelEn: "Feng Shui", sigil: "宅", sigilEn: "⌂", en: "Feng Shui" },
  { href: "/huangli", label: "黄历", labelEn: "Almanac", sigil: "日", sigilEn: "☉", en: "Almanac" },
  { href: "/dream", label: "解梦", labelEn: "Dream", sigil: "梦", sigilEn: "☾", en: "Dream" },
  { href: "/daily", label: "每日", labelEn: "Daily", sigil: "卜", sigilEn: "✧", en: "Daily" },
  { href: "/my", label: "我的", labelEn: "My", sigil: "录", sigilEn: "▣", en: "My" },
];

export function HomeClient() {
  const lang = useLang();
  const isEn = lang === "en";
  return (
    <main className="min-h-screen flex flex-col">
      {/* 语义 h1 (sr-only): 屏幕阅读器 + SEO 看到, 视觉用户不显示 */}
      <h1 className="sr-only">{isEn ? "Mingli — Chinese metaphysics, read by AI" : "问卦 mingli — 三千年东方智慧，AI 为你解读"}</h1>

      {/* Hero — 单列居中, 大量留白 */}
      <section className="flex flex-col items-center justify-center text-center px-4 py-32 md:py-40">
        <MingliSealMark className="mb-12 size-14 drop-shadow-[0_0_28px_rgba(190,48,43,0.25)]" />

        {/* 大字标题 — Noto Serif SC weight 400, display 62px line-height 0.90 */}
        <div className="font-heading text-[clamp(2.5rem,6vw,4rem)] leading-[0.9] tracking-[-0.02em] font-normal text-foreground mb-4">
          {isEn ? "Mingli" : "问卦 mingli"}
        </div>

        {/* 一句副标题 — body-sm, 居中, 单行 */}
        <div className="text-sm tracking-[-0.02em] text-muted-foreground mb-24 md:mb-32">
          {isEn ? "Chinese metaphysics, read by AI" : "三千年东方智慧，AI 为你解读"}
        </div>

        {/* 极简链接入口 — 3 个 sigil 横排, Ciridae "pill label" 风格 */}
        <div className="flex items-center gap-3 text-sm tracking-[-0.02em]">
          {TOOLS.slice(0, 3).map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand/35 px-4 py-2 text-foreground transition-colors hover:border-jade/70 hover:text-jade"
            >
              <span className="font-heading">{isEn ? tool.sigilEn : tool.sigil}</span>
              <span>{isEn ? tool.labelEn : tool.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 2 — Manifesto, 80px gap */}
      <section className="mx-auto w-full max-w-3xl px-4 py-20 md:py-24 text-center">
        <div className="text-xs tracking-[-0.02em] uppercase text-muted-foreground mb-6">
          {isEn ? "mingli asks" : "mingli asks"}
        </div>
        <div className="font-heading text-xl md:text-2xl tracking-[-0.02em] leading-[1.1] text-foreground mb-4">
          {isEn ? "Classical Metaphysics, AI as the Lens" : "玄学为体，AI 为用"}
        </div>
        <div className="text-sm tracking-[-0.02em] leading-[1.6] text-muted-foreground max-w-md mx-auto">
          {isEn
            ? "I Ching, Zi Wei, Ba Zi, fortune sticks, naming, love, and feng shui. A focused AI interface for Chinese metaphysics, with clear cultural boundaries."
            : "周易 · 紫微 · 八字 · 灵签 · 起名 · 姻缘 · 风水 — 基于倪海厦《天纪》与江南三元世家传承。远程可做，诚实边界。风水为辅，人为为主。"}
        </div>
      </section>

      {/* Section 3 — 工具全清单 (无装饰, 11 行链接) */}
      <section className="mx-auto w-full max-w-3xl px-4 py-20 md:py-24">
        <div className="text-xs tracking-[-0.02em] uppercase text-muted-foreground mb-6 text-center">
          all tools
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-3">
          {TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex items-baseline gap-3 py-2 border-b border-foreground/10 transition-colors hover:border-jade/60"
            >
              <span className="font-heading text-lg text-foreground group-hover:text-jade">
                {isEn ? tool.sigilEn : tool.sigil}
              </span>
              <span className="text-sm tracking-[-0.02em] text-foreground">
                {isEn ? tool.labelEn : tool.label}
              </span>
              <span className="text-xs text-muted-foreground ml-auto">
                {tool.en}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 4 — Footer */}
      <footer className="mt-auto border-t border-foreground/10 py-8 text-center">
        <div className="text-xs tracking-[-0.02em] text-muted-foreground">
          {isEn ? "For cultural reference only" : "风水为辅，人为为主 · For cultural reference only"}
        </div>
      </footer>
    </main>
  );
}
