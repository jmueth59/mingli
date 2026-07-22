"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLang, t, toTraditional } from "@/lib/i18n";
import { Card, CardContent } from "@/components/ui/card";
import { getQianSections, parseInterpretSections } from "@/lib/interpret/format";

interface Qian {
  id: number;
  number: string;
  category: string;
  title: string;
  poem: string;
  element: string;
  scenarios: string[];
}

interface QianState {
  qian: Qian;
  question: string;
  drawnAt: string;
  readingId: string;
  libraryVersion: string;
}

const AI_TIMEOUT_MS = 120_000;

const ELEMENT_EN: Record<string, string> = {
  金: 'Metal', 木: 'Wood', 水: 'Water', 火: 'Fire', 土: 'Earth',
};

const SCENARIO_EN: Record<string, string> = {
  事业: 'career', 人际关系: 'relationships', 健康: 'health', 决策: 'decisions', 出行: 'travel',
  创业: 'entrepreneurship', 动荡: 'instability', 助人: 'helping others', 升职: 'promotion', 反思: 'reflection',
  口舌: 'disputes', 合作: 'collaboration', 名声: 'reputation', 后辈: 'younger people', 回归: 'return',
  团圆: 'reunion', 困境: 'difficulty', 坚持: 'persistence', 复苏: 'recovery', 失意: 'setbacks',
  失眠: 'sleep', 姻缘: 'romance', 婚姻: 'marriage', 孤独: 'isolation', 学业: 'study',
  守候: 'waiting', 守志: 'commitment', 守正: 'integrity', 家庭: 'family', 富贵: 'prosperity',
  小人: 'conflict', 志向: 'ambition', 忧愁: 'worry', 思虑: 'deliberation', 感化: 'influence',
  感情: 'relationships', 成功: 'success', 才华: 'talent', 投资: 'investment', 择业: 'career choice',
  收成: 'results', 教学: 'teaching', 是非: 'disputes', 求医: 'medical care', 求友: 'friendship',
  求学: 'education', 求职: 'job search', 求财: 'finances', 福气: 'well-being', 离别: 'separation',
  稳定: 'stability', 等待: 'waiting', 考试: 'exams', 诉讼: 'legal matters', 转危为安: 'risk recovery',
  转变: 'change', 转机: 'turning points', 进步: 'progress', 追求: 'goals', 选择: 'choices', 长寿: 'longevity',
};

function localizedQianText(text: string, lang: ReturnType<typeof useLang>) {
  return lang === 'zh-TW' ? toTraditional(text) : text;
}

