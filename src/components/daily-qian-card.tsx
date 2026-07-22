"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { toTraditional, useLang } from "@/lib/i18n";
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
  "上上": "Strongly positive", "上": "Positive", "中上": "Mildly positive", "中": "Neutral",
  "中下": "Mixed", "下": "Cautious", "下下": "Strongly cautious",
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

function categoryGuidance(category: string, lang: ReturnType<typeof useLang>) {
  const positive = category.startsWith("上") || category === "中上";
  const simplified = positive
    ? "签意分类偏积极，可作为检查推进条件的提示，但不代表结果必然有利。"
    : category.startsWith("中")
      ? "签意分类偏中性，重点是补足信息、校准节奏，而不是急于判断吉凶。"
      : "签意分类偏谨慎，适合先缩小风险和验证假设，不代表事情必然失败。";
  if (lang === "en") {
    if (positive) return "The editorial category leans positive, but it does not guarantee a favorable outcome.";
    if (category.startsWith("中")) return "The editorial category is neutral. Use it to reflect on evidence and timing.";
    return "The editorial category is cautious. Use it to reduce risk and test assumptions first.";
  }
  return lang === "zh-TW" ? toTraditional(simplified) : simplified;
}

export function DailyQianCard({ qian, variant = "compact", dateStr }: Props) {
  const lang = useLang();
  const isFull = variant === "full";
  const badgeClass = CATEGORY_BADGE[qian.category] || CATEGORY_BADGE["中"];
  const catLabel = lang === "en"
    ? CATEGORY_EN[qian.category] || qian.category
    : lang === "zh-TW" ? toTraditional(qian.category) : qian.category;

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
              Editorial tone: {catLabel}
            </div>
            <div className="font-heading text-2xl md:text-3xl font-semibold text-amber-100 leading-relaxed">
              Daily Cultural Verse
            </div>
            <div className="text-xs text-amber-300/60 mt-4">
              Original cultural content from the mingli editorial library
            </div>
          </div>
          <CardContent className="py-6 space-y-4">
            <div>
              <div className="text-xs text-muted-foreground mb-2">Reading Note</div>
              <p className="text-sm leading-relaxed text-foreground/90">
                {categoryGuidance(qian.category, lang)} These verses are original cultural content, not a historical temple oracle.
              </p>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-amber-950/40 via-amber-900/20 to-amber-950/40 p-8 md:p-12 text-center">
          <div className="text-xs text-amber-300/80 tracking-widest mb-2">
            {dateStr || new Date().toLocaleDateString(lang === "zh-TW" ? "zh-TW" : "zh-CN")}
          </div>
          <div className="text-xs text-amber-300/60 mb-2">{lang === "zh-TW" ? toTraditional(qian.number) : qian.number}</div>
          <div className={`inline-block px-4 py-1 rounded-full text-sm font-semibold mb-6 ${badgeClass}`}>
            {catLabel} · {lang === "zh-TW" ? toTraditional(qian.title) : qian.title}
          </div>
          <div className="font-heading text-2xl md:text-3xl font-semibold text-amber-100 leading-relaxed whitespace-pre-line">
            {lang === "zh-TW" ? toTraditional(qian.poem) : qian.poem}
          </div>
          <div className="text-xs text-amber-300/60 mt-4">
            {lang === "zh-TW" ? "五行" : "五行"}: <span className="text-amber-200">{qian.element}</span> · {lang === "zh-TW" ? "常見場景" : "常见场景"}: {lang === "zh-TW" ? toTraditional(qian.scenarios.join(" · ")) : qian.scenarios.join(" · ")}
          </div>
        </div>
        <CardContent className="py-6 space-y-4">
          <div>
            <div className="text-xs text-muted-foreground mb-2">
              {lang === "zh-TW" ? "籤意參考" : "签意参考"}
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">{categoryGuidance(qian.category, lang)}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              {lang === "zh-TW"
                ? "本站籤詩為文化創作內容，不對應特定寺廟或歷史籤譜。"
                : "本站签诗为文化创作内容，不对应特定寺庙或历史签谱。"}
            </p>
          </div>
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
              {lang === "en" ? "Today's Reflection" : lang === "zh-TW" ? "今日一籤" : "今日一签"}
            </div>
            <div className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${badgeClass}`}>
              {catLabel}
            </div>
          </div>
          <div className="font-heading text-lg font-semibold text-amber-100 mb-1 truncate">
            {lang === "en" ? "Daily Cultural Verse" : lang === "zh-TW" ? toTraditional(qian.title) : qian.title}
          </div>
          <div className="text-xs text-amber-200/60 line-clamp-2 whitespace-pre-line">
            {lang === "en" ? "An original verse for daily reflection." : lang === "zh-TW" ? toTraditional(qian.poem.split("\n")[0]) : qian.poem.split("\n")[0]}
          </div>
          <div className="text-[10px] text-amber-300/40 mt-2 group-hover:text-amber-300/70 transition-colors">
            {lang === "en" ? "View today's verse →" : lang === "zh-TW" ? "查看今日籤詩 →" : "查看今日签诗 →"}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
