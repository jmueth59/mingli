"use client";

import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLang, t } from "@/lib/i18n";
import { HexagramSVG, HexagramShareButton } from "@/components/hexagram-svg";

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
  readingId?: string;  // Day 9d: cast API 返回, 用于触发支付
}

interface AIState {
  status: 'idle' | 'loading' | 'streaming' | 'done' | 'error';
  text: string;
  sections: Record<string, string>;
  preview: Record<string, string>;
  mode: 'minimax' | 'mock' | null;
  error?: string;
  unlocked: boolean;
}

const TRIGRAM_NAMES = ["坤", "震", "坎", "艮", "巽", "离", "兑", "乾"];
const TRIGRAM_NAMES_EN = ["Earth", "Thunder", "Water", "Mountain", "Wind", "Fire", "Lake", "Heaven"];

const SECTION_LABELS: { key: string; title: string }[] = [
  { key: 'overview', title: '卦象直读' },
  { key: 'master', title: '倪师注解' },
  { key: 'targeted', title: '针对你的问题' },
  { key: 'action', title: '行动建议' },
];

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

  async function cast() {
    if (!question.trim()) {
      setError(lang === "en" ? "Please write the question first" : "请先写下一个要问的问题");
      return;
    }
    setError(null);
    setLoading(true);
    setResult(null);
    setAI({ status: 'idle', text: '', sections: {}, preview: {}, mode: null, unlocked: false });
    try {
      const r = await fetch("/api/hexagram/cast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || (lang === "en" ? "Failed to cast" : "起卦失败"));
      setResult(data);
      // 自动开始 AI 解读
      startAI(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function startAI(hex: HexagramResult) {
    setAI((s) => ({ ...s, status: 'loading' }));
    try {
      const r = await fetch("/api/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          hexagramName: hex.name,
          guaci: hex.guaci,
          xiang: hex.xiang,
          yaoci: hex.yaoci,
        }),
      });
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
      setAI((s) => ({ ...s, status: 'streaming' }));

      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';

      // 解析 SSE
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            const evt = line.slice(7).trim();
            const dataLine = lines[lines.indexOf(line) + 1];
            if (!dataLine?.startsWith('data: ')) continue;
            const data = JSON.parse(dataLine.slice(6));
            if (evt === 'meta') {
              setAI((s) => ({ ...s, mode: data.mode }));
            } else if (evt === 'chunk') {
              acc += data.chunk;
              setAI((s) => ({ ...s, text: acc }));
            } else if (evt === 'done') {
              setAI((s) => ({
                ...s,
                status: 'done',
                text: data.full,
                sections: data.sections,
                preview: data.preview,
              }));
            } else if (evt === 'error') {
              setAI((s) => ({ ...s, status: 'error', error: data.message }));
            }
          }
        }
      }
    } catch (e) {
      setAI((s) => ({ ...s, status: 'error', error: String(e) }));
    }
  }

  async function startCheckout(readingId: string) {
    try {
      const r = await fetch('/api/payment/local-checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ readingId }),
      });
      const data = await r.json();
      if (!r.ok) {
        alert(data.error || (lang === "en" ? "Failed to create order" : "创建订单失败"));
        return;
      }
      window.location.href = data.url;
    } catch (_e) {
      alert(lang === "en" ? "Network error. Please try again." : "网络错误,请重试");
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
        <label className="block text-sm font-medium mb-2">{t(lang, "form.question")}</label>
        <textarea
          className="flex min-h-[92px] w-full rounded-md border border-brand/25 bg-background/70 px-3 py-2 text-sm placeholder:text-muted-foreground shadow-[inset_0_0_24px_rgba(0,0,0,0.22)] focus-visible:border-jade/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade/25 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={t(lang, "page.hexagram.qPlaceholder")}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={500}
        />
        <div className="text-xs text-muted-foreground mt-1 text-right">{question.length}/500</div>
        <Button
          onClick={cast}
          disabled={loading}
          className="w-full mt-4 font-heading text-base"
          size="lg"
        >
          {loading ? (lang === "en" ? "Casting coins..." : "投掷铜钱...") : t(lang, "page.hexagram.castBtn")}
        </Button>
        {error && <div className="mt-3 text-sm text-destructive">{error}</div>}
      </Card>

      {result && (
        <div className="space-y-6">
          <HexagramDisplay hex={result} question={question} lang={lang} />
          <AIInterpretationDisplay
            ai={ai}
            onCheckout={() => startCheckout(result.readingId || '')}
            onUnlock={() => setAI((s) => ({ ...s, unlocked: true }))}
          />
        </div>
      )}
    </div>
  );
}

