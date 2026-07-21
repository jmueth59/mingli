"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DateResult, EventType } from "@/lib/fengshui/date";
import { useLang } from "@/lib/i18n";
import { localText, postFengshuiStream } from "./fengshui-stream";

const EVENTS: Array<{ value: EventType; zh: string; tw: string; en: string }> = [
  { value: "moveIn", zh: "搬迁", tw: "搬遷", en: "Move" },
  { value: "open", zh: "开业", tw: "開業", en: "Business opening" },
  { value: "marry", zh: "婚礼", tw: "婚禮", en: "Wedding" },
  { value: "renovate", zh: "装修", tw: "裝修", en: "Renovation" },
];

interface FormState {
  eventType: EventType;
  startDate: string;
  endDate: string;
  birthYear: string;
  question: string;
}

const EMPTY: FormState = { eventType: "moveIn", startDate: "", endDate: "", birthYear: "", question: "" };

export function DateClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<DateResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    const start = Date.parse(`${form.startDate}T00:00:00Z`);
    const end = Date.parse(`${form.endDate}T00:00:00Z`);
    const days = Math.floor((end - start) / 86_400_000) + 1;
    if (!form.startDate || !form.endDate || !Number.isFinite(days) || days < 1 || days > 62) {
      setError(localText(lang, "请选择 1–62 天的有效日期区间。", "請選擇 1–62 天的有效日期區間。", "Select a valid range of 1 to 62 days."));
      return;
    }
    setLoading(true);
    setError(null);
    setMeta(null);
    setInterpretation("");
    try {
      await postFengshuiStream<DateResult>({
        url: "/api/fengshui/date",
        lang,
        body: {
          eventType: form.eventType,
          startDate: form.startDate,
          endDate: form.endDate,
          birthYear: form.birthYear ? Number(form.birthYear) : undefined,
          question: form.question.trim() || undefined,
        },
        onMeta: setMeta,
        onText: setInterpretation,
      });
    } catch (caught) {
      setError(String(caught instanceof Error ? caught.message : caught));
    } finally {
      setLoading(false);
    }
  }

  const event = EVENTS.find((item) => item.value === form.eventType)!;

  return (
    <div className="space-y-6">
      {!meta && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            <div>
              <Label className="mb-2 block">{localText(lang, "事项", "事項", "Event")}</Label>
              <Select value={form.eventType} onValueChange={(value) => update("eventType", value as EventType)}>
                <SelectTrigger><SelectValue>{lang === "en" ? event.en : lang === "zh-TW" ? event.tw : event.zh}</SelectValue></SelectTrigger>
                <SelectContent>{EVENTS.map((item) => <SelectItem key={item.value} value={item.value}>{lang === "en" ? item.en : lang === "zh-TW" ? item.tw : item.zh}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div><Label htmlFor="date-start" className="mb-2 block">{localText(lang, "开始日期", "開始日期", "Start date")}</Label><Input id="date-start" type="date" value={form.startDate} onChange={(event) => update("startDate", event.target.value)} /></div>
              <div><Label htmlFor="date-end" className="mb-2 block">{localText(lang, "结束日期", "結束日期", "End date")}</Label><Input id="date-end" type="date" value={form.endDate} onChange={(event) => update("endDate", event.target.value)} /></div>
            </div>

            <div>
              <Label htmlFor="date-birth-year" className="mb-2 block">{localText(lang, "出生年份（可选，仅作生肖支位比对）", "出生年份（可選，僅作生肖支位比對）", "Birth year (optional, branch comparison only)")}</Label>
              <Input id="date-birth-year" type="number" min={1900} max={2100} value={form.birthYear} onChange={(event) => update("birthYear", event.target.value)} />
            </div>

            <div>
              <Label htmlFor="date-question" className="mb-2 block">{localText(lang, "安排重点（可选）", "安排重點（可選）", "Scheduling focus (optional)")}</Label>
              <Input id="date-question" maxLength={200} value={form.question} onChange={(event) => update("question", event.target.value)} />
              <p className="mt-1 text-right text-xs text-muted-foreground">{form.question.length} / 200</p>
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
              {loading ? localText(lang, "生成中…", "生成中…", "Generating…") : localText(lang, "生成日期结构", "生成日期結構", "Generate calendar structure")}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="space-y-4">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="pt-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div><p className="text-xs text-muted-foreground">{localText(lang, "日期区间", "日期區間", "Date range")}</p><p className="mt-1 font-mono text-sm">{meta.range.start}<br />{meta.range.end}</p></div>
                <div><p className="text-xs text-muted-foreground">{localText(lang, "天数", "天數", "Days")}</p><p className="mt-1 font-heading text-2xl">{meta.range.days}</p></div>
                <div><p className="text-xs text-muted-foreground">{localText(lang, "生肖支", "生肖支", "Birth-year branch")}</p><p className="mt-1 font-heading text-2xl">{meta.userZodiac || "—"}</p></div>
              </div>
              <p className="mt-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">{localText(lang, "不评分、不排名、不推荐或禁止日期。", "不評分、不排名、不推薦或禁止日期。", "No scoring, ranking, recommendation, or prohibition is applied.")}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <p className="mb-3 text-xs text-muted-foreground">{localText(lang, "建星分布", "建星分布", "Officer distribution")}</p>
              <div className="flex flex-wrap gap-2">{Object.entries(meta.officerCounts).map(([name, count]) => <span key={name} className="border border-border/60 px-3 py-1 text-xs">{name} · {count}</span>)}</div>
            </CardContent>
          </Card>

          <div className="overflow-x-auto border border-border/60">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-muted/40 text-xs text-muted-foreground"><tr><th className="px-3 py-2">{localText(lang, "日期", "日期", "Date")}</th><th className="px-3 py-2">{localText(lang, "日干支", "日干支", "Day stem-branch")}</th><th className="px-3 py-2">{localText(lang, "月支", "月支", "Month branch")}</th><th className="px-3 py-2">{localText(lang, "建星", "建星", "Officer")}</th><th className="px-3 py-2">{localText(lang, "支位标记", "支位標記", "Branch markers")}</th></tr></thead>
              <tbody>{meta.days.map((day) => <tr key={day.date} className="border-t border-border/40"><td className="px-3 py-2 font-mono">{day.date}</td><td className="px-3 py-2">{day.ganzhi}</td><td className="px-3 py-2">{day.monthBranch}</td><td className="px-3 py-2">{day.jianXing}</td><td className="px-3 py-2 text-xs text-muted-foreground">{[day.clashesUser ? localText(lang, "与生肖支相冲", "與生肖支相沖", "Birth-year branch clash") : "", day.isYearBreak ? localText(lang, "与年支相冲", "與年支相沖", "Year-branch clash") : ""].filter(Boolean).join(" · ") || "—"}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      {(interpretation || loading) && <Card><CardContent className="pt-6"><div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><span>{localText(lang, "AI 历法摘要", "AI 曆法摘要", "AI calendar summary")}</span>{loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />}</div><div className="whitespace-pre-wrap font-serif text-sm leading-7">{interpretation || localText(lang, "准备中…", "準備中…", "Preparing…")}</div></CardContent></Card>}
      {meta && error && <p className="text-sm text-destructive">{error}</p>}
      {meta && !loading && <div className="text-center"><Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setError(null); }}>{localText(lang, "重新生成", "重新生成", "Start over")}</Button></div>}
    </div>
  );
}