function categoryGuidance(category: string, lang: ReturnType<typeof useLang>) {
  const simplified = category.startsWith('上')
    ? '签意分类偏积极，可作为检查推进条件的提示，但不代表结果必然有利。'
    : category.startsWith('中')
      ? '签意分类偏中性，重点是补足信息、校准节奏，而不是急于判断吉凶。'
      : '签意分类偏谨慎，适合先缩小风险和验证假设，不代表事情必然失败。';
  if (lang === 'en') {
    if (category.startsWith('上')) return 'The editorial category is favorable. Use it to review the conditions for moving forward, not as a guarantee of success.';
    if (category.startsWith('中')) return 'The editorial category is neutral. Focus on gathering evidence and adjusting timing instead of forcing a yes-or-no conclusion.';
    return 'The editorial category is cautious. Reduce risk and test assumptions first; it does not mean failure is predetermined.';
  }
  return lang === 'zh-TW' ? toTraditional(simplified) : simplified;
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
      setError(lang === "en" ? "Please write your question first" : lang === 'zh-TW' ? '請先寫下你的問題' : "请先写下你的问题");
      return;
    }
    if (question.length > 200) {
      setError(lang === "en" ? "Question must be 200 characters or fewer" : lang === 'zh-TW' ? '問題不能超過 200 字' : "问题不能超过 200 字");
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
        body: JSON.stringify({ question: question.trim(), language: lang }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || (lang === "en" ? "Failed to draw fortune stick" : "抽签失败"));
      setDrawn({
        qian: data.qian,
        question: data.question,
        drawnAt: data.drawnAt,
        readingId: data.readingId,
        libraryVersion: data.libraryVersion,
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
    setInterpretation("");
    setError(null);
    const abortController = new AbortController();
    const timeout = window.setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);
    try {
      const r = await fetch("/api/qian/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          language: lang,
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
      let buffer = "";
      let acc = "";
      let terminalEventReceived = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const eventBlock of events) {
          const eventLines = eventBlock.split("\n").map((line) => line.trimEnd());
          const eventType = eventLines.find((line) => line.startsWith("event: "))?.slice(7).trim();
          const dataLines = eventLines
            .filter((line) => line.startsWith("data: "))
            .map((line) => line.slice(6));
          if (!eventType || dataLines.length === 0) continue;
          const payload = JSON.parse(dataLines.join("\n"));
          if (eventType === "chunk") {
            acc += payload.chunk;
            setInterpretation(acc);
          } else if (eventType === "done") {
            terminalEventReceived = true;
            setInterpretation(payload.full || acc);
          } else if (eventType === "error") {
            terminalEventReceived = true;
            throw new Error(payload.message);
          }
        }
      }
      if (!terminalEventReceived) {
        throw new Error(lang === 'en' ? 'The interpretation stream ended early. Please try again.' : lang === 'zh-TW' ? '解籤連線提前中斷，請重試。' : '解签连接提前中断，请重试。');
      }
    } catch (e) {
      setInterpretation("");
      const message = e instanceof Error && e.name === 'AbortError'
        ? (lang === 'en' ? 'The interpretation timed out. Please try again.' : lang === 'zh-TW' ? '解籤超時，請重試。' : '解签超时，请重试。')
        : String(e instanceof Error ? e.message : e);
      setError(message);
    } finally {
      window.clearTimeout(timeout);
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
            <Label htmlFor="q" className="text-sm mb-2 block">{t(lang, "page.qian.questionLabel")}</Label>
            <Input
              id="q"
              placeholder={t(lang, "page.qian.qPlaceholder")}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={200}
              disabled={loading || interpretLoading}
              onKeyDown={(e) => e.key === 'Enter' && !loading && !interpretLoading && draw()}
            />
            <p className="text-xs text-muted-foreground mt-1">{question.length} / 200</p>
          </div>

          <Button
            onClick={draw}
            disabled={loading || interpretLoading}
            className="w-full font-heading"
            size="lg"
          >
            {loading
              ? (shaking ? t(lang, "page.qian.shaking") : t(lang, "common.loading"))
              : interpretLoading
                ? t(lang, "page.qian.aiLoading")
                : t(lang, "page.qian.drawBtn")}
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
            <div className="text-xs text-amber-300/80 tracking-widest mb-2">
              {lang === 'en' ? `Fortune Stick #${drawn.qian.id}` : localizedQianText(drawn.qian.number, lang)}
            </div>
            <div className={`inline-block px-4 py-1 rounded-full text-sm font-semibold mb-4 ${CATEGORY_BADGE[drawn.qian.category] || CATEGORY_BADGE['中']}`}>
              {categoryLabel(drawn.qian.category, lang)} · {localizedQianText(drawn.qian.title, lang)}
            </div>
            <div className="text-[11px] text-amber-300/60 mt-1">
              {t(lang, "page.qian.originalVerse")}
            </div>
            <div className="font-heading text-2xl md:text-3xl font-semibold text-amber-100 leading-relaxed whitespace-pre-line mt-4">
              {localizedQianText(drawn.qian.poem, lang)}
            </div>
            <div className="text-xs text-amber-300/60 mt-4">
              {t(lang, "page.qian.element")} <span className="text-amber-200">{lang === 'en' ? ELEMENT_EN[drawn.qian.element] || drawn.qian.element : drawn.qian.element}</span>
              {' · '}{t(lang, "page.qian.scenarios")}: {lang === 'en'
                ? drawn.qian.scenarios.map((scenario) => SCENARIO_EN[scenario] || scenario).join(' · ')
                : localizedQianText(drawn.qian.scenarios.join(' · '), lang)}
            </div>
          </div>

          {/* 签意参考与 AI 辅助解签 */}
          <CardContent className="py-6 space-y-4">
            <div className="rounded-md border border-border/50 bg-background/40 p-3">
              <div className="text-xs text-muted-foreground mb-1">{t(lang, "page.qian.questionLabel")}</div>
              <p className="text-sm italic">「{drawn.question}」</p>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-2">{t(lang, "page.qian.traditional")}</div>
              <p className="text-sm leading-relaxed text-foreground/90">
                {categoryGuidance(drawn.qian.category, lang)}
              </p>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">{t(lang, "page.qian.libraryNote")}</p>

            {!interpretation && !interpretLoading && (
              <div className="space-y-2">
                <Button onClick={interpret} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
                  {t(lang, "page.qian.aiBtn")}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {t(lang, 'common.aiCreditNotice')}
                </p>
              </div>
            )}

            {interpretLoading && !interpretation && (
              <div className="text-center py-4 text-muted-foreground text-sm">{t(lang, "page.qian.aiLoading")}</div>
            )}

            {interpretation && (
              <div className="space-y-3">
                <div className="text-xs text-muted-foreground">{t(lang, "page.qian.aiTitle")}</div>
                <QianInterpretation text={interpretation} lang={lang} streaming={interpretLoading} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function QianInterpretation({
  text,
  lang,
  streaming,
}: {
  text: string;
  lang: ReturnType<typeof useLang>;
  streaming: boolean;
}) {
  const parsed = parseInterpretSections(text, 'qian', lang);
  const sections = getQianSections(lang);

  return (
    <div className="space-y-4 text-sm leading-loose">
      {sections.map((section) => {
        const content = parsed.sections[section.key];
        if (!content) return null;
        return (
          <section key={section.key}>
            <h3 className="mb-1 font-semibold text-brand">{section.title}</h3>
            <div className="whitespace-pre-wrap">{content}</div>
          </section>
        );
      })}
      {streaming && (
        <div className="text-xs text-muted-foreground/60 animate-pulse">
          ▍ {lang === 'en' ? 'Generating' : lang === 'zh-TW' ? '正在生成' : '正在生成'}
        </div>
      )}
    </div>
  );
}
