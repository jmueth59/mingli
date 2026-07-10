"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLang, t } from "@/lib/i18n";
import { Card, CardContent } from "@/components/ui/card";

interface Qian {
  id: number;
  number: string;
  category: string;
  title: string;
  poem: string;
  interpretation: string;
  element: string;
  scenarios: string[];
}

interface QianState {
  qian: Qian;
  drawnAt: string;
  readingId: string;
}

function categoryLabel(category: string, lang: ReturnType<typeof useLang>) {
  const keys: Record<string, Parameters<typeof t>[1]> = {
    "上上": "page.qian.cat.topTop",
    "上": "page.qian.cat.top",
    "中上": "page.qian.cat.midTop",
    "中": "page.qian.cat.mid",
    "中下": "page.qian.cat.midLow",
    "下": "page.qian.cat.low",
    "下下": "page.qian.cat.lowLow",
  };
  return keys[category] ? t(lang, keys[category]) : category;
}

export function QianClient() {
  const lang = useLang();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [drawn, setDrawn] = useState<QianState | null>(null);
  const [interpretation, setInterpretation] = useState<string>("");
  const [interpretLoading, setInterpretLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const CATEGORY_BADGE: Record<string, string> = {
    '上上': 'bg-gradient-to-r from-amber-500 to-yellow-400 text-amber-950',
    '上': 'bg-amber-500/20 text-amber-400 border border-amber-500/40',
    '中上': 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40',
    '中': 'bg-zinc-500/20 text-zinc-300 border border-zinc-500/40',
    '中下': 'bg-slate-500/20 text-slate-400 border border-slate-500/40',
    '下': 'bg-red-500/20 text-red-400 border border-red-500/40',
    '下下': 'bg-red-700/30 text-red-300 border border-red-700/50',
  };

  async function draw() {
    if (!question.trim()) {
      setError(lang === "en" ? "Please write your question first" : "请先写你的问题");
      return;
    }
    if (question.length > 200) {
      setError(lang === "en" ? "Question must be 200 characters or fewer" : "问题不能超过 200 字");
      return;
    }
    setError(null);
    setLoading(true);
    setShaking(true);
    setDrawn(null);
    setInterpretation("");

    // 摇签动画 1.2s
    await new Promise((r) => setTimeout(r, 1200));
    setShaking(false);

    try {
      const r = await fetch("/api/qian/draw", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || (lang === "en" ? "Failed to draw fortune stick" : "抽签失败"));
      setDrawn({
        qian: data.qian,
        drawnAt: data.drawnAt,
        readingId: data.readingId,
      });
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  async function interpret() {
    if (!drawn) return;
    setInterpretLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/qian/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          question: question.trim(),
          qian: drawn.qian,
          readingId: drawn.readingId,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json();
        throw new Error(data.error || (lang === "en" ? "Failed to interpret" : "解读失败"));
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
          if (eventType === "chunk") {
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
      setInterpretLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="font-heading text-4xl font-semibold mb-2">{t(lang, "page.qian.title")}</h1>
        <p className="text-muted-foreground text-sm">
          {t(lang, "page.qian.subtitle")}
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6 space-y-4">
          <div>
            <Label htmlFor="q" className="text-sm mb-2 block">{t(lang, "form.question")}</Label>
            <Input
              id="q"
              placeholder={t(lang, "page.qian.qPlaceholder")}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={200}
              onKeyDown={(e) => e.key === 'Enter' && !loading && draw()}
            />
            <p className="text-xs text-muted-foreground mt-1">{question.length} / 200</p>
          </div>

          <Button
            onClick={draw}
            disabled={loading}
            className="w-full font-heading"
            size="lg"
          >
            {loading ? (shaking ? t(lang, "page.qian.shaking") : t(lang, "common.loading")) : t(lang, "page.qian.drawBtn")}
          </Button>

          {error && <div className="text-sm text-destructive">{error}</div>}
        </CardContent>
      </Card>

      {/* 摇签动画 / 签展示 */}
      {shaking && (
        <Card className="mb-6 border-brand/40 bg-brand/5">
          <CardContent className="py-16 text-center">
            <div className="text-6xl animate-bounce">🥢</div>
            <p className="text-muted-foreground mt-4 font-heading">{t(lang, "page.qian.shaking")}</p>
          </CardContent>
        </Card>
      )}

      {drawn && !shaking && (
        <Card className="mb-6 overflow-hidden">
          {/* 签面 */}
          <div className="bg-gradient-to-br from-amber-950/40 via-amber-900/20 to-amber-950/40 p-8 text-center">
            <div className="text-xs text-amber-300/80 tracking-widest mb-2">{drawn.qian.number}</div>
            <div className={`inline-block px-4 py-1 rounded-full text-sm font-semibold mb-4 ${CATEGORY_BADGE[drawn.qian.category] || CATEGORY_BADGE['中']}`}>
              {categoryLabel(drawn.qian.category, lang)} · {drawn.qian.title}
            </div>
            <div className="font-heading text-2xl md:text-3xl font-semibold text-amber-100 leading-relaxed whitespace-pre-line mt-4">
              {drawn.qian.poem}
            </div>
            <div className="text-xs text-amber-300/60 mt-4">
              {t(lang, "page.qian.element")} <span className="text-amber-200">{drawn.qian.element}</span> · {t(lang, "page.qian.scenarios")}: {drawn.qian.scenarios.join(' · ')}
            </div>
          </div>

          {/* 传统解读 */}
          <CardContent className="py-6 space-y-4">
            <div>
              <div className="text-xs text-muted-foreground mb-2">{t(lang, "page.qian.traditional")}</div>
              <p className="text-sm leading-relaxed text-foreground/90">{drawn.qian.interpretation}</p>
            </div>

            {!interpretation && !interpretLoading && (
              <Button onClick={interpret} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
                {t(lang, "page.qian.aiBtn")}
              </Button>
            )}

            {interpretLoading && !interpretation && (
              <div className="text-center py-4 text-muted-foreground text-sm">{t(lang, "page.qian.aiLoading")}</div>
            )}

            {interpretation && (
              <div className="space-y-3">
                <div className="text-xs text-muted-foreground">{t(lang, "page.qian.aiTitle")}</div>
                <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
                  {interpretation}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
