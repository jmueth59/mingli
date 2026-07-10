"use client";

// 择日 — 客户端
// 输入: 事项类型 + 时间范围 + (可选) 当事人生肖
// 输出: 每日吉凶 + 推荐 3 日 + 避开 2 日 + AI 流式 4 段解读

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import type { DateResult, EventType } from "@/lib/fengshui/date";

interface FormState {
  eventType: EventType;
  startDate: string;
  endDate: string;
  gender: "" | "male" | "female";
  birthYear: string;
  question: string;
}

const EVENT_LABELS: Record<EventType, { zh: string; en: string }> = {
  moveIn: { zh: "入宅/乔迁", en: "Move-in" },
  open: { zh: "开业/开市", en: "Open Business" },
  marry: { zh: "婚嫁", en: "Marriage" },
  renovate: { zh: "装修/动土", en: "Renovate" },
};

const EMPTY: FormState = {
  eventType: "moveIn",
  startDate: "",
  endDate: "",
  gender: "",
  birthYear: "",
  question: "",
};

const LEVEL_COLOR: Record<string, string> = {
  大吉: "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
  吉: "bg-emerald-500/8 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
  平: "bg-zinc-500/8 border-zinc-500/20 text-zinc-600 dark:text-zinc-400",
  凶: "bg-red-500/8 border-red-500/20 text-red-600 dark:text-red-400",
  大凶: "bg-red-500/20 border-red-500/50 text-red-800 dark:text-red-200",
};

function eventLabel(value: EventType, lang: ReturnType<typeof useLang>) {
  return lang === "en" ? EVENT_LABELS[value].en : EVENT_LABELS[value].zh;
}

function genderLabel(value: FormState["gender"], lang: ReturnType<typeof useLang>) {
  if (!value) return lang === "en" ? "Skip" : "跳过";
  if (lang === "en") return value === "male" ? "Male" : "Female";
  return value === "male" ? "男" : "女";
}

