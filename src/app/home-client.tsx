"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Baby,
  BookOpen,
  Bot,
  CalendarDays,
  CircleDot,
  Compass,
  Heart,
  Home,
  Moon,
  ScanLine,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLang, t } from "@/lib/i18n";
import { DailyQianCard } from "@/components/daily-qian-card";
import { getTodayQian } from "@/lib/qian/qian-list";

const TOOL_KEYS: {
  key: "hexagram" | "qian" | "ziwei" | "bazi" | "naming" | "huangli" | "dream" | "daily" | "my" | "yinyuan" | "fengshui";
  href: string;
  icon: LucideIcon;
  tone: string;
  badge?: "hot" | "new" | "free";
}[] = [
  { key: "hexagram", href: "/hexagram", icon: Compass, tone: "from-amber-400/18 via-yellow-700/8 to-transparent", badge: "hot" },
  { key: "qian", href: "/qian", icon: ScrollText, tone: "from-rose-400/18 via-red-900/10 to-transparent", badge: "new" },
  { key: "ziwei", href: "/ziwei", icon: Sparkles, tone: "from-violet-400/16 via-fuchsia-900/10 to-transparent" },
  { key: "bazi", href: "/bazi", icon: CircleDot, tone: "from-emerald-300/16 via-teal-900/10 to-transparent", badge: "new" },
  { key: "naming", href: "/naming", icon: Baby, tone: "from-pink-300/16 via-rose-900/10 to-transparent", badge: "new" },
  { key: "yinyuan", href: "/yinyuan", icon: Heart, tone: "from-red-300/18 via-red-950/12 to-transparent", badge: "new" },
  { key: "fengshui", href: "/fengshui", icon: Home, tone: "from-amber-700/20 via-orange-900/12 to-transparent", badge: "new" },
  { key: "huangli", href: "/huangli", icon: CalendarDays, tone: "from-orange-300/16 via-amber-900/10 to-transparent", badge: "free" },
  { key: "dream", href: "/dream", icon: Moon, tone: "from-blue-300/14 via-indigo-950/12 to-transparent", badge: "new" },
  { key: "daily", href: "/daily", icon: ScanLine, tone: "from-yellow-300/16 via-lime-950/8 to-transparent", badge: "free" },
  { key: "my", href: "/my", icon: BookOpen, tone: "from-zinc-200/10 via-zinc-700/8 to-transparent" },
];

