"use client";

import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLang, t } from "@/lib/i18n";
import { PaywallNote } from "@/components/paywall-note";
import { HexagramSVG, HexagramShareButton } from "@/components/hexagram-svg";
import { getHexagramSections, parseInterpretSections } from "@/lib/interpret/format";

interface HexagramResult {
  id: number;
  name: string;
  lowerTrigram: number;
  upperTrigram: number;
  sequence: number;
  upperName: string;
  lowerName: string;
  guaci?: string;
  xiang?: string;
  yaoci?: { position: number; text: string }[];
  lines?: { position: number; coins: number[]; value: number; yinYang: 0 | 1; moving: boolean }[];
  movingLines?: { position: number; value: number; text: string }[];
  changedHexagram?: {
    id: number;
    name: string;
    sequence: number;
    upperName: string;
    lowerName: string;
    guaci?: string | null;
  } | null;
  question: string;
  readingId?: string;  // Day 9d: cast API 返回, 用于触发支付
}

interface AIState {
  status: 'idle' | 'loading' | 'streaming' | 'done' | 'error';
  text: string;
  sections: Record<string, string>;
  preview: Record<string, string>;
  mode: 'minimax' | 'mock' | null;
  error?: string;
  paywall?: boolean;
  unlocked: boolean;
}

const TRIGRAM_NAMES = ["坤", "震", "坎", "艮", "巽", "离", "兑", "乾"];
const TRIGRAM_NAMES_EN = ["Earth", "Thunder", "Water", "Mountain", "Wind", "Fire", "Lake", "Heaven"];
const AI_TIMEOUT_MS = 120_000;

