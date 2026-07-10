"use client";

// 煞气识别 — 客户端
// 输入: 自然语言描述户型/周边环境
// 输出: 命中的煞 + 严重度 + 化解方案 + AI 流式 4 段解读

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLang } from "@/lib/i18n";
import type { ShaResult, ShaHit, Severity } from "@/lib/fengshui/sha";

interface FormState {
  description: string;
  residentBirthYear: string;
  question: string;
}

const EMPTY: FormState = {
  description: "",
  residentBirthYear: "",
  question: "",
};

const SEVERITY_STYLE: Record<Severity, { border: string; bg: string; label: string }> = {
  severe: {
    border: "border-red-500/60",
    bg: "bg-red-500/15",
    label: "严重",
  },
  moderate: {
    border: "border-amber-500/40",
    bg: "bg-amber-500/10",
    label: "中等",
  },
  minor: {
    border: "border-zinc-500/30",
    bg: "bg-zinc-500/5",
    label: "轻微",
  },
};

export function ShaClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<ShaResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [key]: v }));
  }

  async function submit() {
    setError(null);
    if (form.description.length < 10) {
      setError(lang === "en" ? "Describe your place (at least 10 chars)" : "请描述你的户型/环境 (至少 10 字)");
      return;
    }
    setLoading(true);
    setMeta(null);
    setInterpretation("");
    try {
      const r = await fetch("/api/fengshui/sha", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          description: form.description,
          residentBirthYear: form.residentBirthYear ? parseInt(form.residentBirthYear) : undefined,
          question: form.question.trim() || undefined,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || (lang === "en" ? "Failed" : "识别失败"));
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
              <Label htmlFor="desc">
                {lang === "en" ? "Describe your place (10-1000 chars)" : "描述你的户型/周边环境 (10-1000 字)"}
              </Label>
              <textarea
                id="desc"
                className="flex min-h-[160px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder={lang === "en"
                  ? "e.g. 大门正对一条直路, 主卧床头那面墙另一边是厕所, 客厅有横梁..."
                  : "例: 大门正对一条直路, 主卧床头那面墙另一边是厕所, 客厅有横梁..."}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground">
                {form.description.length} / 1000
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="y">{lang === "en" ? "Resident birth year (optional)" : "居住人出生年 (可选)"}</Label>
                <Input id="y" type="number" placeholder="1990" value={form.residentBirthYear} onChange={(e) => set("residentBirthYear", e.target.value)} maxLength={4} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="q">{lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}</Label>
                <Input id="q" type="text" placeholder={lang === "en" ? "e.g. Is my house OK?" : "例:这套房子能买吗?"} value={form.question} onChange={(e) => set("question", e.target.value)} maxLength={200} />
              </div>
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading ? (lang === "en" ? "Analyzing..." : "识别中...") : (lang === "en" ? "Identify Sha Qi" : "识别煞气")}
            </Button>

            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {/* 结果 */}
      {meta && (
        <div className="space-y-4">
          {/* 总览 */}
          <Card className={`border-2 ${SEVERITY_STYLE[meta.overallSeverity].border} ${SEVERITY_STYLE[meta.overallSeverity].bg}`}>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs text-muted-foreground">{lang === "en" ? "Overall severity" : "整体严重度"}</div>
                <div className="text-lg font-heading">{SEVERITY_STYLE[meta.overallSeverity].label}</div>
              </div>
              <div className="text-sm">
                {lang === "en"
                  ? `Identified ${meta.hitCount} sha qi`
                  : `识别到 ${meta.hitCount} 个常见煞气`}
              </div>
            </CardContent>
          </Card>

          {/* 命中煞列表 */}
          {meta.hits.length > 0 && (
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Identified Sha Qi" : "识别到的煞"}</div>
                <div className="space-y-3">
                  {meta.hits.map((hit: ShaHit, idx: number) => {
                    const style = SEVERITY_STYLE[hit.severity];
                    return (
                      <div key={idx} className={`p-3 rounded-lg border ${style.border} ${style.bg}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-medium">
                            {hit.name}
                            <span className="text-xs text-muted-foreground ml-2">
                              ({hit.type === "external" ? (lang === "en" ? "External" : "外煞") : (lang === "en" ? "Internal" : "内煞")})
                            </span>
                          </div>
                          <div className="text-xs">{style.label}</div>
                        </div>
                        <div className="text-xs text-muted-foreground mb-1">{hit.form}</div>
                        <div className="text-xs">
                          <span className="text-emerald-700 dark:text-emerald-300">{lang === "en" ? "Remedy" : "化解"}: </span>
                          {hit.remedy.join(" → ")}
                        </div>
                        <div className="text-[10px] text-muted-foreground/70 mt-1">
                          {lang === "en" ? "Matched" : "命中"}: {hit.matchedKeywords.join("、")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 无命中提示 */}
          {meta.hits.length === 0 && (
            <Card>
              <CardContent className="pt-5 text-center text-sm text-muted-foreground">
                {lang === "en" ? "No common sha qi detected. But there may be subtle issues not in our keyword list." : "无明显已知煞气。但可能存在未识别的细微问题, 建议实地勘察。"}
              </CardContent>
            </Card>
          )}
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
              {interpretation || (loading ? (lang === "en" ? "Analyzing..." : "识别中...") : "")}
            </div>
          </CardContent>
        </Card>
      )}

      {showResults && !loading && (
        <div className="text-center">
          <Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setForm(EMPTY); }}>
            {lang === "en" ? "↻ Analyze again" : "↻ 再分析一次"}
          </Button>
        </div>
      )}
    </div>
  );
}
