"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FlyingStarDirection, FlyingStarElement, FlyingStarResult } from "@/lib/fengshui/flying-star";
import { useLang } from "@/lib/i18n";
import { localText, postFengshuiStream } from "./fengshui-stream";

const BOARD_ORDER: FlyingStarDirection[] = ["东南", "南", "西南", "东", "中", "西", "东北", "北", "西北"];

const DIRECTION_EN: Record<FlyingStarDirection, string> = {
  中: "Center", 西北: "Northwest", 西: "West", 东北: "Northeast", 南: "South",
  北: "North", 西南: "Southwest", 东: "East", 东南: "Southeast",
};

const DIRECTION_TW: Record<FlyingStarDirection, string> = {
  中: "中", 西北: "西北", 西: "西", 东北: "東北", 南: "南",
  北: "北", 西南: "西南", 东: "東", 东南: "東南",
};

const PALACE_EN: Record<FlyingStarDirection, string> = {
  中: "Center Palace", 西北: "Qian Palace", 西: "Dui Palace", 东北: "Gen Palace", 南: "Li Palace",
  北: "Kan Palace", 西南: "Kun Palace", 东: "Zhen Palace", 东南: "Xun Palace",
};

const PALACE_TW: Record<FlyingStarDirection, string> = {
  中: "中宮", 西北: "乾宮", 西: "兌宮", 东北: "艮宮", 南: "離宮",
  北: "坎宮", 西南: "坤宮", 东: "震宮", 东南: "巽宮",
};

const STAR_EN: Record<number, string> = {
  1: "One White Tan Lang", 2: "Two Black Ju Men", 3: "Three Jade Lu Cun",
  4: "Four Green Wen Qu", 5: "Five Yellow Lian Zhen", 6: "Six White Wu Qu",
  7: "Seven Red Po Jun", 8: "Eight White Zuo Fu", 9: "Nine Purple You Bi",
};

const STAR_TW: Record<number, string> = {
  1: "一白貪狼", 2: "二黑巨門", 3: "三碧祿存",
  4: "四綠文曲", 5: "五黃廉貞", 6: "六白武曲",
  7: "七赤破軍", 8: "八白左輔", 9: "九紫右弼",
};

const ELEMENT_EN: Record<FlyingStarElement, string> = { 水: "Water", 土: "Earth", 木: "Wood", 金: "Metal", 火: "Fire" };

function todayLocal() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function elementStyle(element: FlyingStarElement) {
  if (element === "水") return "border-cyan-400/35 bg-cyan-400/5 text-cyan-100";
  if (element === "木") return "border-emerald-400/35 bg-emerald-400/5 text-emerald-100";
  if (element === "火") return "border-rose-400/40 bg-rose-400/5 text-rose-100";
  if (element === "金") return "border-slate-200/35 bg-slate-200/5 text-slate-100";
  return "border-amber-300/35 bg-amber-300/5 text-amber-100";
}

function directionLabel(lang: string, direction: FlyingStarDirection) {
  return lang === "en" ? DIRECTION_EN[direction] : lang === "zh-TW" ? DIRECTION_TW[direction] : direction;
}

function palaceLabel(lang: string, direction: FlyingStarDirection, simplified: string) {
  return lang === "en" ? PALACE_EN[direction] : lang === "zh-TW" ? PALACE_TW[direction] : simplified;
}

function starLabel(lang: string, number: number, simplified: string) {
  return lang === "en" ? STAR_EN[number] : lang === "zh-TW" ? STAR_TW[number] : simplified;
}