export default function HexagramClient() {
  const lang = useLang();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HexagramResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ai, setAI] = useState<AIState>({
    status: 'idle',
    text: '',
    sections: {},
    preview: {},
    mode: null,
    unlocked: false,
  });
  const aiBusy = ai.status === 'loading' || ai.status === 'streaming';

  async function cast() {
    if (!question.trim()) {
      setError(lang === "en" ? "Please write the question first" : lang === 'zh-TW' ? '請先寫下一個要問的問題' : "请先写下一个要问的问题");
      return;
    }
    setError(null);
    setLoading(true);
    setResult(null);
    setAI({ status: 'idle', text: '', sections: {}, preview: {}, mode: null, unlocked: false, paywall: false });
    try {
      const r = await fetch("/api/hexagram/cast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, language: lang }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || data.error || (lang === "en" ? "Failed to cast" : lang === 'zh-TW' ? '起卦失敗' : "起卦失败"));
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function startAI(hex: HexagramResult) {
    if (!hex.readingId) {
      setAI((s) => ({
        ...s,
        status: 'error',
        error: lang === 'en' ? 'The saved reading ID is missing. Please cast again.' : lang === 'zh-TW' ? '缺少起卦記錄，請重新起卦。' : '缺少起卦记录，请重新起卦。',
      }));
      return;
    }
    setAI({
      status: 'loading',
      text: '',
      sections: {},
      preview: {},
      mode: null,
      unlocked: false,
      paywall: false,
    });
    const abortController = new AbortController();
    const timeout = window.setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);
    try {
      const r = await fetch("/api/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          language: lang,
          readingId: hex.readingId,
        }),
      });
      if (r.status === 402) {
        // 额度不足: 页内展示付费墙, 不跳转, 保留问题与已起卦象
        setAI((s) => ({ ...s, status: 'idle', paywall: true }));
        return;
      }
      if (!r.ok || !r.body) {
        const payload = await r.json().catch(() => null) as { error?: string; message?: string } | null;
        throw new Error(payload?.message || payload?.error || `HTTP ${r.status}`);
      }
      setAI((s) => ({ ...s, status: 'streaming' }));

      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';
      let terminalEventReceived = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const eventBlock of events) {
          const eventLines = eventBlock.split('\n').map((line) => line.trimEnd());
          const eventType = eventLines.find((line) => line.startsWith('event: '))?.slice(7).trim();
          const dataLines = eventLines
            .filter((line) => line.startsWith('data: '))
            .map((line) => line.slice(6));
          if (!eventType || dataLines.length === 0) continue;
          const data = JSON.parse(dataLines.join('\n'));
          if (eventType === 'meta') {
            setAI((s) => ({ ...s, mode: data.mode }));
          } else if (eventType === 'chunk') {
            acc += data.chunk;
            setAI((s) => ({ ...s, text: acc }));
          } else if (eventType === 'done') {
            terminalEventReceived = true;
            setAI((s) => ({
              ...s,
              status: 'done',
              text: data.full,
              sections: data.sections,
              preview: data.preview,
            }));
          } else if (eventType === 'error') {
            terminalEventReceived = true;
            setAI((s) => ({ ...s, status: 'error', error: data.message }));
          }
        }
      }
      if (!terminalEventReceived) {
        throw new Error(lang === 'en' ? 'The reading stream ended early. Please try again.' : lang === 'zh-TW' ? '解讀連線提前中斷，請重試。' : '解读连接提前中断，请重试。');
      }
    } catch (e) {
      const message = e instanceof Error && e.name === 'AbortError'
        ? (lang === 'en' ? 'The reading timed out. Please try again.' : lang === 'zh-TW' ? '解讀超時，請重試。' : '解读超时，请重试。')
        : e instanceof Error ? e.message : String(e);
      setAI((s) => ({ ...s, status: 'error', error: message }));
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 md:py-12">
      <div className="text-center mb-8">
        <div className="mingli-feature-orb mx-auto mb-5 flex size-16 items-center justify-center rounded-full text-4xl text-brand">
          ☰
        </div>
        <h1 className="font-heading text-3xl md:text-4xl font-bold mb-2">{t(lang, "page.hexagram.title")}</h1>
        <p className="text-muted-foreground text-sm">{t(lang, "page.hexagram.subtitle")}</p>
      </div>

      <Card className="mingli-aurora-panel p-6 md:p-8 mb-6">
        <label className="block text-sm font-medium mb-2">{t(lang, "page.hexagram.questionLabel")}</label>
        <textarea
          className="flex min-h-[92px] w-full rounded-md border border-brand/25 bg-background/70 px-3 py-2 text-sm placeholder:text-muted-foreground shadow-[inset_0_0_24px_rgba(0,0,0,0.22)] focus-visible:border-jade/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade/25 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={t(lang, "page.hexagram.qPlaceholder")}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={500}
          disabled={loading || aiBusy}
        />
        <div className="text-xs text-muted-foreground mt-1 text-right">{question.length}/500</div>
        <Button
          onClick={cast}
          disabled={loading || aiBusy}
          className="w-full mt-4 font-heading text-base"
          size="lg"
        >
          {loading
            ? (lang === "en" ? "Casting coins..." : lang === 'zh-TW' ? '投擲銅錢...' : "投掷铜钱...")
            : aiBusy
              ? (lang === 'en' ? 'Reading in progress...' : lang === 'zh-TW' ? '解讀進行中...' : '解读进行中...')
              : t(lang, "page.hexagram.castBtn")}
        </Button>
        {error && <div className="mt-3 text-sm text-destructive">{error}</div>}
      </Card>

      {result && (
        <div className="space-y-6">
          <HexagramDisplay hex={result} lang={lang} />
          <AIInterpretationDisplay
            ai={ai}
            lang={lang}
            onStart={() => startAI(result)}
          />
        </div>
      )}
    </div>
  );
}