function HexagramDisplay({ hex, question, lang }: { hex: HexagramResult; question: string; lang: ReturnType<typeof useLang> }) {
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
            {lang === "en" ? "Sequence" : "卦序"} #{hex.sequence} · ID #{hex.id}
          </div>
          <div className="text-sm text-muted-foreground">
            {lang === "en"
              ? `${TRIGRAM_NAMES_EN[hex.upperTrigram]} above ${TRIGRAM_NAMES_EN[hex.lowerTrigram]} below`
              : `${TRIGRAM_NAMES[hex.upperTrigram]}上 ${TRIGRAM_NAMES[hex.lowerTrigram]}下`}
          </div>
          <div className="mt-3">
            <HexagramShareButton svgRef={svgRef} hexName={hex.name} />
          </div>
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-border/40">
        <div className="text-xs text-muted-foreground mb-1">{lang === "en" ? "Question" : "所问"}</div>
        <div className="text-sm italic">「{question}」</div>
      </div>

      {hex.guaci && (
        <div className="mt-4">
          <div className="text-xs text-muted-foreground mb-1">{lang === "en" ? "Hexagram Text" : "卦辞"}</div>
          <p className="text-sm leading-loose font-serif">{hex.guaci.split('。')[0]}。</p>
        </div>
      )}

      {hex.yaoci && hex.yaoci.length > 0 && (
        <details className="mt-4">
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
            展开六爻爻辞 ({hex.yaoci.length})
          </summary>
          <div className="mt-3 space-y-2">
            {hex.yaoci.map((y) => (
              <div key={y.position} className="flex gap-3 text-xs leading-relaxed">
                <span className="text-brand font-mono shrink-0 w-10">
                  {y.position === 0 ? "初爻" : y.position === 5 ? "上爻" : `${["二", "三", "四", "五"][y.position - 1]}爻`}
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
  onCheckout,
  onUnlock,
}: {
  ai: AIState;
  onCheckout: () => void;
  onUnlock: () => void;
}) {
  if (ai.status === 'idle') return null;

  return (
    <Card className="p-6 md:p-8 relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
          <span className="text-brand">✦</span> AI 解读
        </h3>
        {ai.mode && (
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border/60 text-muted-foreground">
            {ai.mode === 'minimax' ? 'MiniMax M3' : 'MOCK'}
          </span>
        )}
      </div>

      {ai.status === 'loading' && (
        <div className="text-sm text-muted-foreground animate-pulse">正在排盘起卦…</div>
      )}

      {ai.status === 'streaming' && ai.text && (
        <StreamingText text={ai.text} unlocked={ai.unlocked} />
      )}

      {ai.status === 'done' && (
        <DoneView ai={ai} onCheckout={onCheckout} onUnlock={onUnlock} />
      )}

      {ai.status === 'error' && (
        <div className="text-sm text-destructive">
          解读失败:{ai.error || '未知错误'}
        </div>
      )}
    </Card>
  );
}

function StreamingText({ text, unlocked: _unlocked }: { text: string; unlocked: boolean }) {
  // 流式时只显示已经"完整出现"的前 1.5 段 + 第 2 段前缀
  const previewEnd = SECTION_LABELS.findIndex((s) => text.indexOf(`【${s.title}】`) < 0);
  const cutAt = previewEnd === -1 ? SECTION_LABELS.length : previewEnd;

  return (
    <div className="space-y-4 text-sm leading-loose">
      {SECTION_LABELS.slice(0, cutAt).map((s) => {
        const title = `【${s.title}】`;
        const idx = text.indexOf(title);
        if (idx < 0) return null;
        const nextIdx = SECTION_LABELS.slice(0, cutAt).find((s2) => text.indexOf(`【${s2.title}】`) > idx);
        const endIdx = nextIdx ? text.indexOf(`【${nextIdx.title}】`) : text.length;
        const content = text.slice(idx + title.length, endIdx).trim();
        return (
          <div key={s.key}>
            <div className="font-semibold text-brand mb-1">{title}</div>
            <div className="whitespace-pre-wrap">{content}</div>
          </div>
        );
      })}
      <div className="text-muted-foreground/60 animate-pulse text-xs">▍ 正在生成</div>
    </div>
  );
}

function DoneView({ ai, onCheckout, onUnlock: _onUnlock }: { ai: AIState; onCheckout: () => void; onUnlock: () => void }) {
  const sections = ai.sections;
  const preview = ai.preview;
  const isUnlocked = ai.unlocked;

  return (
    <div className="space-y-4 text-sm leading-loose">
      {SECTION_LABELS.map((s) => {
        const fullText = sections[s.key];
        const previewText = preview[s.key];
        const showText = isUnlocked || s.key === 'overview' ? fullText : previewText;
        if (!showText) return null;
        return (
          <div key={s.key} className="relative">
            <div className="font-semibold text-brand mb-1">【{s.title}】</div>
            <div className="whitespace-pre-wrap">
              {showText}
              {!isUnlocked && s.key === 'master' && fullText && fullText.length > (previewText?.length || 0) && (
                <PaywallFade onCheckout={onCheckout} />
              )}
            </div>
          </div>
        );
      })}

      {!isUnlocked && (
        <PaywallBlock onCheckout={onCheckout} />
      )}

      {isUnlocked && (
        <div className="text-xs text-muted-foreground/60 text-center pt-4 border-t border-border/40">
          解读由 MiniMax M3 生成 · 基于倪海厦《天纪》体系
        </div>
      )}
    </div>
  );
}

function PaywallFade({ onCheckout }: { onCheckout: () => void }) {
  return (
    <div className="relative -mt-12 h-16 bg-gradient-to-b from-transparent to-background pointer-events-none">
      <div className="absolute inset-x-0 bottom-0 pointer-events-auto">
        <Button onClick={onCheckout} size="sm" className="font-heading mx-auto block">
          解锁完整解读 ¥29.9
        </Button>
      </div>
    </div>
  );
}

function PaywallBlock({ onCheckout }: { onCheckout: () => void }) {
  return (
    <div className="mt-4 p-4 rounded-lg border border-brand/30 bg-brand/5 text-center">
      <div className="text-sm text-muted-foreground mb-3">
        以上为试读 (约 30%) · 解锁完整 4 段解读
      </div>
      <div className="flex items-center justify-center gap-3 mb-3 text-xs">
        <span className="text-muted-foreground line-through">¥39.9</span>
        <span className="text-2xl font-heading font-bold text-brand">¥29.9</span>
        <span className="text-xs text-muted-foreground">/ 次</span>
      </div>
      <Button onClick={onCheckout} className="font-heading" size="lg">
        解锁完整解读
      </Button>
      <div className="text-[10px] text-muted-foreground/60 mt-2">
        本地测试环境 · 模拟支付 · 真 Stripe 切上后此按钮跳 Stripe Checkout
      </div>
    </div>
  );
}
