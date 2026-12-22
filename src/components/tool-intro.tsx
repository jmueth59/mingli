"use client";

// 主力工具页呈现层对齐条: 产出 / 耗时 / 扣点明示 + 定价入口
// data-guest-allow: 游客锁定状态下定价链接仍可点 (定价页本身不锁定)

import Link from "next/link";
import { toTraditional, useLang } from "@/lib/i18n";

export function ToolIntro({
  outputZh,
  outputEn,
  timeZh,
  timeEn,
}: {
  outputZh: string;
  outputEn: string;
  timeZh: string;
  timeEn: string;
}) {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  return (
    <div
      data-guest-allow
      className="container mx-auto max-w-3xl px-4 pt-6"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-brand/25 bg-card/60 px-4 py-3 text-xs md:text-sm text-muted-foreground">
        <span className="text-foreground">{c(outputZh, outputEn)}</span>
        <span>{c(timeZh, timeEn)}</span>
        <span className="text-brand">
          {c("排盘免费 · AI 解读扣 1 次（Pro 不扣）", "Charting free · AI reading 1 credit (Pro unlimited)")}
        </span>
        <Link href="/pricing" className="ml-auto shrink-0 underline transition-colors hover:text-jade">
          {c("定价", "Pricing")}
        </Link>
      </div>
    </div>
  );
}
