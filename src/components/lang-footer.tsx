"use client";

import Link from "next/link";
import { toTraditional, useLang, t } from "@/lib/i18n";

export function LangFooter({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const supportEmail = "help@mingli.dev";

  return (
    <footer
      className={
        compact
          ? "border-t border-white/10 bg-black/55 py-3 text-xs text-white/60 backdrop-blur-md"
          : "border-t border-border/40 bg-background/75 py-6 text-xs text-muted-foreground backdrop-blur-sm"
      }
    >
      <div className="container mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 text-center md:flex-row md:justify-between md:text-left">
        <p>{t(lang, "footer.disclaimer")}</p>
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-end">
          {[
            { href: "/gua", zh: "六十四卦", en: "Hexagrams" },
            { href: "/lingqian", zh: "灵签详解", en: "Verses" },
            { href: "/shengxiao", zh: "十二生肖", en: "Zodiac" },
            { href: "/riqi", zh: "黄历查询", en: "Almanac" },
            { href: "/zhishi", zh: "命理科普", en: "Guides" },
          ].map((item) => (
            <Link key={item.href} className="transition-colors hover:text-jade" href={item.href}>
              {lang === "en" ? item.en : lang === "zh-TW" ? toTraditional(item.zh) : item.zh}
            </Link>
          ))}
          <Link className="transition-colors hover:text-jade" href="/terms">
            {t(lang, "footer.terms")}
          </Link>
          <Link className="transition-colors hover:text-jade" href="/privacy">
            {t(lang, "footer.privacy")}
          </Link>
          <a className="transition-colors hover:text-jade" href={`mailto:${supportEmail}`}>
            {t(lang, "footer.support")}: {supportEmail}
          </a>
        </nav>
      </div>
    </footer>
  );
}
