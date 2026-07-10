"use client";

// 红线测算 — 客户端
// 输入: 性别 + 出生日期时间 + (可选) 出生地/感情状态/想问什么
// 输出: 4 段 AI 流式报告 + 结构化数据卡片 (正缘画像 / 桃花位 / 5 年流年)

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import { HOURS_LIST } from "@/lib/bazi/bazi";
import type { RedLineResult } from "@/lib/yinyuan/types";

interface FormState {
  gender: "male" | "female";
  year: string;
  month: string;
  day: string;
  hour: string; // 0-11 时辰支
  birthPlace: string;
  relationship: "single" | "dating" | "married" | "complicated" | "";
  focus: "features" | "timing" | "how-to" | "";
  question: string;
}

const EMPTY: FormState = {
  gender: "female",
  year: "",
  month: "",
  day: "",
  hour: "0",
  birthPlace: "",
  relationship: "",
  focus: "",
  question: "",
};

const HOUR_BRANCH_EN: Record<string, string> = {
  "子时": "Zi hour",
  "丑时": "Chou hour",
  "寅时": "Yin hour",
  "卯时": "Mao hour",
  "辰时": "Chen hour",
  "巳时": "Si hour",
  "午时": "Wu hour",
  "未时": "Wei hour",
  "申时": "Shen hour",
  "酉时": "You hour",
  "戌时": "Xu hour",
  "亥时": "Hai hour",
};

function hourLabel(name: string, lang: ReturnType<typeof useLang>) {
  if (lang !== "en") return name;
  return Object.entries(HOUR_BRANCH_EN).reduce((label, [zh, en]) => label.replace(zh, en), name);
}

function selectedHourLabel(value: string, lang: ReturnType<typeof useLang>) {
  const h = HOURS_LIST.find((item) => String(item.index) === String(value));
  return h ? hourLabel(h.name, lang) : "";
}

function relationshipLabel(value: FormState["relationship"], lang: ReturnType<typeof useLang>) {
  const labels = {
    single: { zh: "单身", en: "Single" },
    dating: { zh: "恋爱中", en: "Dating" },
    married: { zh: "已婚", en: "Married" },
    complicated: { zh: "暧昧/复杂", en: "It's complicated" },
    "": { zh: "选", en: "Select" },
  } satisfies Record<FormState["relationship"], { zh: string; en: string }>;
  return lang === "en" ? labels[value].en : labels[value].zh;
}

function focusLabel(value: FormState["focus"], lang: ReturnType<typeof useLang>) {
  const labels = {
    features: { zh: "正缘长什么样", en: "What they look like" },
    timing: { zh: "什么时候遇到", en: "When we'll meet" },
    "how-to": { zh: "如何提升姻缘", en: "How to invite luck" },
    "": { zh: "全部", en: "All" },
  } satisfies Record<FormState["focus"], { zh: string; en: string }>;
  return lang === "en" ? labels[value].en : labels[value].zh;
}