export function FlyingStarClient() {
  const lang = useLang();
  const [date, setDate] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<FlyingStarResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDate(todayLocal());
  }, []);

  async function submit() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError(localText(lang, "请选择有效日期。", "請選擇有效日期。", "Select a valid date."));
      return;
    }
    setLoading(true);
    setError(null);
    setMeta(null);
    setInterpretation("");
    try {
      await postFengshuiStream<FlyingStarResult>({
        url: "/api/fengshui/flying-star",
        lang,
        body: { date, question: question.trim() || undefined },
        onMeta: setMeta,
        onText: setInterpretation,
      });
    } catch (caught) {
      setError(String(caught instanceof Error ? caught.message : caught));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {!meta && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            <div className="border-l-2 border-brand/70 pl-4">
              <p className="font-heading text-lg">{localText(lang, "流年九宫飞星", "流年九宮飛星", "Annual Nine-Palace Flying Stars")}</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {localText(
                  lang,
                  "按立春年界计算流年中宫与洛书顺飞九宫，只生成时间盘，不假装生成住宅本命、山星或向星盘。",
                  "按立春年界計算流年中宮與洛書順飛九宮，只生成時間盤，不假裝生成住宅本命、山星或向星盤。",
                  "Uses the Li Chun year boundary to calculate the annual center and forward Luo Shu flight. This is a time board, not a dwelling natal, mountain, or facing chart."
                )}
              </p>
            </div>

            <div>
              <Label htmlFor="flying-star-date" className="mb-2 block">{localText(lang, "查看日期", "查看日期", "Date")}</Label>
              <Input id="flying-star-date" type="date" min="1900-01-01" max="2100-12-31" value={date} onChange={(event) => setDate(event.target.value)} />
              <p className="mt-2 text-xs text-muted-foreground">
                {localText(lang, "仅填写日期时，系统以当天北京时间中午核对立春年界。", "僅填寫日期時，系統以當天北京時間中午核對立春年界。", "For a date-only input, the Li Chun boundary is checked at noon China Standard Time.")}
              </p>
            </div>

            <div>
              <Label htmlFor="flying-star-question" className="mb-2 block">{localText(lang, "关注点（可选）", "關注點（可選）", "Focus (optional)")}</Label>
              <Input id="flying-star-question" maxLength={200} value={question} onChange={(event) => setQuestion(event.target.value)} />
              <p className="mt-1 text-right text-xs text-muted-foreground">{question.length} / 200</p>
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
              {loading ? localText(lang, "起盘中…", "起盤中…", "Calculating…") : localText(lang, "生成流年九宫盘", "生成流年九宮盤", "Generate annual board")}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="space-y-5">
          <div className="grid gap-4 border-y border-brand/25 py-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">{localText(lang, "流年年界", "流年年界", "Annual boundary")}</p>
              <p className="mt-1 font-heading text-xl">{meta.boundary.effectiveYear}</p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">{meta.boundary.liChun}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{localText(lang, "中宫星", "中宮星", "Center star")}</p>
              <p className="mt-1 font-heading text-xl">{starLabel(lang, meta.centerStar.number, meta.centerStar.name)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{localText(lang, "三元九运", "三元九運", "Three Cycles and Nine Periods")}</p>
              <p className="mt-1 font-heading text-xl">{localText(lang, `第${meta.period.number}运`, `第${meta.period.number}運`, `Period ${meta.period.number}`)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{meta.period.startYear}-{meta.period.endYear}</p>
            </div>
          </div>

          {meta.boundary.sameDayBoundary && (
            <p className="border border-amber-300/30 bg-amber-300/5 px-4 py-3 text-xs leading-6 text-amber-100">
              {localText(lang, "所选日期正逢立春。当前结果按当天北京时间中午归年；如需精确到立春前后，请提供具体时间。", "所選日期正逢立春。目前結果按當天北京時間中午歸年；如需精確到立春前後，請提供具體時間。", "The selected date is Li Chun. This result assigns the year at noon China Standard Time; an exact time is required to distinguish before and after the boundary.")}
            </p>
          )}

          <section aria-label={localText(lang, "流年九宫盘", "流年九宮盤", "Annual nine-palace board")}>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="font-heading text-lg">{localText(lang, "洛书顺飞盘", "洛書順飛盤", "Forward Luo Shu Board")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{localText(lang, "传统视图：上南下北、左东右西", "傳統視圖：上南下北、左東右西", "Traditional view: south at top, north at bottom")}</p>
              </div>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">{meta.inputDate}</span>
            </div>

            <div className="grid grid-cols-3 border-l border-t border-brand/25 bg-black/10">
              {BOARD_ORDER.map((direction) => {
                const palace = meta.palaces.find((item) => item.direction === direction);
                if (!palace) return null;
                const isCenter = direction === "中";
                return (
                  <div
                    key={direction}
                    className={`relative flex aspect-square min-h-28 flex-col justify-between border-b border-r p-2 sm:min-h-36 sm:p-4 ${elementStyle(palace.star.element)} ${isCenter ? "ring-1 ring-inset ring-brand/80" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2 text-[9px] opacity-75 sm:text-[11px]">
                      <span>{directionLabel(lang, direction)}</span>
                      <span className="font-mono">{palace.flightOrder.toString().padStart(2, "0")}</span>
                    </div>
                    <div className="text-center">
                      <p className="font-heading text-2xl leading-none sm:text-4xl">{palace.star.number}</p>
                      <p className="mt-1 text-[10px] leading-tight sm:mt-2 sm:text-sm">{starLabel(lang, palace.star.number, palace.star.name)}</p>
                    </div>
                    <div className="flex items-end justify-between gap-1 text-[9px] leading-tight opacity-70 sm:gap-2 sm:text-xs">
                      <span>{palaceLabel(lang, direction, palace.palaceName)}</span>
                      <span>{lang === "en" ? ELEMENT_EN[palace.star.element] : palace.star.element}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="border-y border-border/50 py-4">
            <p className="mb-3 text-xs text-muted-foreground">{localText(lang, "顺飞次序", "順飛次序", "Forward flight path")}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {meta.palaces.map((palace, index) => (
                <span key={palace.direction} className="contents">
                  <span className="border border-border/60 px-2.5 py-1.5">
                    {directionLabel(lang, palace.direction)} · {palace.star.number}
                  </span>
                  {index < meta.palaces.length - 1 && <span className="text-brand/70">→</span>}
                </span>
              ))}
            </div>
          </section>

          <p className="text-xs leading-6 text-muted-foreground">
            {localText(
              lang,
              "这是流年时间盘，不是住宅本命盘。未输入建成或大修运期、二十四山精确度数、平面图和现场条件，因此不推断吉凶方位、健康、财富、房间用途或化解方法。",
              "這是流年時間盤，不是住宅本命盤。未輸入建成或大修運期、二十四山精確度數、平面圖和現場條件，因此不推斷吉凶方位、健康、財富、房間用途或化解方法。",
              "This is an annual time board, not a dwelling natal chart. Without a verified building or renovation period, exact 24-mountain bearing, floor plan, and site conditions, it does not infer favorable sectors, health, wealth, room use, or remedies."
            )}
          </p>
        </div>
      )}

      {(interpretation || loading) && (
        <Card>
          <CardContent className="pt-6">
            <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
              <span>{localText(lang, "AI 年盘说明", "AI 年盤說明", "AI annual-board notes")}</span>
              {loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />}
            </div>
            <div className="whitespace-pre-wrap font-serif text-sm leading-7">{interpretation || localText(lang, "准备中…", "準備中…", "Preparing…")}</div>
          </CardContent>
        </Card>
      )}
      {meta && error && <p className="text-sm text-destructive">{error}</p>}
      {meta && !loading && (
        <div className="text-center">
          <Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setError(null); }}>
            {localText(lang, "查看其他日期", "查看其他日期", "Choose another date")}
          </Button>
        </div>
      )}
    </div>
  );
}
