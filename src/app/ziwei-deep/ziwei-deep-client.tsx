"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronRight, Loader2, Sparkles, ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";
import type { StabilityReport } from "@/lib/interpret/stability";

const HOURS = [
  { branch: 0, name: "早子时", range: "00:00-01:00", hour: 0 },
  { branch: 1, name: "丑时", range: "01:00-03:00", hour: 1 },
  { branch: 2, name: "寅时", range: "03:00-05:00", hour: 3 },
  { branch: 3, name: "卯时", range: "05:00-07:00", hour: 5 },
  { branch: 4, name: "辰时", range: "07:00-09:00", hour: 7 },
  { branch: 5, name: "巳时", range: "09:00-11:00", hour: 9 },
  { branch: 6, name: "午时", range: "11:00-13:00", hour: 11 },
  { branch: 7, name: "未时", range: "13:00-15:00", hour: 13 },
  { branch: 8, name: "申时", range: "15:00-17:00", hour: 15 },
  { branch: 9, name: "酉时", range: "17:00-19:00", hour: 17 },
  { branch: 10, name: "戌时", range: "19:00-21:00", hour: 19 },
  { branch: 11, name: "亥时", range: "21:00-23:00", hour: 21 },
  { branch: 12, name: "晚子时", range: "23:00-00:00", hour: 23 },
];

interface BirthState {
  year: string;
  month: string;
  day: string;
  hourIdx: number;
  gender: 'male' | 'female';
}

interface StreamMeta {
  mode: string;
  aiEnabled: boolean;
  dayMaster?: string;
  gongCount?: number;
}

const initialBirth: BirthState = {
  year: '2000',
  month: '1',
  day: '1',
  hourIdx: 6,
  gender: 'male',
};

