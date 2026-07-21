"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDreamSections, parseInterpretSections } from "@/lib/interpret/format";
import { useLang, toTraditional } from "@/lib/i18n";

const AI_TIMEOUT_MS = 120_000;

interface MatchedMotif {
  id: string;
  label: string;
  labelEn: string;
}

function localizedText(lang: ReturnType<typeof useLang>, simplified: string, traditional: string, english: string) {
  if (lang === "en") return english;
  if (lang === "zh-TW") return traditional;
  return simplified;
}

export function DreamClient() {
  const lang = useLang();
  const [dreamText, setDreamText] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [interpretation, setInterpretation] = useState("");
  const [matched, setMatched] = useState<MatchedMotif[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function interpret() {
    if (!dreamText.trim()) {
      setError(localizedText(lang, "请先描述你的梦境", "請先描述你的夢境", "Please describe your dream"));
      return;
    }
    if (dreamText.length > 1000) {
      setError(localizedText(lang, "梦境描述不能超过 1000 字", "夢境描述不能超過 1000 字", "The description must be 1,000 characters or fewer"));
      return;
    }

    setError(null);
    setInterpretation("");
    setMatched([]);
    setLoading(true);
    const abortController = new AbortController();
    const timeout = window.setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);

    try {
      const response = await fetch("/api/dream/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          language: lang,
          dreamText: dreamText.trim(),
          question: question.trim(),
        }),
      });
      if (response.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || localizedText(lang, "梦境解读失败", "夢境解讀失敗", "Dream interpretation failed"));
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      let terminalEventReceived = false;

      const processEvent = (eventBlock: string) => {
        const eventLines = eventBlock.split(/\r?\n/).map((line) => line.trimEnd());
        const eventType = eventLines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const dataLines = eventLines
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart());
        if (!eventType || dataLines.length === 0) return;
        const payload = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;

        if (eventType === "meta") {
          setMatched(Array.isArray(payload.motifs) ? payload.motifs as MatchedMotif[] : []);
        } else if (eventType === "chunk") {
          acc += typeof payload.chunk === "string" ? payload.chunk : "";
          setInterpretation(acc);
        } else if (eventType === "done") {
          terminalEventReceived = true;
          setInterpretation(typeof payload.full === "string" ? payload.full : acc);
        } else if (eventType === "error") {
          terminalEventReceived = true;
          throw new Error(typeof payload.message === "string"
            ? payload.message
            : localizedText(lang, "梦境解读失败", "夢境解讀失敗", "Dream interpretation failed"));
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: !done });
        if (done) buffer += decoder.decode();
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || "";
        for (const eventBlock of events) processEvent(eventBlock);
        if (done) break;
      }
      if (buffer.trim()) processEvent(buffer);

      if (!terminalEventReceived) {
        throw new Error(localizedText(lang, "解读连接提前中断，请重试。", "解讀連線提前中斷，請重試。", "The interpretation stream ended early. Please try again."));
      }
    } catch (caught) {
      abortController.abort();
      setInterpretation("");
      const message = caught instanceof Error && caught.name === "AbortError"
        ? localizedText(lang, "梦境解读超时，请重试。", "夢境解讀超時，請重試。", "The interpretation timed out. Please try again.")
        : String(caught instanceof Error ? caught.message : caught);
      setError(message);
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 text-center">
        <h1 className="mb-2 font-heading text-3xl font-semibold md:text-4xl">
          {localizedText(lang, "梦境梳理", "夢境梳理", "Dream Reflection")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {localizedText(lang, "文化意象 + 现实核对 · 不作预言或诊断", "文化意象 + 現實核對 · 不作預言或診斷", "Cultural motifs and real-world reflection, without prediction or diagnosis")}
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="space-y-4 pt-6">
          <div>
            <label htmlFor="dream-text" className="mb-2 block text-sm font-medium">
              {localizedText(lang, "描述你记得的梦境", "描述你記得的夢境", "Describe what you remember")}
            </label>
            <textarea
              id="dream-text"
              className="flex min-h-[140px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={localizedText(
                lang,
                "例：梦到家里有一条蛇，它没有靠近我，我一直在找出口……",
                "例：夢到家裡有一條蛇，牠沒有靠近我，我一直在找出口……",
                "Example: I dreamed there was a snake in my house. It stayed away while I looked for an exit..."
              )}
              value={dreamText}
              onChange={(event) => setDreamText(event.target.value)}
              maxLength={1000}
              disabled={loading}
            />
            <p className="mt-1 text-xs text-muted-foreground">{dreamText.length} / 1000</p>
          </div>

          <div>
            <label htmlFor="dream-question" className="mb-2 block text-sm font-medium">
              {localizedText(lang, "想梳理的问题（可选）", "想梳理的問題（可選）", "Question to explore (optional)")}
            </label>
            <input
              id="dream-question"
              type="text"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={localizedText(
                lang,
                "例：这个梦和我最近的事业选择有什么可核对的线索？",
                "例：這個夢和我最近的事業選擇有什麼可核對的線索？",
                "Example: What can I compare with my current career decision?"
              )}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={200}
              disabled={loading}
            />
          </div>

          <Button
            onClick={interpret}
            disabled={loading || !dreamText.trim()}
            className="w-full bg-brand text-brand-foreground hover:bg-brand/90"
            size="lg"
          >
            {loading
              ? localizedText(lang, "正在生成梦境报告…", "正在生成夢境報告…", "Generating dream report...")
              : localizedText(lang, "开始梳理", "開始梳理", "Start Reflection")}
          </Button>

          {error && <div className="text-sm text-destructive">{error}</div>}
        </CardContent>
      </Card>

      {matched.length > 0 && (
        <Card className="mb-4 border-brand/30 bg-brand/5">
          <CardContent className="py-4">
            <div className="mb-1 text-xs text-muted-foreground">
              {localizedText(lang, "识别到的文化意象", "辨識到的文化意象", "Matched cultural motifs")}
            </div>
            <div className="flex flex-wrap gap-2">
              {matched.map((motif) => (
                <span key={motif.id} className="rounded bg-brand/20 px-2 py-0.5 text-xs font-medium text-brand">
                  {lang === "en" ? motif.labelEn : lang === "zh-TW" ? toTraditional(motif.label) : motif.label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground/70">
              {localizedText(lang, "来自 mingli 自编意象库，仅用于组织问题。", "來自 mingli 自編意象庫，僅用於組織問題。", "From the mingli editorial motif library; used only to organize reflection.")}
            </p>
          </CardContent>
        </Card>
      )}

      {loading && !interpretation && (
        <div className="py-4 text-center text-sm text-muted-foreground">
          {localizedText(lang, "正在梳理梦境…", "正在梳理夢境…", "Reviewing the dream...")}
        </div>
      )}

      {interpretation && (
        <Card>
          <CardContent className="pt-6">
            <div className="mb-4 text-xs text-muted-foreground">
              {localizedText(lang, "梦境报告", "夢境報告", "Dream Report")}
            </div>
            <DreamInterpretation text={interpretation} lang={lang} streaming={loading} />
          </CardContent>
        </Card>
      )}

      <div className="py-6 text-center text-xs text-muted-foreground/60">
        {localizedText(
          lang,
          "梦境报告仅供文化娱乐与自我反思，不作医疗、心理诊断或现实决策依据。",
          "夢境報告僅供文化娛樂與自我反思，不作醫療、心理診斷或現實決策依據。",
          "For cultural entertainment and self-reflection only; not medical, psychological, or decision-making advice."
        )}
      </div>
    </div>
  );
}

function DreamInterpretation({
  text,
  lang,
  streaming,
}: {
  text: string;
  lang: ReturnType<typeof useLang>;
  streaming: boolean;
}) {
  const parsed = parseInterpretSections(text, "dream", lang);
  const sections = getDreamSections(lang);

  return (
    <div className="space-y-5 text-sm leading-loose">
      {sections.map((section) => {
        const content = parsed.sections[section.key];
        if (!content) return null;
        return (
          <section key={section.key}>
            <h2 className="mb-1 font-heading text-base font-semibold text-brand">{section.title}</h2>
            <div className="whitespace-pre-wrap">{content}</div>
          </section>
        );
      })}
      {streaming && (
        <div className="animate-pulse text-xs text-muted-foreground/60">
          ▍ {localizedText(lang, "正在生成", "正在生成", "Generating")}
        </div>
      )}
    </div>
  );
}
