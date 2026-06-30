"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { useLang } from "@/lib/i18n";
import type { Qian } from "@/lib/qian/qian-list";

interface Props {
  qian: Qian;
  /** "compact" = 主页小卡, "full" = 独立页大卡 */
  variant?: "compact" | "full";
  dateStr?: string;
}

const CATEGORY_BADGE: Record<string, string> = {
  "上上": "bg-gradient-to-r from-amber-500 to-yellow-400 text-amber-950",
  "上": "bg-amber-500/20 text-amber-400 border border-amber-500/40",
  "中上": "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40",
  "中": "bg-zinc-500/20 text-zinc-300 border border-zinc-500/40",
  "中下": "bg-slate-500/20 text-slate-400 border border-slate-500/40",
  "下": "bg-red-500/20 text-red-400 border border-red-500/40",
  "下下": "bg-red-700/30 text-red-300 border border-red-700/50",
};

const CATEGORY_EN: Record<string, string> = {
  "上上": "Best", "上": "Great", "中上": "Good", "中": "Fair",
  "中下": "Mixed", "下": "Low", "下下": "Worst",
};

const CHINESE_DIGIT: Record<string, number> = {
  零: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

function parseChineseNumber(value: string) {
  if (/^\d+$/.test(value)) return Number(value);
  if (value === "十") return 10;
  const tenIndex = value.indexOf("十");
  if (tenIndex >= 0) {
    const left = value.slice(0, tenIndex);
    const right = value.slice(tenIndex + 1);
    const tens = left ? CHINESE_DIGIT[left] ?? 0 : 1;
    const ones = right ? CHINESE_DIGIT[right] ?? 0 : 0;
    return tens * 10 + ones;
  }
  return CHINESE_DIGIT[value] ?? null;
}

function stickNumberLabel(value: string) {
  const match = value.match(/^第(.+)签$/);
  if (!match) return value;
  return String(parseChineseNumber(match[1]) ?? value);
}

export function DailyQianCard({ qian, variant = "compact", dateStr }: Props) {
  const lang = useLang();
  const isFull = variant === "full";
  const badgeClass = CATEGORY_BADGE[qian.category] || CATEGORY_BADGE["中"];
  const catLabel = lang === "en" ? CATEGORY_EN[qian.category] || qian.category : qian.category;

  if (isFull) {
    if (lang === "en") {
      return (
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-amber-950/40 via-amber-900/20 to-amber-950/40 p-8 md:p-12 text-center">
            <div className="text-xs text-amber-300/80 tracking-widest mb-2">
              {dateStr || new Date().toLocaleDateString("en-US")}
            </div>
            <div className="text-xs text-amber-300/60 mb-2">Stick #{stickNumberLabel(qian.number)}</div>
            <div className={`inline-block px-4 py-1 rounded-full text-sm font-semibold mb-6 ${badgeClass}`}>
              {catLabel}
            </div>
            <div className="font-heading text-2xl md:text-3xl font-semibold text-amber-100 leading-relaxed">
              Daily Fortune Stick
            </div>
            <div className="text-xs text-amber-300/60 mt-4">
              Classical Chinese source text is available in Chinese mode.
            </div>
          </div>
          <CardContent className="py-6 space-y-4">
            <div>
              <div className="text-xs text-muted-foreground mb-2">Reading Note</div>
              <p className="text-sm leading-relaxed text-foreground/90">
                This daily draw uses the original Chinese fortune-stick corpus. A full English interpretation layer is not enabled yet.
              </p>
            </div>
            <Link href="/qian" className="block text-center py-2 text-sm text-brand hover:text-brand/80 transition-colors">
              🎋 Draw your own fortune stick →
            </Link>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-amber-950/40 via-amber-900/20 to-amber-950/40 p-8 md:p-12 text-center">
          <div className="text-xs text-amber-300/80 tracking-widest mb-2">
            {dateStr || new Date().toLocaleDateString("zh-CN")}
          </div>
          <div className="text-xs text-amber-300/60 mb-2">{qian.number}</div>
          <div className={`inline-block px-4 py-1 rounded-full text-sm font-semibold mb-6 ${badgeClass}`}>
            {catLabel} · {qian.title}
          </div>
          <div className="font-heading text-2xl md:text-3xl font-semibold text-amber-100 leading-relaxed whitespace-pre-line">
            {qian.poem}
          </div>
          <div className="text-xs text-amber-300/60 mt-4">
            五行: <span className="text-amber-200">{qian.element}</span> · 常见场景: {qian.scenarios.join(" · ")}
          </div>
        </div>
        <CardContent className="py-6 space-y-4">
          <div>
            <div className="text-xs text-muted-foreground mb-2">
              传统解读
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">{qian.interpretation}</p>
          </div>
          <Link
            href="/qian"
            className="block text-center py-2 text-sm text-brand hover:text-brand/80 transition-colors"
          >
            🎋 自己摇一签 →
          </Link>
        </CardContent>
      </Card>
    );
  }

  // compact
  return (
    <Link href="/daily" className="block group">
      <Card className="overflow-hidden bg-gradient-to-br from-amber-500/10 via-amber-600/5 to-amber-700/5 border-amber-500/30 hover:border-amber-500/60 transition-all hover:shadow-lg hover:shadow-amber-500/10">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-[10px] text-amber-300/80 tracking-widest uppercase">
              {lang === "en" ? "Today's Fortune" : "今日一签"}
            </div>
            <div className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${badgeClass}`}>
              {catLabel}
            </div>
          </div>
          <div className="font-heading text-lg font-semibold text-amber-100 mb-1 truncate">
            {lang === "en" ? "Daily Fortune Stick" : qian.title}
          </div>
          <div className="text-xs text-amber-200/60 line-clamp-2 whitespace-pre-line">
            {lang === "en" ? "Original Chinese reading available in Chinese mode." : qian.poem.split("\n")[0]}
          </div>
          <div className="text-[10px] text-amber-300/40 mt-2 group-hover:text-amber-300/70 transition-colors">
            {lang === "en" ? "View full reading →" : "查看完整解读 →"}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