function HexagramDisplay({ hex, lang }: { hex: HexagramResult; lang: ReturnType<typeof useLang> }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  return (
    <Card className="p-6 md:p-8">
      <div className="flex flex-col md:flex-row items-center gap-6">
        <div className="shrink-0">
          <HexagramSVG id={hex.id} name={hex.name} ref={svgRef} size={240} />
        </div>

        <div className="flex-1 text-center md:text-left">
          <h2 className="font-heading text-3xl font-bold mb-1">{hex.name}</h2>
          <div className="text-sm text-muted-foreground font-mono mb-2">
            {lang === "en" ? "Sequence" : lang === 'zh-TW' ? "卦序" : "卦序"} #{hex.sequence} · ID #{hex.id}
          </div>
          <div className="text-sm text-muted-foreground">
            {lang === "en"
              ? `${TRIGRAM_NAMES_EN[hex.upperTrigram]} above ${TRIGRAM_NAMES_EN[hex.lowerTrigram]} below`
              : `${lang === 'zh-TW' ? TRIGRAM_NAMES[hex.upperTrigram].replace("离", "離").replace("兑", "兌") : TRIGRAM_NAMES[hex.upperTrigram]}上 ${lang === 'zh-TW' ? TRIGRAM_NAMES[hex.lowerTrigram].replace("离", "離").replace("兑", "兌") : TRIGRAM_NAMES[hex.lowerTrigram]}下`}
          </div>
          <div className="mt-3">
            <HexagramShareButton svgRef={svgRef} hexName={hex.name} />
          </div>
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-border/40">
        <div className="text-xs text-muted-foreground mb-1">{lang === "en" ? "Question" : lang === 'zh-TW' ? "所問" : "所问"}</div>
        <div className="text-sm italic">「{hex.question}」</div>
      </div>

      {hex.guaci && (
        <div className="mt-4">
          <div className="text-xs text-muted-foreground mb-1">{lang === "en" ? "Hexagram Text" : lang === 'zh-TW' ? "卦辭" : "卦辞"}</div>
          <p className="text-sm leading-loose font-serif">{hex.guaci.split('。')[0]}。</p>
        </div>
      )}

      {hex.movingLines && hex.movingLines.length > 0 && (
        <div className="mt-4 rounded-md border border-brand/25 bg-brand/5 p-3">
          <div className="text-xs text-muted-foreground mb-2">{lang === "en" ? "Changing Lines" : lang === 'zh-TW' ? "動爻與變卦" : "动爻与变卦"}</div>
          <div className="space-y-1 text-sm">
            {hex.movingLines.map((line) => (
              <div key={line.position}>
                <span className="text-brand">
                  {lineLabel(line.position, lang)}
                </span>
                <span className="text-muted-foreground"> · {line.value}</span>
              </div>
            ))}
            {hex.changedHexagram && (
              <div className="pt-1 text-muted-foreground">
                {lang === "en" ? "Changed hexagram" : lang === 'zh-TW' ? "變卦" : "变卦"}: {hex.changedHexagram.name} · #{hex.changedHexagram.sequence}
              </div>
            )}
          </div>
        </div>
      )}

      {hex.yaoci && hex.yaoci.length > 0 && (
        <details className="mt-4">
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
            {lang === 'en' ? `Show all line texts (${hex.yaoci.length})` : lang === 'zh-TW' ? `展開六爻爻辭 (${hex.yaoci.length})` : `展开六爻爻辞 (${hex.yaoci.length})`}
          </summary>
          <div className="mt-3 space-y-2">
            {hex.yaoci.map((y) => (
              <div key={y.position} className="flex gap-3 text-xs leading-relaxed">
                <span className="text-brand font-mono shrink-0 w-10">
                  {lineLabel(y.position, lang)}
                </span>
                <span>{y.text.split('\n')[0]}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </Card>
  );
}

function AIInterpretationDisplay({
  ai,
  lang,
  onStart,
}: {
  ai: AIState;
  lang: ReturnType<typeof useLang>;
  onStart: () => void;
}) {
  return (
    <Card className="p-6 md:p-8 relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
          <span className="text-brand">✦</span> {lang === 'en' ? 'AI Reading' : lang === 'zh-TW' ? 'AI 解讀' : 'AI 解读'}
        </h3>
        {ai.mode && (
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border/60 text-muted-foreground">
            {ai.mode === 'minimax'
              ? (lang === 'en' ? 'AI generated' : lang === 'zh-TW' ? 'AI 生成' : 'AI 生成')
              : (lang === 'en' ? 'Demo mode' : lang === 'zh-TW' ? '示例模式' : '示例模式')}
          </span>
        )}
      </div>

      {ai.status === 'idle' && (
        <div className="space-y-3">
          {ai.paywall && <PaywallNote />}
          <p className="text-sm text-muted-foreground">
            {t(lang, 'page.hexagram.aiNote')}
          </p>
          <Button onClick={onStart} className="w-full" size="lg">
            {t(lang, 'page.hexagram.aiBtn')}
          </Button>
        </div>
      )}

      {ai.status === 'loading' && (
        <div className="text-sm text-muted-foreground animate-pulse">
          {lang === 'en' ? 'Preparing the reading…' : lang === 'zh-TW' ? '正在準備解讀…' : '正在准备解读…'}
        </div>
      )}

      {ai.status === 'streaming' && ai.text && (
        <StreamingText text={ai.text} lang={lang} />
      )}

      {ai.status === 'done' && (
        <DoneView ai={ai} lang={lang} />
      )}

      {ai.status === 'error' && (
        <div className="space-y-3">
          <div className="text-sm text-destructive">
            {lang === 'en' ? 'Reading failed: ' : lang === 'zh-TW' ? '解讀失敗：' : '解读失败：'}{ai.error || (lang === 'en' ? 'Unknown error' : lang === 'zh-TW' ? '未知錯誤' : '未知错误')}
          </div>
          <Button onClick={onStart} variant="outline" className="w-full">
            {t(lang, 'page.hexagram.retryAi')}
          </Button>
        </div>
      )}
    </Card>
  );
}

function StreamingText({ text, lang }: { text: string; lang: ReturnType<typeof useLang> }) {
  // 新模式: AI 生成前已扣除额度,流式阶段直接展示完整内容
  const sections = getHexagramSections(lang);
  const parsed = parseInterpretSections(text, 'hexagram', lang);

  return (
    <div className="space-y-4 text-sm leading-loose">
      {sections.map((section) => {
        const content = parsed.sections[section.key];
        if (!content) return null;
        return (
          <div key={section.key}>
            <div className="font-semibold text-brand mb-1">{section.title}</div>
            <div className="whitespace-pre-wrap">{content}</div>
          </div>
        );
      })}
      <div className="text-muted-foreground/60 animate-pulse text-xs">
        ▍ {lang === 'en' ? 'Generating' : lang === 'zh-TW' ? '正在生成' : '正在生成'}
      </div>
    </div>
  );
}

function DoneView({ ai, lang }: { ai: AIState; lang: ReturnType<typeof useLang> }) {
  const sections = ai.sections;
  const sectionLabels = getHexagramSections(lang);

  return (
    <div className="space-y-4 text-sm leading-loose">
      {sectionLabels.map((section) => {
        const fullText = sections[section.key];
        if (!fullText) return null;
        return (
          <div key={section.key} className="relative">
            <div className="font-semibold text-brand mb-1">{section.title}</div>
            <div className="whitespace-pre-wrap">{fullText}</div>
          </div>
        );
      })}

      <div className="text-xs text-muted-foreground/60 text-center pt-4 border-t border-border/40">
        {lang === 'en'
          ? 'AI generated · For traditional cultural reference only'
          : lang === 'zh-TW'
            ? 'AI 生成 · 僅供傳統文化參考'
            : 'AI 生成 · 仅供传统文化参考'}
      </div>
    </div>
  );
}

function lineLabel(position: number, lang: ReturnType<typeof useLang>) {
  if (lang === 'en') {
    return ['First line', 'Second line', 'Third line', 'Fourth line', 'Fifth line', 'Top line'][position] || `Line ${position + 1}`;
  }
  const labels = lang === 'zh-TW'
    ? ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']
    : ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  return labels[position] || `${position + 1}爻`;
}