export default function ZiweiDeepClient() {
  const lang = useLang();
  const [step, setStep] = useState<'mode' | 'birth' | 'bazi-result' | 'ziwei-result' | 'format' | 'zonghe-result'>('mode');
  const [birth, setBirth] = useState<BirthState>(initialBirth);
  const [mode, setMode] = useState<'bazi' | 'ziwei' | 'zonghe' | null>(null);
  const [baziReport, setBaziReport] = useState<string>('');
  const [ziweiReport, setZiweiReport] = useState<string>('');
  const [chartText, setChartText] = useState<string>('');
  const [meta, setMeta] = useState<StreamMeta | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showChart, setShowChart] = useState(false);
  const [stability, setStability] = useState<StabilityReport | null>(null);

  const reset = () => {
    setStep('mode');
    setMode(null);
    setBaziReport('');
    setZiweiReport('');
    setChartText('');
    setMeta(null);
    setStreamedText('');
    setError(null);
    setShowChart(false);
    setStability(null);
  };

  // 决策门: 选模式
  const selectMode = (m: 'bazi' | 'ziwei' | 'zonghe') => {
    setMode(m);
    setStep('birth');
  };

  const consumeAnalyzeStream = async (res: Response): Promise<string> => {
    const reader = res.body?.getReader();
    if (!reader) {
      throw new Error('无法读取响应');
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let acc = '';
    let chartSet = false;

    const handlePayload = (parsed: any, eventName = '') => {
      // SSE event: done 专门承载最终汇总 (full + stability + aiEnabled)
      // 必须先于 chunk/full 分支, 否则稳定性数据被吞
      if (eventName === 'done') {
        if (parsed.full !== undefined) {
          const finalText = String(parsed.full || '');
          if (finalText.trim() && (!acc.trim() || finalText.length >= acc.length)) {
            acc = finalText;
            setStreamedText(acc);
          }
        }
        if (parsed.stability !== undefined && parsed.stability !== null) {
          setStability(parsed.stability);
        }
        return;
      }
      if (parsed.mode !== undefined) {
        setMeta(parsed);
      } else if (parsed.chartText !== undefined) {
        if (!chartSet) {
          setChartText(parsed.chartText);
          chartSet = true;
        }
      } else if (parsed.chunk !== undefined) {
        acc += parsed.chunk;
        setStreamedText(acc);
      } else if (parsed.full !== undefined) {
        const finalText = String(parsed.full || '');
        if (finalText.trim() && (!acc.trim() || finalText.length >= acc.length)) {
          acc = finalText;
          setStreamedText(acc);
        }
      } else if (parsed.message !== undefined) {
        setError(parsed.message);
      }
    };

    const flushEvent = (eventText: string) => {
      // 解析 SSE event 格式: "event: <name>\ndata: <json>\n\n"
      // event 和 data 行都可能为空, 必须保留 event name 用于分支
      const lines = eventText.split('\n');
      let eventName = '';
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }
      const data = dataLines.join('\n');
      if (!data) return;
      try {
        handlePayload(JSON.parse(data), eventName);
      } catch {
        setError('响应解析失败');
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() || '';
      events.forEach(flushEvent);
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      flushEvent(buffer);
    }

    if (!acc.trim()) {
      throw new Error('AI 未返回可显示内容，请重试');
    }

    return acc;
  };

  // 表单校验
  const validBirth = () => {
    const y = Number(birth.year);
    const m = Number(birth.month);
    const d = Number(birth.day);
    if (!Number.isInteger(y) || y < 1900 || y > 2100) return false;
    if (!Number.isInteger(m) || m < 1 || m > 12) return false;
    if (!Number.isInteger(d) || d < 1 || d > 31) return false;
    return true;
  };

  // 跑单盘分析 (bazi / ziwei)
  const runSingleAnalysis = async (which: 'bazi' | 'ziwei') => {
    if (!validBirth()) {
      setError('请输入有效的出生日期（年 1900-2100，月 1-12，日 1-31）');
      return;
    }
    setError(null);
    setMeta(null);
    setChartText('');
    setShowChart(false);
    setStreaming(true);
    setStreamedText('');
    setStep(which === 'bazi' ? 'bazi-result' : 'ziwei-result');

    const res = await fetch('/api/ziwei-skill/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: which,
        language: lang,
        birth: {
          year: parseInt(birth.year),
          month: parseInt(birth.month),
          day: parseInt(birth.day),
          hour: HOURS[birth.hourIdx].hour,
          minute: 0,
          gender: birth.gender,
        },
      }),
    });

    if (!res.ok) {
      const e = await res.json().catch(() => ({ error: '请求失败' }));
      setError(e.error || '请求失败');
      setStreaming(false);
      return;
    }

    let acc = '';
    try {
      acc = await consumeAnalyzeStream(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : '响应解析失败');
    }
    if (which === 'bazi') {
      setBaziReport(acc);
    } else {
      setZiweiReport(acc);
    }
    setStreaming(false);
  };

  // 综合印证流程: 先 bazi → 再 ziwei → 选长文/海报
  const startZonghe = async () => {
    await runSingleAnalysis('bazi');
  };

  // 综合印证长文
  const runZongheLong = async () => {
    if (!baziReport || !ziweiReport) {
      setError('请先完成八字和紫微独立分析');
      return;
    }
    setError(null);
    setMeta(null);
    setChartText('');
    setShowChart(false);
    setStreaming(true);
    setStreamedText('');
    setStep('zonghe-result');

    const res = await fetch('/api/ziwei-skill/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'zonghe-long',
        language: lang,
        birth: {
          year: parseInt(birth.year),
          month: parseInt(birth.month),
          day: parseInt(birth.day),
          hour: HOURS[birth.hourIdx].hour,
          minute: 0,
          gender: birth.gender,
        },
        baziReport,
        ziweiReport,
      }),
    });

    if (!res.ok) {
      const e = await res.json().catch(() => ({ error: '请求失败' }));
      setError(e.error || '请求失败');
      setStreaming(false);
      return;
    }

    try {
      await consumeAnalyzeStream(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : '响应解析失败');
    }
    setStreaming(false);
  };

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
      <div className="mb-8 text-center">
        <h1 className="font-heading text-3xl tracking-[-0.02em] md:text-4xl">
          {lang === 'en' ? 'Deep Ziwei Reading' : lang === 'zh-TW' ? '紫微深度解讀' : '紫微深度解读'}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === 'en'
            ? 'Eight Characters + Ziwei Dou Shu cross-validated, powered by Yiqi algorithm.'
            : '八字 + 紫微 综合印证 · 算法排盘 + AI 解读'}
        </p>
      </div>

      {/* Step 1: Mode Selection */}
      {step === 'mode' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'bazi', name: '八字独立分析', icon: '📜', desc: '事业·财运·婚恋·子女' },
            { key: 'ziwei', name: '紫微独立分析', icon: '🌟', desc: '十二宫·大限·流年' },
            { key: 'zonghe', name: '八字+紫微 综合印证', icon: '⚖️', desc: '两盘交叉对账', highlight: true },
          ].map((m) => (
            <Card
              key={m.key}
              className={`cursor-pointer transition-all hover:border-jade/40 hover:shadow-[0_0_24px_-12px_var(--jade)] ${m.highlight ? 'border-jade/30 bg-jade/5' : ''}`}
              onClick={() => selectMode(m.key as any)}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{m.icon} {m.name}</span>
                  <ChevronRight className="h-4 w-4" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{m.desc}</p>
                {m.highlight && (
                  <p className="mt-2 text-xs font-medium text-jade">
                    ⭐ {lang === 'en' ? 'Recommended' : lang === 'zh-TW' ? '推薦' : '推荐'}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Step 2: Birth Form */}
      {step === 'birth' && (
        <Card>
          <CardHeader>
            <CardTitle>
              {mode === 'zonghe' ? '综合印证 · 请输入生辰' : `${mode === 'bazi' ? '八字' : '紫微'} 分析 · 请输入生辰`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-xs">年</Label>
                <Input
                  type="number"
                  min={1900}
                  max={2100}
                  value={birth.year}
                  onChange={(e) => setBirth({ ...birth, year: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">月</Label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={birth.month}
                  onChange={(e) => setBirth({ ...birth, month: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">日</Label>
                <Input
                  type="number"
                  min={1}
                  max={31}
                  value={birth.day}
                  onChange={(e) => setBirth({ ...birth, day: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">时辰</Label>
                <select
                  value={birth.hourIdx}
                  onChange={(e) => setBirth({ ...birth, hourIdx: parseInt(e.target.value) })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {HOURS.map((h) => (
                    <option key={h.branch} value={h.branch}>{h.name}（{h.range}）</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs">性别</Label>
                <select
                  value={birth.gender}
                  onChange={(e) => setBirth({ ...birth, gender: e.target.value as 'male' | 'female' })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="male">男</option>
                  <option value="female">女</option>
                </select>
              </div>
            </div>

            {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

            <div className="mt-6 flex gap-2">
              <Button variant="outline" onClick={reset}>{lang === 'en' ? 'Back' : '返回'}</Button>
              <Button
                disabled={!validBirth() || streaming}
                onClick={() => {
                  if (mode === 'bazi') runSingleAnalysis('bazi');
                  else if (mode === 'ziwei') runSingleAnalysis('ziwei');
                  else if (mode === 'zonghe') startZonghe();
                }}
              >
                {streaming ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />排盘中...</> : <><Sparkles className="mr-2 h-4 w-4" />开始排盘 + 解读</>}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3a: 八字 Result */}
      {(step === 'bazi-result' || step === 'ziwei-result') && (
        <ResultView
          meta={meta}
          chartText={chartText}
          streamedText={streamedText}
          streaming={streaming}
          error={error}
          showChart={showChart}
          setShowChart={setShowChart}
          stability={stability}
          onContinue={async () => {
            if (mode === 'zonghe' && step === 'bazi-result') {
              // 八字完成 → 继续紫微
              await runSingleAnalysis('ziwei');
            } else if (mode === 'zonghe' && step === 'ziwei-result') {
              // 紫微完成 → 选长文/海报
              setStep('format');
            } else {
              // 单盘完成 → 回首页
              reset();
            }
          }}
          continueLabel={
            mode === 'zonghe' && step === 'bazi-result' ? '继续紫微分析' :
            mode === 'zonghe' && step === 'ziwei-result' ? '下一步：选择综合印证格式' :
            '完成'
          }
        />
      )}

      {/* Step 4: Format selection (only zonghe) */}
      {step === 'format' && (
        <div className="grid grid-cols-1 gap-4">
          <Card className="cursor-pointer hover:border-jade/40" onClick={() => { setStep('zonghe-result'); runZongheLong(); }}>
            <CardHeader><CardTitle className="text-base">📜 长文深度版</CardTitle></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground">综合印证的 Markdown 散文版（沉浸阅读）</p></CardContent>
          </Card>
        </div>
      )}

      {/* Step 5: Zonghe Result */}
      {step === 'zonghe-result' && (
        <ResultView
          meta={meta}
          chartText={chartText}
          streamedText={streamedText}
          streaming={streaming}
          error={error}
          showChart={showChart}
          setShowChart={setShowChart}
          stability={stability}
          onContinue={() => reset()}
          continueLabel="完成"
        />
      )}

    </main>
  );
}

// =============== ResultView 子组件 ===============

function ResultView({
  meta, chartText, streamedText, streaming, error, showChart, setShowChart, stability, onContinue, continueLabel,
}: {
  meta: StreamMeta | null;
  chartText: string;
  streamedText: string;
  streaming: boolean;
  error: string | null;
  showChart: boolean;
  setShowChart: (v: boolean) => void;
  stability: StabilityReport | null;
  onContinue: () => void;
  continueLabel: string;
}) {
  return (
    <div className="space-y-6">
      {/* Meta badge */}
      {meta && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-jade/10 px-3 py-1 text-jade">
            {meta.mode}
          </span>
          {meta.dayMaster && (
            <span className="rounded-full border px-3 py-1">
              日主: {meta.dayMaster}
            </span>
          )}
          {meta.gongCount !== undefined && (
            <span className="rounded-full border px-3 py-1">
              紫微 {meta.gongCount} 宫
            </span>
          )}
          <span className={`rounded-full px-3 py-1 ${meta.aiEnabled ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
            {meta.aiEnabled ? '✦ AI 解读' : '○ Mock 解读'}
          </span>
        </div>
      )}

      {/* Chart text */}
      {chartText && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm">
              <span>排盘数据</span>
              <Button variant="ghost" size="sm" onClick={() => setShowChart(!showChart)}>
                {showChart ? '收起' : '展开'}
              </Button>
            </CardTitle>
          </CardHeader>
          {showChart && (
            <CardContent>
              <pre className="overflow-x-auto text-xs leading-relaxed text-muted-foreground font-mono whitespace-pre">
                {chartText}
              </pre>
            </CardContent>
          )}
        </Card>
      )}

      {/* Streaming interpretation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-jade" />
            AI 解读
            {streaming && <Loader2 className="h-4 w-4 animate-spin text-jade" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {streamedText ? (
            <div className="prose prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed">
              {streamedText}
            </div>
          ) : streaming ? (
            <p className="text-sm text-muted-foreground">正在生成解读...</p>
          ) : (
            <p className="text-sm text-muted-foreground">准备中...</p>
          )}
        </CardContent>
      </Card>

      {/* Stability check: 5 个核心事实在 LLM 输出与机械算法层的一致率 */}
      {stability && !streaming && (
        <StabilityCard stability={stability} />
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end">
        <Button onClick={onContinue} disabled={streaming || !!error || !streamedText}>
          {continueLabel} →
        </Button>
      </div>
    </div>
  );
}

// =============== StabilityCard 子组件 ===============

const FIELD_LABELS: Record<string, string> = {
  primaryGeJu: '格局',
  wangShuai: '旺衰',
  tiaoHouYongShen: '调候用神',
  strongestWuXing: '最旺五行',
  mingGongZhuXing: '命宫主星',
};

function StabilityCard({ stability }: { stability: StabilityReport }) {
  const { matchedCount, mismatchedCount, unmatchedCount, confidenceRate, checks } = stability;
  const total = matchedCount + mismatchedCount + unmatchedCount;
  const pct = Math.round(confidenceRate * 100);
  // 视觉颜色: >= 80% 绿, 60-80% 琥珀, < 60% 红
  const colorClass =
    pct >= 80 ? 'text-emerald-600 bg-emerald-500/10 border-emerald-500/30'
    : pct >= 60 ? 'text-amber-600 bg-amber-500/10 border-amber-500/30'
    : 'text-red-600 bg-red-500/10 border-red-500/30';
  const Icon = pct >= 80 ? ShieldCheck : pct >= 60 ? ShieldQuestion : ShieldAlert;

  return (
    <Card className={`border ${colorClass}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className="h-4 w-4" />
          机械稳定性校验
          <span className="ml-auto text-xs font-normal opacity-80">
            {matchedCount}/{total} 一致 · 置信度 {pct}%
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">
          mingli 算法层（格局 / 旺衰 / 调候 / 五行 / 命宫主星）5 个核心事实，与本次 AI 解读输出比对的一致率。
          一致率高 = 本次解读完全按命盘客观事实展开；一致率低 = 解读里有脱离命盘的自由发挥。
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {checks.map((c) => {
            const icon =
              c.status === 'matched' ? <span className="text-emerald-600">✓</span>
              : c.status === 'mismatched' ? <span className="text-red-600">✗</span>
              : <span className="text-muted-foreground">?</span>;
            return (
              <div key={c.field} className="flex items-start gap-2 text-xs">
                <span className="mt-0.5 w-3 flex-shrink-0">{icon}</span>
                <span className="flex-1">
                  <span className="font-medium">{FIELD_LABELS[c.field] || c.field}</span>
                  <span className="text-muted-foreground"> · 算法: </span>
                  <code className="rounded bg-muted px-1 py-0.5 text-[11px]">{JSON.stringify(c.expected)}</code>
                  <span className="text-muted-foreground"> · AI: </span>
                  <code className="rounded bg-muted px-1 py-0.5 text-[11px]">{JSON.stringify(c.extracted)}</code>
                </span>
              </div>
            );
          })}
        </div>
        {mismatchedCount > 0 && (
          <p className="mt-3 text-xs text-amber-600">
            ⚠ {mismatchedCount} 项与算法层不一致。可能原因：AI 采用了与 mingli 算法不同的学术派别（如&ldquo;伤官配印&rdquo; vs mingli 的&ldquo;劫财格&rdquo;是子平派 vs 民间派分歧），或 LLM 推理漂移。
          </p>
        )}
      </CardContent>
    </Card>
  );
}
