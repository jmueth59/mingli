"use client";

import Link from "next/link";
import { DailyQianCard } from "@/components/daily-qian-card";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import type { Qian } from "@/lib/qian/qian-list";

interface Props {
  qian: Qian;
  dateStr: string;
}

export function DailyPageClient({ qian, dateStr }: Props) {
  const lang = useLang();
  const [year, month, day] = dateStr.split("-").map(Number);
  const displayDate = new Date(year, month - 1, day).toLocaleDateString(lang === "en" ? "en-US" : "zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 md:py-12">
      <div className="text-center mb-6">
        <div className="text-xs text-muted-foreground tracking-widest mb-1">
          {displayDate}
        </div>
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === "en" ? "Today's Fortune" : "今日一签"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === "en" ? "Your daily luck reading from the Mingli oracle" : "问卦 mingli 每日运势"}
        </p>
      </div>

      <DailyQianCard qian={qian} variant="full" dateStr={displayDate} />

      <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
        <Link href="/qian">
          <Button size="lg" className="w-full sm:w-auto bg-brand text-brand-foreground hover:bg-brand/90">
            {lang === "en" ? "🎋 Draw your own fortune stick" : "🎋 自己摇一签"}
          </Button>
        </Link>
        <Link href="/hexagram">
          <Button size="lg" variant="outline" className="w-full sm:w-auto">
            {lang === "en" ? "☰ Cast a hexagram" : "☰ 起一卦"}
          </Button>
        </Link>
      </div>
    </div>
  );
}
