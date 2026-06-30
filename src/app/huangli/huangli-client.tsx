"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLang } from "@/lib/i18n";
import type { HuangliResult } from "@/lib/huangli/huangli";

interface Props {
  initial: HuangliResult;
  initialDate: string;
}

// ===== helpers (module-scope, stable identity) =====

// 把显示用日期 (zh-CN long format) 转回 YYYY-MM-DD
function ymdFromDisplay(display: string): string {
  const d = new Date(display);
  if (isNaN(d.getTime())) {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 年/月范围 (1900-2100)
const YEARS = Array.from({ length: 201 }, (_, i) => 1900 + i);
const MONTHS = [
  { v: 1, zh: "1月", en: "Jan" },
  { v: 2, zh: "2月", en: "Feb" },
  { v: 3, zh: "3月", en: "Mar" },
  { v: 4, zh: "4月", en: "Apr" },
  { v: 5, zh: "5月", en: "May" },
  { v: 6, zh: "6月", en: "Jun" },
  { v: 7, zh: "7月", en: "Jul" },
  { v: 8, zh: "8月", en: "Aug" },
  { v: 9, zh: "9月", en: "Sep" },
  { v: 10, zh: "10月", en: "Oct" },
  { v: 11, zh: "11月", en: "Nov" },
  { v: 12, zh: "12月", en: "Dec" },
];

function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate();
}

function luckClass(luck: string): string {
  if (luck === "吉") return "text-emerald-400";
  if (luck === "凶") return "text-red-400";
  return "text-zinc-400";
}

function formatDateLabel(value: string, lang: string): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString(lang === "en" ? "en-US" : "zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

// ===== CustomDatePicker (module-scope component) =====

function CustomDatePicker({
  lang,
  currentDate,
  disabled,
  onPick,
}: {
  lang: string;
  currentDate: string;
  disabled: boolean;
  onPick: (ymd: string) => void;
}) {
  const cur = ymdFromDisplay(currentDate);
  const [cy, cm, cd] = cur.split("-").map(Number);

  const [y, setY] = useState(cy);
  const [m, setM] = useState(cm);
  const [d, setD] = useState(cd);

  useEffect(() => {
    if (cy !== y) setY(cy);
    if (cm !== m) setM(cm);
    if (cd !== d) setD(cd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cy, cm, cd]);

  const days = daysInMonth(y, m);
  const dayOptions = Array.from({ length: days }, (_, i) => i + 1);

  return (
    <div className="ml-2 inline-flex items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{lang === "en" ? "Pick" : "自定义"}</span>
      <select
        aria-label={lang === "en" ? "Year" : "年"}
        value={y}
        disabled={disabled}
        onChange={(e) => {
          const ny = Number(e.target.value);
          setY(ny);
          const nd = Math.min(d, daysInMonth(ny, m));
          setD(nd);
        }}
        className="rounded-md border border-foreground/20 bg-background px-1.5 py-1 text-foreground focus:outline-none focus:border-jade"
      >
        {YEARS.map((yr) => (
          <option key={yr} value={yr}>
            {yr}
          </option>
        ))}
      </select>
      <span className="text-muted-foreground">{lang === "en" ? "/" : "年"}</span>
      <select
        aria-label={lang === "en" ? "Month" : "月"}
        value={m}
        disabled={disabled}
        onChange={(e) => {
          const nm = Number(e.target.value);
          setM(nm);
          setD(Math.min(d, daysInMonth(y, nm)));
        }}
        className="rounded-md border border-foreground/20 bg-background px-1.5 py-1 text-foreground focus:outline-none focus:border-jade"
      >
        {MONTHS.map((mo) => (
          <option key={mo.v} value={mo.v}>
            {lang === "en" ? mo.en : mo.zh}
          </option>
        ))}
      </select>
      <span className="text-muted-foreground">{lang === "en" ? "/" : "月"}</span>
      <select
        aria-label={lang === "en" ? "Day" : "日"}
        value={d}
        disabled={disabled}
        onChange={(e) => setD(Number(e.target.value))}
        className="rounded-md border border-foreground/20 bg-background px-1.5 py-1 text-foreground focus:outline-none focus:border-jade"
      >
        {dayOptions.map((dy) => (
          <option key={dy} value={dy}>
            {dy}
          </option>
        ))}
      </select>
      <span className="text-muted-foreground">{lang === "en" ? "" : "日"}</span>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        className="rounded-full"
        onClick={() => {
          const ymd = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          onPick(ymd);
        }}
      >
        {lang === "en" ? "Go" : "查询"}
      </Button>
    </div>
  );
}

// ===== main =====

export function HuangliClient({ initial, initialDate }: Props) {
  const lang = useLang();
  const [result, setResult] = useState(initial);
  const [dateStr, setDateStr] = useState(initialDate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchDate(date: string) {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/huangli?date=${date}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || (lang === "en" ? "Lookup failed" : "查询失败"));
      setResult(data);
      setDateStr(date);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  function today() {
    const d = new Date();
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    fetchDate(ymd);
  }

  // 基于当前显示日期 (dateStr) 移动 delta 天 — 不是从 today 移动
  function shiftDay(delta: number) {
    const cur = ymdFromDisplay(dateStr);
    const [y, m, d] = cur.split("-").map(Number);
    const base = new Date(y, m - 1, d);
    base.setDate(base.getDate() + delta);
    const ymd = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
    fetchDate(ymd);
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* 标题 + 日期切换 */}
      <div className="text-center mb-6">
        <div className="text-xs text-muted-foreground tracking-widest mb-1">{formatDateLabel(dateStr, lang)}</div>
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === "en" ? "Today's Almanac" : "今日黄历"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === "en" ? "Auspicious activities · time periods · clashes · traditional notes" : "宜忌 · 时辰 · 冲煞 · 彭祖百忌"}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => shiftDay(-1)} disabled={loading} variant="ghost" size="sm">← {lang === "en" ? "Yesterday" : "昨天"}</Button>
          <Button onClick={today} disabled={loading} variant="outline" size="sm">{lang === "en" ? "Today" : "今日"}</Button>
          <Button onClick={() => shiftDay(1)} disabled={loading} variant="ghost" size="sm">{lang === "en" ? "Tomorrow" : "明天"} →</Button>
          <CustomDatePicker
            lang={lang}
            currentDate={dateStr}
            disabled={loading}
            onPick={fetchDate}
          />
        </div>
      </div>

      {error && <div className="mb-4 text-sm text-destructive">{error}</div>}

      {lang === "en" && (
        <Card className="mb-4">
          <CardContent className="py-6 text-center">
            <div className="font-heading text-lg text-brand mb-2">Classical Almanac Source</div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The detailed auspicious and inauspicious items are based on classical Chinese almanac terms. A full English terminology layer is not enabled yet. Switch to Chinese to inspect the source details.
            </p>
          </CardContent>
        </Card>
      )}

      {/* 农历 + 干支 */}
      {lang !== "en" && <Card className="mb-4 bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/30">
        <CardContent className="py-4">
          <div className="text-center">
            <div className="text-lg font-heading font-semibold text-amber-100">
              {result.lunar.yearInChinese}年 {result.lunar.monthInChinese}月 {result.lunar.dayInChinese}
            </div>
            <div className="text-xs text-amber-200/60 mt-1 font-mono">
              {result.lunar.ganzhi} · 五行 {result.wuxing}
            </div>
            <div className="text-xs text-amber-200/60 mt-1">
              {result.lunar.yearShengXiao}年 · 生肖 {result.lunar.dayShengXiao}
            </div>
          </div>
        </CardContent>
      </Card>}

      {/* 宜忌 */}
      {lang !== "en" && <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">宜</div>
              <div className="text-[10px] text-muted-foreground">Suitable</div>
            </div>
            <div className="text-sm leading-relaxed text-emerald-100/90">
              {result.yi.length > 0 ? result.yi.join(" · ") : "无"}
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold">忌</div>
              <div className="text-[10px] text-muted-foreground">Avoid</div>
            </div>
            <div className="text-sm leading-relaxed text-red-100/90">
              {result.ji.length > 0 ? result.ji.join(" · ") : "无"}
            </div>
          </CardContent>
        </Card>
      </div>}

      {/* 冲煞 + 28 宿 + 彭祖百忌 + 胎神 */}
      {lang !== "en" && <Card className="mb-4">
        <CardContent className="py-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs text-muted-foreground mb-1">冲煞</div>
            <div className="font-semibold">{result.chong}</div>
            <div className="text-xs text-muted-foreground mt-0.5">煞{result.sha}方</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">28 宿</div>
            <div className="font-semibold">{result.xiu.name}宿</div>
            <div className={`text-xs mt-0.5 ${luckClass(result.xiu.luck)}`}>{result.xiu.luck}</div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-muted-foreground mb-1">彭祖百忌</div>
            <div className="text-xs leading-relaxed">{result.pengzu.gan}</div>
            <div className="text-xs leading-relaxed">{result.pengzu.zhi}</div>
          </div>
          {result.position.tai && (
            <div className="col-span-2">
              <div className="text-xs text-muted-foreground mb-1">胎神</div>
              <div className="text-xs">{result.position.tai} · 房母{result.position.fu}</div>
            </div>
          )}
        </CardContent>
      </Card>}

      {/* 12 时辰吉凶 */}
      {lang !== "en" && <Card>
        <CardContent className="py-4">
          <div className="text-xs text-muted-foreground mb-3">12 时辰吉凶</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {result.hours.map((h) => (
              <div key={h.index} className="border border-border/40 rounded-md p-2 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-semibold">{h.zhi}时</div>
                  <div className={`font-mono ${luckClass(h.luck)}`}>{h.luck}</div>
                </div>
                <div className="text-[10px] text-muted-foreground mb-1">{h.range}</div>
                {h.yi.length > 0 && (
                  <div className="text-emerald-300/80 text-[10px] leading-relaxed">
                    宜 {h.yi.slice(0, 2).join("、")}
                  </div>
                )}
                {h.ji.length > 0 && (
                  <div className="text-red-300/80 text-[10px] leading-relaxed">
                    忌 {h.ji.slice(0, 2).join("、")}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>}

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === "en" ? "Based on traditional Chinese almanac" : "基于传统老黄历，仅供文化参考"}
      </div>
    </div>
  );
}