export function DateClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<DateResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [key]: v }));
  }

  async function submit() {
    setError(null);
    if (!form.startDate || !form.endDate) {
      setError(lang === "en" ? "Pick date range" : "请选择日期范围");
      return;
    }
    setLoading(true);
    setMeta(null);
    setInterpretation("");
    try {
      const r = await fetch("/api/fengshui/date", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          eventType: form.eventType,
          startDate: form.startDate,
          endDate: form.endDate,
          gender: form.gender || undefined,
          birthYear: form.birthYear ? parseInt(form.birthYear) : undefined,
          question: form.question.trim() || undefined,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || (lang === "en" ? "Failed" : "择日失败"));
      }
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n\n")) {
          if (!line.startsWith("event: ")) continue;
          const eventType = line.slice(7, line.indexOf("\n"));
          const dataLine = line.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine.slice(6));
          if (eventType === "meta") setMeta(payload.result);
          else if (eventType === "chunk") { acc += payload.chunk; setInterpretation(acc); }
          else if (eventType === "done") setInterpretation(payload.full || acc);
          else if (eventType === "error") throw new Error(payload.message);
        }
      }
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  const showResults = meta !== null;

  return (
    <div className="space-y-6">
      {!showResults && (
        <Card>
          <CardContent className="pt-6 space-y-5">
            <div className="space-y-2">
              <Label>{lang === "en" ? "Event type" : "事项类型"}</Label>
              <Select value={form.eventType} onValueChange={(v) => set("eventType", v as EventType)}>
                <SelectTrigger><SelectValue>{(value) => eventLabel(value as EventType, lang)}</SelectValue></SelectTrigger>
                <SelectContent>
                  {(Object.keys(EVENT_LABELS) as EventType[]).map((e) => (
                    <SelectItem key={e} value={e}>{eventLabel(e, lang)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="s">{lang === "en" ? "Start date" : "起始日期"}</Label>
                <Input id="s" type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="e">{lang === "en" ? "End date" : "结束日期"}</Label>
                <Input id="e" type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{lang === "en" ? "Your gender (optional, for zodiac-year clash check)" : "你的性别 (可选, 用于本命年检查)"}</Label>
                <Select value={String(form.gender)} onValueChange={(v) => set("gender", v as FormState["gender"])}>
                  <SelectTrigger><SelectValue>{(value) => genderLabel(value as FormState["gender"], lang)}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{lang === "en" ? "Male" : "男"}</SelectItem>
                    <SelectItem value="female">{lang === "en" ? "Female" : "女"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="y">{lang === "en" ? "Birth year (optional)" : "出生年份 (可选)"}</Label>
                <Input id="y" type="number" placeholder="1990" value={form.birthYear} onChange={(e) => set("birthYear", e.target.value)} maxLength={4} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="q">{lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}</Label>
              <Input id="q" type="text" placeholder={lang === "en" ? "e.g. Want to move to a new place" : "例: 想在 6 月搬新家"} value={form.question} onChange={(e) => set("question", e.target.value)} maxLength={200} />
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading ? (lang === "en" ? "Selecting..." : "择日中...") : (lang === "en" ? "Pick Auspicious Date" : "挑选吉日")}
            </Button>

            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {/* 结果 */}
      {meta && (
        <div className="space-y-4">
          {/* 大背景 */}
          <Card className="bg-brand/5 border-brand/30">
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Background" : "大背景"}</div>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Tai Sui" : "太岁方"}</div>
                  <div className="font-heading text-lg">{meta.taiSuiDirection}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "San Sha" : "三煞方"}</div>
                  <div className="font-heading text-lg">{meta.sanShaDirection}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Days" : "天数"}</div>
                  <div className="font-heading text-lg">{meta.range.days}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 推荐吉日 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Top 3 Auspicious Days" : "推荐 3 个吉日"}</div>
              <div className="space-y-2">
                {meta.topPicks.map((d, idx) => (
                  <div key={d.date} className={`p-3 rounded-lg border ${LEVEL_COLOR[d.level] || ""}`}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-mono text-sm">{idx + 1}. {d.date}</div>
                      <div className="text-xs">{d.ganzhi} · {d.jianXing} · <span className="font-medium">{d.level}</span></div>
                    </div>
                    <div className="text-xs">
                      {d.yi.length > 0 && <span className="text-emerald-700 dark:text-emerald-300">宜: {d.yi.join("、")}</span>}
                      {d.ji.length > 0 && <span className="ml-3 text-red-700 dark:text-red-300">忌: {d.ji.join("、")}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 避开凶日 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Avoid These Days" : "避开 2 个凶日"}</div>
              <div className="space-y-2">
                {meta.avoidDays.map((d, idx) => (
                  <div key={d.date} className={`p-3 rounded-lg border ${LEVEL_COLOR[d.level] || ""}`}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-mono text-sm">{idx + 1}. {d.date}</div>
                      <div className="text-xs">{d.ganzhi} · {d.jianXing} · <span className="font-medium">{d.level}</span></div>
                    </div>
                    <div className="text-xs">
                      {d.isYearBreak && <span className="text-red-700 dark:text-red-300 mr-3">岁破</span>}
                      {d.clashesUser && <span className="text-red-700 dark:text-red-300">冲生肖</span>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI 流式 */}
      {(interpretation || loading) && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
              <span>{lang === "en" ? "AI Reading by 堪舆子" : "AI 解读 · 堪舆子"}</span>
              {loading && <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />}
            </div>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
              {interpretation || (loading ? (lang === "en" ? "Selecting..." : "择日中...") : "")}
            </div>
          </CardContent>
        </Card>
      )}

      {showResults && !loading && (
        <div className="text-center">
          <Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setForm(EMPTY); }}>
            {lang === "en" ? "↻ Pick again" : "↻ 再选一次"}
          </Button>
        </div>
      )}
    </div>
  );
}
