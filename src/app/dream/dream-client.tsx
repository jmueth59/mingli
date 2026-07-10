"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLang, t } from "@/lib/i18n";

export function DreamClient() {
  const lang = useLang();
  const [dreamText, setDreamText] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [interpretation, setInterpretation] = useState("");
  const [interpretLoading, setInterpretLoading] = useState(false);
  const [matched, setMatched] = useState<{ keywords: string[]; category: string; meaning: string; modern: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function interpret() {
    if (!dreamText.trim()) {
      setError(lang === "en" ? "Please describe your dream" : "请先描述你的梦");
      return;
    }
    if (dreamText.length > 1000) {
      setError(lang === "en" ? "Max 1000 characters" : "最多 1000 字");
      return;
    }
    setError(null);
    setInterpretation("");
    setMatched(null);
    setLoading(true);
    try {
      const r = await fetch("/api/dream/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          dreamText: dreamText.trim(),
          question: question.trim(),
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || "解读失败");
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
            if (payload.matched) {
              setMatched({
                keywords: payload.matched,
                category: "吉",
                meaning: "",
                modern: "",
              });
            }
            setLoading(false);
            setInterpretLoading(true);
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
      setInterpretLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="text-center mb-6">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === "en" ? "Dream Interpretation" : "周公解梦"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === "en"
            ? "AI dream analysis based on traditional Zhou Gong method + modern psychology"
            : "传统周公解梦 + 现代心理学 · AI 流式解读"}
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              {lang === "en" ? "Describe your dream" : "描述你做的梦"}
            </label>
            <textarea
              className="flex min-h-[140px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={lang === "en"
                ? "e.g. I dreamed of a snake in my house, it didn't bite me but looked at me directly..."
                : "例:梦到家里有条蛇,没咬我但直盯着我看..."}
              value={dreamText}
              onChange={(e) => setDreamText(e.target.value)}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {dreamText.length} / 1000
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              {lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}
            </label>
            <input
              type="text"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder={lang === "en"
                ? "e.g. Is this dream about my career?"
                : "例:这个梦跟我最近的事业选择有关吗?"}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={200}
            />
          </div>

          <Button
            onClick={interpret}
            disabled={loading || !dreamText.trim()}
            className="w-full bg-brand text-brand-foreground hover:bg-brand/90"
            size="lg"
          >
            {loading ? t(lang, "common.loading") : (lang === "en" ? "Interpret Dream" : "解梦")}
          </Button>

          {error && <div className="text-sm text-destructive">{error}</div>}
        </CardContent>
      </Card>

      {matched && (
        <Card className="mb-4 bg-brand/5 border-brand/30">
          <CardContent className="py-4">
            <div className="text-xs text-muted-foreground mb-1">
              {lang === "en" ? "Zhou Gong's keyword match" : "周公解梦关键词匹配"}
            </div>
            <div className="flex flex-wrap gap-2">
              {matched.keywords.map((k, i) => (
                <span key={i} className="text-xs px-2 py-0.5 rounded bg-brand/20 text-brand font-medium">
                  {k}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {interpretLoading && !interpretation && (
        <div className="text-center py-4 text-muted-foreground text-sm">
          {lang === "en" ? "Analyzing your dream..." : "正在解梦..."}
        </div>
      )}

      {interpretation && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground mb-2">
              {lang === "en" ? "AI Interpretation" : "AI 解梦"}
            </div>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
              {interpretation}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === "en"
          ? "Dream interpretation is for cultural reference only"
          : "梦境解读仅供文化参考,不作生活决策依据"}
      </div>
    </div>
  );
}
