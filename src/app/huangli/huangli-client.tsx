"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toTraditional, useLang, type Lang } from "@/lib/i18n";
import type { HuangliResult } from "@/lib/huangli/huangli";

interface Props {
  initial: HuangliResult;
  initialDate: string;
}

const YEARS = Array.from({ length: 201 }, (_, i) => 1900 + i);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function text(lang: Lang, simplified: string, english: string): string {
  if (lang === "en") return english;
  return lang === "zh-TW" ? toTraditional(simplified) : simplified;
}

function value(lang: Lang, input: string): string {
  return lang === "zh-TW" ? toTraditional(input) : input;
}

function parseYmd(input: string): [number, number, number] | null {
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) return null;
  return [year, month, day];
}

function formatYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function shanghaiToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : "";
}

function shiftYmd(input: string, delta: number): string {
  const parsed = parseYmd(input);
  if (!parsed) return input;
  const date = new Date(Date.UTC(parsed[0], parsed[1] - 1, parsed[2] + delta));
  return formatYmd(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function formatDateLabel(input: string, lang: Lang): string {
  const parsed = parseYmd(input);
  if (!parsed) return input;
  const date = new Date(Date.UTC(parsed[0], parsed[1] - 1, parsed[2], 12));
  return date.toLocaleDateString(lang === "en" ? "en-US" : lang === "zh-TW" ? "zh-TW" : "zh-CN", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function luckClass(luck: string): string {
  if (luck === "吉" || luck === "Favorable") return "text-emerald-400";
  if (luck === "凶" || luck === "Unfavorable") return "text-red-400";
  return "text-zinc-400";
}

function CustomDatePicker({
  lang,
  currentDate,
  disabled,
  onPick,
}: {
  lang: Lang;
  currentDate: string;
  disabled: boolean;
  onPick: (ymd: string) => void;
}) {
  const parsed = parseYmd(currentDate) || [2026, 1, 1];
  const [year, setYear] = useState(parsed[0]);
  const [month, setMonth] = useState(parsed[1]);
  const [day, setDay] = useState(parsed[2]);
  const dayOptions = Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1);

  return (
    <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{text(lang, "自定义", "Pick date")}</span>
      <select
        aria-label={text(lang, "年", "Year")}
        value={year}
        disabled={disabled}
        onChange={(event) => {
          const nextYear = Number(event.target.value);
          setYear(nextYear);
          setDay(Math.min(day, daysInMonth(nextYear, month)));
        }}
        className="rounded-md border border-foreground/20 bg-background px-1.5 py-1 text-foreground focus:border-jade focus:outline-none"
      >
        {YEARS.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <span className="text-muted-foreground">{lang === "en" ? "/" : "年"}</span>
      <select
        aria-label={text(lang, "月", "Month")}
        value={month}
        disabled={disabled}
        onChange={(event) => {
          const nextMonth = Number(event.target.value);
          setMonth(nextMonth);
          setDay(Math.min(day, daysInMonth(year, nextMonth)));
        }}
        className="rounded-md border border-foreground/20 bg-background px-1.5 py-1 text-foreground focus:border-jade focus:outline-none"
      >
        {MONTHS.map((label, index) => (
          <option key={label} value={index + 1}>{lang === "en" ? label : `${index + 1}月`}</option>
        ))}
      </select>
      <span className="text-muted-foreground">{lang === "en" ? "/" : "月"}</span>
      <select
        aria-label={text(lang, "日", "Day")}
        value={day}
        disabled={disabled}
        onChange={(event) => setDay(Number(event.target.value))}
        className="rounded-md border border-foreground/20 bg-background px-1.5 py-1 text-foreground focus:border-jade focus:outline-none"
      >
        {dayOptions.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      {lang !== "en" && <span className="text-muted-foreground">日</span>}
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        className="rounded-full"
        onClick={() => onPick(formatYmd(year, month, day))}
      >
        {text(lang, "查询", "View")}
      </Button>
    </div>
  );
}

export function HuangliClient({ initial, initialDate }: Props) {
  const lang = useLang();
  const [result, setResult] = useState(initial);
  const [dateStr, setDateStr] = useState(initialDate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  async function fetchDate(date: string, requestedLang: Lang = lang) {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        date,
        language: requestedLang === "en" ? "en" : "zh",
      });
      const response = await fetch(`/api/huangli?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || text(requestedLang, "查询失败", "Lookup failed"));
      if (currentRequest !== requestId.current) return;
      setResult(data);
      setDateStr(date);
    } catch (caught) {
      if (currentRequest !== requestId.current) return;
      setError(caught instanceof Error ? caught.message : text(requestedLang, "查询失败", "Lookup failed"));
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }

  useEffect(() => {
    const wantedLocale = lang === "en" ? "en" : "zh";
    if (result.locale !== wantedLocale) void fetchDate(dateStr, lang);
    // fetchDate is intentionally triggered only when the selected language or displayed result changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, result.locale]);

  const isEnglish = lang === "en";
  const display = (input: string) => value(lang, input);

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 text-center">
        <div className="mb-1 text-xs tracking-widest text-muted-foreground">{formatDateLabel(dateStr, lang)}</div>
        <h1 className="mb-2 font-heading text-3xl font-semibold md:text-4xl">
          {text(lang, "今日黄历", "Daily Almanac Reference")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {text(lang, "传统历法字段 · 宜忌 · 时辰 · 冲煞 · 彭祖百忌", "Traditional calendar fields · Yi/Ji · shichen · clashes · Pengzu aphorisms")}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => fetchDate(shiftYmd(dateStr, -1))} disabled={loading} variant="ghost" size="sm">
            ← {text(lang, "昨天", "Previous day")}
          </Button>
          <Button onClick={() => fetchDate(shanghaiToday())} disabled={loading} variant="outline" size="sm">
            {text(lang, "今日", "Today")}
          </Button>
          <Button onClick={() => fetchDate(shiftYmd(dateStr, 1))} disabled={loading} variant="ghost" size="sm">
            {text(lang, "明天", "Next day")} →
          </Button>
          <CustomDatePicker
            key={dateStr}
            lang={lang}
            currentDate={dateStr}
            disabled={loading}
            onPick={fetchDate}
          />
        </div>
      </div>

      {loading && <div className="mb-4 text-center text-xs text-muted-foreground">{text(lang, "读取中…", "Loading…")}</div>}
      {error && <div className="mb-4 text-sm text-destructive">{error}</div>}

      <Card className="mb-4 border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-amber-600/5">
        <CardContent className="py-4">
          <div className="text-center">
            <div className="font-heading text-lg font-semibold text-amber-100">
              {isEnglish
                ? `Lunar month ${result.lunar.monthNumber}, day ${result.lunar.dayNumber}`
                : `${display(result.lunar.yearInChinese)}年 ${display(result.lunar.monthInChinese)}月 ${display(result.lunar.dayInChinese)}`}
            </div>
            <div className="mt-1 font-mono text-xs text-amber-200/60">
              {display(result.lunar.ganzhi)} · {text(lang, "日干支五行", "Day stem/branch phases")} {display(result.wuxing)}
            </div>
            <div className="mt-1 text-xs text-amber-200/60">
              {text(lang, "年生肖", "Year zodiac")}: {display(result.lunar.yearShengXiao)} · {text(lang, "日生肖", "Day zodiac")}: {display(result.lunar.dayShengXiao)}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="py-4">
            <div className="mb-2 flex items-center gap-2">
              <div className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                {text(lang, "宜", "Yi")}
              </div>
              <div className="text-[10px] text-muted-foreground">{text(lang, "传统列项", "Traditionally listed")}</div>
            </div>
            <div className="text-sm leading-relaxed text-emerald-100/90">
              {result.yi.length > 0 ? result.yi.map(display).join(" · ") : text(lang, "无", "None")}
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="py-4">
            <div className="mb-2 flex items-center gap-2">
              <div className="rounded bg-red-500/20 px-2 py-0.5 text-xs font-semibold text-red-300">
                {text(lang, "忌", "Ji")}
              </div>
              <div className="text-[10px] text-muted-foreground">{text(lang, "传统列项", "Traditionally listed")}</div>
            </div>
            <div className="text-sm leading-relaxed text-red-100/90">
              {result.ji.length > 0 ? result.ji.map(display).join(" · ") : text(lang, "无", "None")}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-4">
        <CardContent className="grid grid-cols-1 gap-4 py-4 text-sm sm:grid-cols-2 md:grid-cols-4">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">{text(lang, "冲煞", "Clash and sha")}</div>
            <div className="font-semibold">{display(result.chong)}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{text(lang, "煞方", "Sha direction")}: {display(result.sha)}</div>
          </div>
          <div>
            <div className="mb-1 text-xs text-muted-foreground">{text(lang, "二十八宿", "Lunar mansion")}</div>
            <div className="font-semibold">{display(result.xiu.name)}{isEnglish ? "" : "宿"}</div>
            <div className={`mt-0.5 text-xs ${luckClass(result.xiu.luck)}`}>{display(result.xiu.luck)}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="mb-1 text-xs text-muted-foreground">{text(lang, "彭祖百忌", "Pengzu aphorisms")}</div>
            <div className="text-xs leading-relaxed">{display(result.pengzu.gan)}</div>
            <div className="text-xs leading-relaxed">{display(result.pengzu.zhi)}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="mb-1 text-xs text-muted-foreground">{text(lang, "传统方位字段", "Traditional position fields")}</div>
            <div className="text-xs">{text(lang, "胎神", "Fetal spirit position")}: {display(result.position.tai)}</div>
            <div className="mt-1 text-xs">
              {text(lang, "福神", "Fortune-spirit direction")}: {display(result.position.fu)} · {display(result.position.fuDescription)}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="py-4">
          <div className="mb-3 text-xs text-muted-foreground">{text(lang, "十二时辰传统分类", "Traditional shichen classifications")}</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {result.hours.map((hour) => (
              <div key={hour.index} className="rounded-md border border-border/40 p-2 text-xs">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="font-semibold">{display(hour.ganZhi)} {text(lang, "时", "period")}</div>
                  <div className={`font-mono ${luckClass(hour.luck)}`}>{display(hour.luck)}</div>
                </div>
                <div className="mb-1 text-[10px] text-muted-foreground">
                  {hour.range} · {display(hour.tianShen)} · {display(hour.tianShenType)}
                </div>
                {hour.yi.length > 0 && (
                  <div className="text-[10px] leading-relaxed text-emerald-300/80">
                    {text(lang, "宜", "Yi")} {hour.yi.slice(0, 2).map(display).join(isEnglish ? ", " : "、")}
                  </div>
                )}
                {hour.ji.length > 0 && (
                  <div className="text-[10px] leading-relaxed text-red-300/80">
                    {text(lang, "忌", "Ji")} {hour.ji.slice(0, 2).map(display).join(isEnglish ? ", " : "、")}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-1 py-6 text-center text-xs text-muted-foreground/70">
        {result.limitations.map((item) => <div key={item}>{display(item)}</div>)}
        <div>{text(lang, "数据方法", "Data method")}: {result.method.source} {result.method.sourceVersion}</div>
      </div>
    </div>
  );
}