export function YinyuanClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<RedLineResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [key]: v }));
  }

  async function submit() {
    setError(null);
    const year = parseInt(form.year);
    const month = parseInt(form.month);
    const day = parseInt(form.day);
    const hour = parseInt(form.hour);
    if (!year || !month || !day) {
      setError(lang === "en" ? "Please enter a valid date" : "请输入有效日期");
      return;
    }
    if (year < 1900 || year > 2100) {
      setError(lang === "en" ? "Year should be 1900-2100" : "年份应在 1900-2100 之间");
      return;
    }
    setLoading(true);
    setMeta(null);
    setInterpretation("");
    try {
      const r = await fetch("/api/yinyuan/red", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          year, month, day, hour,
          gender: form.gender,
          birthPlace: form.birthPlace || undefined,
          relationship: form.relationship || undefined,
          focus: form.focus || undefined,
          question: form.question.trim() || undefined,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || (lang === "en" ? "Failed" : "测算失败"));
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
          if (eventType === "meta") {
            setMeta(payload.result);
          } else if (eventType === "chunk") {
            acc += payload.chunk;
            setInterpretation(acc);
          } else if (eventType === "done") {
            setInterpretation(payload.full || acc);
          } else if (eventType === "error") {
            throw new Error(payload.message);
          }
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
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* Hero */}
      <div className="text-center mb-8">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === "en" ? "Red Line Reading" : "红线测算"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === "en"
            ? "Your destined match — what they look like, when you'll meet, and how to invite them in."
            : "你的正缘画像 · 何时相遇 · 如何把握。融合八字 + 五行 + 月老指引。"}
        </p>
      </div>

      {/* Form */}
      {!showResults && (
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-5">
            {/* 性别 */}
            <div className="space-y-2">
              <Label>{lang === "en" ? "Your gender" : "你的性别"}</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={form.gender === "female" ? "default" : "outline"}
                  className={form.gender === "female" ? "flex-1 bg-brand text-brand-foreground" : "flex-1"}
                  onClick={() => set("gender", "female")}
                  size="sm"
                >
                  ♀ {lang === "en" ? "Female" : "女"}
                </Button>
                <Button
                  type="button"
                  variant={form.gender === "male" ? "default" : "outline"}
                  className={form.gender === "male" ? "flex-1 bg-brand text-brand-foreground" : "flex-1"}
                  onClick={() => set("gender", "male")}
                  size="sm"
                >
                  ♂ {lang === "en" ? "Male" : "男"}
                </Button>
              </div>
            </div>

            {/* 出生日期 */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="y" className="text-xs">{lang === "en" ? "Year" : "年"}</Label>
                <Input id="y" type="number" placeholder="1995" value={form.year} onChange={(e) => set("year", e.target.value)} maxLength={4} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m" className="text-xs">{lang === "en" ? "Month" : "月"}</Label>
                <Input id="m" type="number" placeholder="6" value={form.month} onChange={(e) => set("month", e.target.value)} min={1} max={12} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="d" className="text-xs">{lang === "en" ? "Day" : "日"}</Label>
                <Input id="d" type="number" placeholder="15" value={form.day} onChange={(e) => set("day", e.target.value)} min={1} max={31} />
              </div>
            </div>

            {/* 时辰 */}
            <div className="space-y-2">
              <Label>{lang === "en" ? "Birth hour" : "出生时辰"}</Label>
              <Select value={form.hour || "0"} onValueChange={(v) => set("hour", String(v ?? "0"))}>
                <SelectTrigger><SelectValue>{(value) => selectedHourLabel(String(value ?? "0"), lang)}</SelectValue></SelectTrigger>
                <SelectContent>
                  {HOURS_LIST.map((h) => (
                    <SelectItem key={h.index} value={String(h.index)}>{hourLabel(h.name, lang)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 出生地 */}
            <div className="space-y-2">
              <Label htmlFor="bp">{lang === "en" ? "Birth place (optional)" : "出生地 (可选,用于时区校准)"}</Label>
              <Input id="bp" type="text" placeholder={lang === "en" ? "e.g. Shanghai" : "例:上海"} value={form.birthPlace} onChange={(e) => set("birthPlace", e.target.value)} maxLength={50} />
            </div>

            {/* 感情状态 + 关注点 */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label className="text-xs">{lang === "en" ? "Status" : "感情状态"}</Label>
                <Select value={form.relationship} onValueChange={(v) => set("relationship", v as any)}>
                  <SelectTrigger><SelectValue>{(value) => relationshipLabel(value as FormState["relationship"], lang)}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">{lang === "en" ? "Single" : "单身"}</SelectItem>
                    <SelectItem value="dating">{lang === "en" ? "Dating" : "恋爱中"}</SelectItem>
                    <SelectItem value="married">{lang === "en" ? "Married" : "已婚"}</SelectItem>
                    <SelectItem value="complicated">{lang === "en" ? "It's complicated" : "暧昧/复杂"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">{lang === "en" ? "Focus on" : "关注重点"}</Label>
                <Select value={form.focus} onValueChange={(v) => set("focus", v as any)}>
                  <SelectTrigger><SelectValue>{(value) => focusLabel(value as FormState["focus"], lang)}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="features">{lang === "en" ? "What they look like" : "正缘长什么样"}</SelectItem>
                    <SelectItem value="timing">{lang === "en" ? "When we'll meet" : "什么时候遇到"}</SelectItem>
                    <SelectItem value="how-to">{lang === "en" ? "How to invite luck" : "如何提升姻缘"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 具体问题 */}
            <div className="space-y-2">
              <Label htmlFor="q">{lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}</Label>
              <Input id="q" type="text" placeholder={lang === "en" ? "e.g. Will I meet someone this year?" : "例:我今年能遇到对的人吗?"} value={form.question} onChange={(e) => set("question", e.target.value)} maxLength={200} />
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading ? (lang === "en" ? "Reading..." : "测算中...") : (lang === "en" ? "Read My Red Line" : "测算我的红线")}
            </Button>

            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {/* 结构化数据卡: meta */}
      {meta && (
        <div className="space-y-4 mb-6">
          {/* 八字摘要 */}
          <Card className="bg-brand/5 border-brand/30">
            <CardContent className="pt-5 space-y-3">
              <div className="text-xs text-muted-foreground">{lang === "en" ? "Your Bazi snapshot" : "八字速览"}</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Day Master" : "日主"}</div>
                  <div className="font-heading text-lg">{meta.bazi.dayMaster}</div>
                  <div className="text-xs text-muted-foreground">{meta.bazi.dayMasterElement}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Day Zhi" : "日支"}</div>
                  <div className="font-heading text-lg">{meta.bazi.dayZhi}</div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Spouse palace" : "配偶宫"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Year Zhi" : "年支"}</div>
                  <div className="font-heading text-lg">{meta.bazi.yearZhi}</div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Year zodiac" : "生肖"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Strength" : "旺衰"}</div>
                  <div className="font-heading text-lg">{meta.bazi.strongWeak}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 桃花位 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-2">{lang === "en" ? "Your Peach Blossom position" : "本命桃花位"}</div>
              <div className="font-heading text-2xl mb-1">{meta.taohua.direction}方 ({meta.taohua.zhi} · {meta.taohua.zodiac})</div>
              <p className="text-sm text-muted-foreground">{meta.taohua.trait}</p>
            </CardContent>
          </Card>

          {/* 5 年流年 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "5-Year forecast" : "未来 5 年桃花日历"}</div>
              <div className="space-y-2">
                {meta.yearlyFortune.map((y, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <div className="font-mono w-20 shrink-0">{y.year} {y.ganzhi}</div>
                    <div className="text-amber-500 w-20 shrink-0">{"⭐".repeat(y.intensity)}{"·".repeat(5 - y.intensity)}</div>
                    <div className="text-muted-foreground flex-1">{y.hint}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI 流式报告 */}
      {(interpretation || loading) && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
              <span>{lang === "en" ? "AI Reading" : "AI 解读"}</span>
              {loading && <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />}
            </div>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
              {interpretation || (loading ? (lang === "en" ? "Reading..." : "解读中...") : "")}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 重置 */}
      {showResults && !loading && (
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => {
              setMeta(null);
              setInterpretation("");
              setForm(EMPTY);
            }}
          >
            {lang === "en" ? "↻ Read again" : "↻ 再测一次"}
          </Button>
        </div>
      )}

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === "en"
          ? "For cultural reference and entertainment only. Not professional advice."
          : "姻缘测算仅供文化参考与娱乐,不作生活决策依据。"}
      </div>
    </div>
  );
}