export function HomeClient() {
  const lang = useLang();
  const todayQian = getTodayQian();
  const isEn = lang === "en";
  const ritualWords = isEn
    ? ["Heaven", "Earth", "I Ching", "Ba Zi", "Zi Wei", "Feng Shui", "Names", "Red Line"]
    : ["天地玄黄", "周易六爻", "八字命盘", "紫微斗数", "月老红线", "姓名五格", "风水择日", "黄历星宿"];
  const layers = isEn
    ? [
        ["01", "Ink Landscape", "A slow black-ink field sets the eastern ritual mood."],
        ["02", "Classical Symbols", "Bagua, turtle-shell texture, sticks, lines, stars."],
        ["03", "AI Inference", "Jade scanlines and data traces turn tradition into a modern reading."],
      ]
    : [
        ["01", "泼墨山水", "用流动墨色建立东方神秘感，先做氛围底色。"],
        ["02", "古法成象", "八卦、龟背、抽签、爻线、星宿作为视觉骨架。"],
        ["03", "AI 推演", "青玉扫描线与数据节点，让古典命理有一点科技锋芒。"],
      ];

  return (
    <div className="mingli-landing relative overflow-hidden">
      <div aria-hidden className="mingli-ink-field" />
      <div aria-hidden className="mingli-tech-grid" />

      <section className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center gap-10 px-4 py-12 md:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <div className="relative z-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/8 px-3 py-1 text-xs font-mono text-brand shadow-[0_0_24px_rgba(188,54,48,0.12)]">
            <Bot className="size-3.5" />
            {isEn ? "Classical metaphysics · AI inference" : "天地玄黄 · 古法命理 · AI 推演"}
          </div>

          <h1 className="max-w-3xl font-heading text-4xl font-bold leading-tight tracking-normal text-foreground md:text-6xl">
            {isEn ? "Enter the" : "入玄象之门"}
            <span className="block text-brand">
              {isEn ? "Mingli Engine" : "问一卦，知进退"}
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-muted-foreground md:text-lg">
            {isEn
              ? "I Ching, Ba Zi, Zi Wei, love readings, naming and almanac tools, presented as an eastern ritual interface with a restrained AI-punk edge."
              : "周易、八字、紫微、灵签、姻缘、起名、风水黄历汇入一座东方玄学入口。以古法为骨，以 AI 为眼，让每一次问事都有仪式感。"}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/hexagram">
              <Button size="lg" className="h-11 gap-2 bg-brand px-4 font-heading text-brand-foreground hover:bg-brand/90">
                <Compass className="size-4" />
                {t(lang, "home.hero.cta1")}
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link href="/bazi">
              <Button size="lg" variant="outline" className="h-11 gap-2 border-amber-300/25 bg-amber-300/5 px-4 font-heading text-amber-100 hover:bg-amber-300/10">
                <CircleDot className="size-4" />
                {isEn ? "Cast Ba Zi" : "测八字命盘"}
              </Button>
            </Link>
            <Link href="/yinyuan">
              <Button size="lg" variant="ghost" className="h-11 gap-2 px-4 font-heading text-rose-100 hover:bg-rose-400/10">
                <Heart className="size-4" />
                {isEn ? "Ask Love" : "问姻缘"}
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex max-w-2xl flex-wrap gap-2">
            {ritualWords.map((word) => (
              <span key={word} className="border border-amber-200/15 bg-black/20 px-2.5 py-1 text-xs text-amber-100/70">
                {word}
              </span>
            ))}
          </div>
        </div>

        <div className="relative z-10 min-h-[520px]">
          <div aria-hidden className="mingli-compass">
            <div className="mingli-compass-ring" />
            <div className="mingli-compass-core">卦</div>
            <span className="mingli-trigram top-5 left-1/2 -translate-x-1/2">乾</span>
            <span className="mingli-trigram top-1/2 right-7 -translate-y-1/2">离</span>
            <span className="mingli-trigram bottom-5 left-1/2 -translate-x-1/2">坤</span>
            <span className="mingli-trigram top-1/2 left-7 -translate-y-1/2">坎</span>
          </div>

          <div className="absolute left-0 top-8 w-full max-w-md border border-amber-200/15 bg-black/45 p-5 shadow-2xl shadow-black/40 backdrop-blur-md md:left-8">
            <div className="mb-4 flex items-center justify-between border-b border-amber-200/10 pb-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-emerald-200/70">
                  {isEn ? "Mingli Engine" : "玄象引擎"}
                </div>
                <div className="mt-1 font-heading text-xl text-amber-50">
                  {isEn ? "Classical reading interface" : "古法命理入口"}
                </div>
              </div>
              <div className="flex size-10 items-center justify-center bg-brand text-lg font-bold text-white shadow-[0_0_22px_rgba(188,54,48,0.55)]">
                卦
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["乾", "坤", "震", "巽", "坎", "离", "艮", "兑", "AI"].map((item) => (
                <div key={item} className="border border-amber-200/10 bg-amber-200/[0.03] py-3 text-center font-heading text-sm text-amber-50/85">
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {layers.map(([number, title, body]) => (
                <div key={number} className="grid grid-cols-[2.5rem_1fr] gap-3 border border-emerald-200/10 bg-emerald-300/[0.025] p-3">
                  <div className="font-mono text-xs text-emerald-200/70">{number}</div>
                  <div>
                    <div className="font-heading text-sm text-foreground">{title}</div>
                    <div className="mt-1 text-xs leading-5 text-muted-foreground">{body}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 今日一签 */}
      <section className="relative z-10 mx-auto mb-14 max-w-xl px-4">
        <div className="mb-3 text-center font-mono text-[10px] uppercase tracking-[0.35em] text-amber-200/55">
          {isEn ? "Daily oracle" : "今日签意"}
        </div>
        <DailyQianCard qian={todayQian} variant="compact" />
      </section>

      {/* 6 工具卡 */}
      <section className="relative z-10 mx-auto mb-16 max-w-7xl px-4 md:px-6">
        <div className="mb-7 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.35em] text-brand/75">
              {isEn ? "Tool matrix" : "命理工具矩阵"}
            </div>
            <h2 className="mt-2 font-heading text-2xl font-semibold md:text-3xl">{t(lang, "home.toolsTitle")}</h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            {isEn
              ? "Every entry should feel like choosing a ritual token, then receiving a clear AI-assisted interpretation."
              : "每个入口先做成“符牌”质感：古典名称清晰、功能一眼可懂，hover 时再出现轻微墨光与数据线。"}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {TOOL_KEYS.map((tk) => (
            <Link key={tk.key} href={tk.href} className="block group">
              <Card className={`relative h-full min-h-44 overflow-hidden rounded-lg border-amber-100/10 bg-gradient-to-br ${tk.tone} p-4 transition-all hover:border-amber-200/35 hover:shadow-lg hover:shadow-brand/10 group-hover:-translate-y-0.5`}>
                <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/45 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="flex items-start justify-between mb-2">
                  <div className="flex size-10 items-center justify-center border border-amber-100/15 bg-black/25 text-brand">
                    <tk.icon className="size-5" />
                  </div>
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
      <section className="relative z-10 mx-auto mt-12 max-w-7xl border-t border-amber-100/10 px-4 pt-12 md:px-6">
        <h2 className="font-heading text-2xl font-semibold mb-8 text-center">{t(lang, "home.whyTitle")}</h2>
        <div className="grid grid-cols-1 gap-6 text-sm sm:grid-cols-3">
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
      <section className="relative z-10 mt-16 pb-16 text-center">
        <Card className="inline-block rounded-lg border-brand/30 bg-gradient-to-br from-brand/10 to-amber-400/5 px-6 py-4">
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
