"use client";

// 八字配合风水 — 客户端
// 输入: 性别 + 公历生日 + 时辰 (+ 可选问题)
// 输出: 八字摘要 + 方位布局 + 颜色材质 + AI 流式 4 段

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import type { BaziFengshuiResult } from "@/lib/fengshui/bazi";
import { HOURS_LIST } from "@/lib/bazi/bazi";

interface FormState {
  gender: "male" | "female";
  year: string;
  month: string;
  day: string;
  hour: string;
  question: string;
}

const EMPTY: FormState = {
  gender: "female",
  year: "",
  month: "",
  day: "",
  hour: "0",
  question: "",
};

function selectedHourLabel(value: string) {
  const h = HOURS_LIST.find((item) => String(item.index) === String(value));
  return h?.name || "";
}

export function BaziFengshuiClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<BaziFengshuiResult | null>(null);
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
    if (!year || !month || !day || isNaN(hour)) {
      setError(lang === "en" ? "Fill in complete birth info" : "请填写完整出生信息");
      return;
    }
    if (year < 1900 || year > 2100) {
      setError(lang === "en" ? "Year 1900-2100" : "年份应在 1900-2100 之间");
      return;
    }
    setLoading(true);
    setMeta(null);
    setInterpretation("");
    try {
      const r = await fetch("/api/fengshui/bazi", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          gender: form.gender,
          year, month, day, hour,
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
              <Label>{lang === "en" ? "Your gender" : "你的性别"}</Label>
              <div className="flex gap-2">
                <Button type="button" variant={form.gender === "female" ? "default" : "outline"} className={form.gender === "female" ? "flex-1 bg-brand text-brand-foreground" : "flex-1"} onClick={() => set("gender", "female")} size="sm">
                  ♀ {lang === "en" ? "Female" : "女"}
                </Button>
                <Button type="button" variant={form.gender === "male" ? "default" : "outline"} className={form.gender === "male" ? "flex-1 bg-brand text-brand-foreground" : "flex-1"} onClick={() => set("gender", "male")} size="sm">
                  ♂ {lang === "en" ? "Male" : "男"}
                </Button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="y">{lang === "en" ? "Birth year" : "出生年份"}</Label>
                <Input id="y" type="number" placeholder="1990" value={form.year} onChange={(e) => set("year", e.target.value)} maxLength={4} />
              </div>
              <div className="space-y-2">
                <Label>{lang === "en" ? "Birth hour" : "出生时辰"}</Label>
                <Select value={form.hour || "0"} onValueChange={(v) => set("hour", String(v ?? "0"))}>
                  <SelectTrigger><SelectValue>{(value) => selectedHourLabel(String(value ?? "0"))}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {HOURS_LIST.map((h) => (
                      <SelectItem key={h.index} value={String(h.index)}>{h.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="m">{lang === "en" ? "Month" : "月"}</Label>
                <Input id="m" type="number" placeholder="6" value={form.month} onChange={(e) => set("month", e.target.value)} min={1} max={12} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="d">{lang === "en" ? "Day" : "日"}</Label>
                <Input id="d" type="number" placeholder="15" value={form.day} onChange={(e) => set("day", e.target.value)} min={1} max={31} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="q">{lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}</Label>
              <Input id="q" type="text" placeholder={lang === "en" ? "e.g. Which color suits me?" : "例:我适合什么颜色?"} value={form.question} onChange={(e) => set("question", e.target.value)} maxLength={200} />
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading ? (lang === "en" ? "Analyzing..." : "分析中...") : `🌿 ${lang === "en" ? "Match My Bazi" : "匹配我的八字"}`}
            </Button>

            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {/* 结果 */}
      {meta && (
        <div className="space-y-4">
          {/* 八字 + 用神速览 */}
          <Card className="bg-brand/5 border-brand/30">
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-2">{lang === "en" ? "Bazi snapshot" : "八字速览"}</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Day Master" : "日主"}</div>
                  <div className="font-heading text-lg">{meta.bazi.dayMaster} · {meta.bazi.dayMasterElement}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Strength" : "旺衰"}</div>
                  <div className="font-heading text-lg">{meta.bazi.strongWeak}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Use God" : "用神"}</div>
                  <div className="font-heading text-lg text-emerald-600 dark:text-emerald-400">{meta.bazi.useGod}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Avoid" : "忌神"}</div>
                  <div className="font-heading text-lg text-red-600 dark:text-red-400">{meta.bazi.avoidGod || "—"}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 方位布局 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Direction layout" : "方位布局"}</div>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Bedroom" : "主卧"}</div>
                  <div className="font-heading text-2xl text-emerald-600 dark:text-emerald-400">{meta.directions.bedroom}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Study" : "书房"}</div>
                  <div className="font-heading text-2xl text-emerald-600 dark:text-emerald-400">{meta.directions.study}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Door" : "大门"}</div>
                  <div className="font-heading text-2xl text-emerald-600 dark:text-emerald-400">{meta.directions.mainDoor}</div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-3">
                {lang === "en" ? "Avoid" : "避开"}: <span className="text-red-600 dark:text-red-400">{meta.directions.avoided.join("、")}</span>
              </div>
            </CardContent>
          </Card>

          {/* 颜色 */}
          <div className="grid md:grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Lucky colors" : "适合颜色"}</div>
                <div className="flex flex-wrap gap-2">
                  {meta.colors.lucky.map((c) => (
                    <span key={c} className="text-xs px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">{c}</span>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Materials" : "适合材质"}</div>
                <div className="flex flex-wrap gap-2">
                  {meta.materials.lucky.map((m) => (
                    <span key={m} className="text-xs px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300">{m}</span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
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
              {interpretation || (loading ? (lang === "en" ? "Analyzing..." : "分析中...") : "")}
            </div>
          </CardContent>
        </Card>
      )}

      {showResults && !loading && (
        <div className="text-center">
          <Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setForm(EMPTY); }}>
            {lang === "en" ? "↻ Match again" : "↻ 再匹配一次"}
          </Button>
        </div>
      )}
    </div>
  );
}
