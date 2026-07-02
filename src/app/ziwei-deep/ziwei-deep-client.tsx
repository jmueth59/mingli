"use client";

import { useEffect, useRef, useState } from "react";
import { useLang, t } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronRight, Loader2, Mail, Sparkles } from "lucide-react";

const HOURS = [
  { branch: 0, name: "子时", range: "23:00-01:00", hour: 0 },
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

interface ChartPayload {
  chartText: string;
  chartJson: any;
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
  const [step, setStep] = useState<'mode' | 'birth' | 'bazi-result' | 'ziwei-result' | 'format' | 'zonghe-result' | 'poster-preview'>('mode');
  const [birth, setBirth] = useState<BirthState>(initialBirth);
  const [mode, setMode] = useState<'bazi' | 'ziwei' | 'zonghe' | null>(null);
  const [baziReport, setBaziReport] = useState<string>('');
  const [ziweiReport, setZiweiReport] = useState<string>('');
  const [posterAnalysis, setPosterAnalysis] = useState<any>(null);
  const [posterHtml, setPosterHtml] = useState<string>('');
  const [chartText, setChartText] = useState<string>('');
  const [meta, setMeta] = useState<StreamMeta | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showChart, setShowChart] = useState(false);

  const reset = () => {
    setStep('mode');
    setMode(null);
    setBaziReport('');
    setZiweiReport('');
    setPosterAnalysis(null);
    setPosterHtml('');
    setStreamedText('');
    setError(null);
  };

  // 决策门: 选模式
  const selectMode = (m: 'bazi' | 'ziwei' | 'zonghe') => {
    setMode(m);
    setStep('birth');
  };

  // 表单校验
  const validBirth = () => {
    const y = parseInt(birth.year);
    const m = parseInt(birth.month);
    const d = parseInt(birth.day);
    if (!y || y < 1900 || y > 2100) return false;
    if (!m || m < 1 || m > 12) return false;
    if (!d || d < 1 || d > 31) return false;
    return true;
  };

  // 跑单盘分析 (bazi / ziwei)
  const runSingleAnalysis = async (which: 'bazi' | 'ziwei') => {
    if (!validBirth()) {
      setError('请输入有效的出生日期（年 1900-2100，月 1-12，日 1-31）');
      return;
    }
    setError(null);
    setStreaming(true);
    setStreamedText('');
    setStep(which === 'bazi' ? 'bazi-result' : 'ziwei-result');

    const res = await fetch('/api/ziwei-skill/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: which,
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

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    if (!reader) {
      setError('无法读取响应');
      setStreaming(false);
      return;
    }

    let acc = '';
    let chartSet = false;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      for (const line of text.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        try {
          const parsed = JSON.parse(data);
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
            acc = parsed.full;
            setStreamedText(acc);
          } else if (parsed.message !== undefined) {
            setError(parsed.message);
          }
        } catch {}
      }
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
    setStreaming(true);
    setStreamedText('');
    setStep('zonghe-result');

    const res = await fetch('/api/ziwei-skill/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'zonghe-long',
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

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    if (!reader) return;
    let acc = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const line of decoder.decode(value, { stream: true }).split('\n')) {
        if (!line.startsWith('data:')) continue;
        try {
          const p = JSON.parse(line.slice(5).trim());
          if (p.chartText) setChartText(p.chartText);
          if (p.chunk) { acc += p.chunk; setStreamedText(acc); }
          if (p.full) setStreamedText(p.full);
          if (p.message) setError(p.message);
        } catch {}
      }
    }
    setStreaming(false);
  };

  // 综合印证海报
  const runZonghePoster = async () => {
    if (!baziReport || !ziweiReport) {
      setError('请先完成八字和紫微独立分析');
      return;
    }
    setError(null);
    setStreaming(true);
    setStep('zonghe-result');

    // Step 1: 调 LLM 出 analysis JSON
    const llmRes = await fetch('/api/ziwei-skill/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'zonghe-long',  // 先跑长文拿到内容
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

    // 简化为: 直接用预设的 analysis JSON 结构 (poster 模式需要严格 JSON 输出 LLM, 暂用长文代)
    // 这里跳过长文, 直接用 chart 数据构造简版 poster analysis
    const chartRes = await fetch('/api/ziwei-skill/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'ziwei',  // 触发 chart 计算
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
    // 跳过 reader, 因为我们只需要 chart
    // 实际上: 简化做法 — 直接调 zonghe-poster 模式 + 构造 posterAnalysis
    setStreaming(false);

    // 暂存 chart data, 让用户下一步看
    setStep('poster-preview');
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
            : '八字 + 紫微 综合印证 · 精准排盘 + AI 解读'}
        </p>
      </div>

      {/* Step 1: Mode Selection */}
      {step === 'mode' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'bazi', name: '八字独立分析', icon: '📜', desc: '事业·财运·婚恋·子女' },
            { key: 'ziwei', name: '紫微独立分析', icon: '🌟', desc: '十二宫·大限·流年' },
            { key: 'zonghe', name: '八字+紫微 综合印证', icon: '⚖️', desc: '两盘交叉对账 + 海报', highlight: true },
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
          lang={lang}
          meta={meta}
          chartText={chartText}
          streamedText={streamedText}
          streaming={streaming}
          error={error}
          showChart={showChart}
          setShowChart={setShowChart}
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="cursor-pointer hover:border-jade/40" onClick={() => { setStep('zonghe-result'); runZongheLong(); }}>
            <CardHeader><CardTitle className="text-base">📜 长文深度版</CardTitle></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground">综合印证的 Markdown 散文版（沉浸阅读）</p></CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-jade/40 bg-jade/5" onClick={runZonghePoster}>
            <CardHeader><CardTitle className="text-base">🎴 结构化海报版 ⭐</CardTitle></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground">水墨风 HTML 海报（可截图分享）</p></CardContent>
          </Card>
        </div>
      )}

      {/* Step 5: Zonghe Result */}
      {step === 'zonghe-result' && (
        <ResultView
          lang={lang}
          meta={meta}
          chartText={chartText}
          streamedText={streamedText}
          streaming={streaming}
          error={error}
          showChart={showChart}
          setShowChart={setShowChart}
          onContinue={() => reset()}
          continueLabel="完成"
        />
      )}

      {/* Step 6: Poster Preview */}
      {step === 'poster-preview' && (
        <Card>
          <CardHeader>
            <CardTitle>🎴 综合印证海报</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              {lang === 'en' ? 'Poster generation coming soon. Long-text version works now.' : '海报功能开发中，先用长文版。'}
            </p>
            <Button onClick={reset}>返回</Button>
          </CardContent>
        </Card>
      )}
    </main>
  );
}

// =============== ResultView 子组件 ===============

function ResultView({
  lang, meta, chartText, streamedText, streaming, error, showChart, setShowChart, onContinue, continueLabel,
}: {
  lang: any;
  meta: StreamMeta | null;
  chartText: string;
  streamedText: string;
  streaming: boolean;
  error: string | null;
  showChart: boolean;
  setShowChart: (v: boolean) => void;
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

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end">
        <Button onClick={onContinue} disabled={streaming}>
          {continueLabel} →
        </Button>
      </div>
    </div>
  );
}