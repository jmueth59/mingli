"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLang, t } from "@/lib/i18n";
import { DailyQianCard } from "@/components/daily-qian-card";
import { getTodayQian } from "@/lib/qian/qian-list";

const TOOL_KEYS: { key: "hexagram" | "qian" | "ziwei" | "bazi" | "naming" | "huangli" | "dream" | "daily" | "my" | "yinyuan"; href: string; emoji: string; color: string; badge?: "hot" | "new" | "free" }[] = [
  { key: "hexagram", href: "/hexagram", emoji: "☰",   color: "from-amber-500/20 to-amber-600/5",       badge: "hot" },
  { key: "qian",     href: "/qian",     emoji: "🥢",  color: "from-rose-500/20 to-rose-600/5",         badge: "new" },
  { key: "ziwei",    href: "/ziwei",    emoji: "✨",  color: "from-purple-500/20 to-purple-600/5" },
  { key: "bazi",     href: "/bazi",     emoji: "☯",  color: "from-emerald-500/20 to-emerald-600/5",   badge: "new" },
  { key: "naming",   href: "/naming",   emoji: "名",  color: "from-pink-500/20 to-pink-600/5",         badge: "new" },
  { key: "yinyuan",  href: "/yinyuan",  emoji: "🔴",  color: "from-red-500/20 to-red-600/5",            badge: "new" },
  { key: "huangli",  href: "/huangli",  emoji: "📅",  color: "from-amber-500/20 to-amber-600/5",        badge: "free" },
  { key: "dream",    href: "/dream",    emoji: "🌙",  color: "from-indigo-500/20 to-indigo-600/5",      badge: "new" },
  { key: "daily",    href: "/daily",    emoji: "☀",  color: "from-yellow-500/20 to-yellow-600/5",     badge: "free" },
  { key: "my",       href: "/my",       emoji: "📚",  color: "from-zinc-500/20 to-zinc-600/5" },
];

export function HomeClient() {
  const lang = useLang();
  const todayQian = getTodayQian();

  return (
    <div className="container mx-auto max-w-6xl px-4 py-12 md:py-20">
      {/* Hero */}
      <section className="text-center mb-16">
        <div className="inline-block mb-6 px-3 py-1 text-xs font-mono rounded-full border border-brand/30 text-brand bg-brand/5">
          {t(lang, "home.hero.eyebrow")}
        </div>
        <h1 className="font-heading text-4xl md:text-6xl font-bold tracking-tight mb-4">
          {t(lang, "home.hero.titleA")} <span className="text-brand">{t(lang, "home.hero.titleB")}</span>
        </h1>
        <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed whitespace-pre-line">
          {t(lang, "home.hero.subtitle")}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/hexagram">
            <Button size="lg" className="font-heading bg-brand text-brand-foreground hover:bg-brand/90">
              {t(lang, "home.hero.cta1")}
            </Button>
          </Link>
          <Link href="/naming">
            <Button size="lg" variant="outline" className="font-heading">
              {t(lang, "home.hero.cta2")}
            </Button>
          </Link>
        </div>
      </section>

      {/* 今日一签 */}
      <section className="mb-12 max-w-md mx-auto">
        <DailyQianCard qian={todayQian} variant="compact" />
      </section>

      {/* 6 工具卡 */}
      <section className="mb-16">
        <h2 className="font-heading text-2xl font-semibold mb-6 text-center">{t(lang, "home.toolsTitle")}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {TOOL_KEYS.map((tk) => (
            <Link key={tk.key} href={tk.href} className="block group">
              <Card className={`h-full p-4 md:p-6 transition-all bg-gradient-to-br ${tk.color} hover:border-brand/50 hover:shadow-lg hover:shadow-brand/5 group-hover:-translate-y-0.5`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="text-3xl md:text-4xl text-brand">{tk.emoji}</div>
                  {tk.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand/20 text-brand font-medium">
                      {tk.badge === "free" ? t(lang, "common.free") : t(lang, tk.badge === "hot" ? "common.hot" : "common.new")}
                    </span>
                  )}
                </div>
                <div className="text-[10px] md:text-xs text-muted-foreground font-mono mb-1">{t(lang, `tool.${tk.key}.subtitle` as any)}</div>
                <h3 className="font-heading text-lg md:text-xl font-semibold mb-1.5">{t(lang, `tool.${tk.key}.title` as any)}</h3>
                <p className="text-xs md:text-sm text-muted-foreground leading-relaxed line-clamp-2 md:line-clamp-3">
                  {t(lang, `tool.${tk.key}.desc` as any)}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="border-t border-border/40 pt-12 mt-12">
        <h2 className="font-heading text-2xl font-semibold mb-8 text-center">{t(lang, "home.whyTitle")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
          <Feature
            title={t(lang, "home.why1Title")}
            body={t(lang, "home.why1Body")}
          />
          <Feature
            title={t(lang, "home.why2Title")}
            body={t(lang, "home.why2Body")}
          />
          <Feature
            title={t(lang, "home.why3Title")}
            body={t(lang, "home.why3Body")}
          />
        </div>
      </section>

      {/* 价格透明 */}
      <section className="mt-16 text-center">
        <Card className="inline-block px-6 py-4 bg-gradient-to-br from-brand/10 to-brand/5 border-brand/30">
          <p className="text-sm text-muted-foreground">{t(lang, "home.pricing")}</p>
        </Card>
      </section>
    </div>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h4 className="font-semibold mb-1.5 text-foreground">{title}</h4>
      <p className="text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
