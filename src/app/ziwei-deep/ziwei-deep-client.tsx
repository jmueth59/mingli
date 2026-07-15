"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronDown, ChevronRight, CircleDot, Compass, Loader2, MessageSquareText, Orbit, Sparkles, ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";
import type { StabilityReport } from "@/lib/interpret/stability";
import {
  BirthLocationFields,
  resolveBirthLocation,
  type BirthLocationValue,
} from "@/components/birth-location-fields";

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
  hour: string;
  minute: string;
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
  hour: '12',
  minute: '0',
  gender: 'male',
};

const initialLocation: BirthLocationValue = {
  countryCode: '',
  cityId: '',
  direction: 'E',
  longitudeDegrees: '',
};

export default function ZiweiDeepClient() {
  const lang = useLang();
  const [step, setStep] = useState<'mode' | 'birth' | 'bazi-result' | 'ziwei-result' | 'format' | 'zonghe-result'>('mode');
  const [birth, setBirth] = useState<BirthState>(initialBirth);
  const [location, setLocation] = useState<BirthLocationValue>(initialLocation);
  const [mode, setMode] = useState<'bazi' | 'ziwei' | 'zonghe' | null>(null);
  const [baziReport, setBaziReport] = useState<string>('');
  const [ziweiReport, setZiweiReport] = useState<string>('');
  const [chartText, setChartText] = useState<string>('');
  const [chartJson, setChartJson] = useState<any>(null);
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
    setChartJson(null);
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
    let streamError = '';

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
          setChartJson(parsed.chartJson ?? null);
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
        streamError = String(parsed.message || 'AI 解读失败');
        setError(streamError);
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
      throw new Error(streamError || 'AI 未返回可显示内容，请重试');
    }

    return acc;
  };

  // 表单校验
  const validBirth = () => {
    const y = Number(birth.year);
    const m = Number(birth.month);
    const d = Number(birth.day);
    const h = Number(birth.hour);
    const minute = Number(birth.minute);
    if (!Number.isInteger(y) || y < 1900 || y > 2100) return false;
    if (!Number.isInteger(m) || m < 1 || m > 12) return false;
    if (!Number.isInteger(d) || d < 1 || d > 31) return false;
    if (!Number.isInteger(h) || h < 0 || h > 23) return false;
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) return false;
    if (location.longitudeDegrees.trim()) {
      const longitude = Number(location.longitudeDegrees);
      if (!Number.isFinite(longitude) || longitude < 0 || longitude > 180) return false;
    }
    return true;
  };

  const birthPayload = () => {
    const resolvedLocation = resolveBirthLocation(location);
    return {
      year: parseInt(birth.year),
      month: parseInt(birth.month),
      day: parseInt(birth.day),
      hour: parseInt(birth.hour),
      minute: parseInt(birth.minute),
      gender: birth.gender,
      longitude: resolvedLocation?.longitude,
      timeZone: resolvedLocation?.timeZone,
      standardMeridian: resolvedLocation?.standardMeridian,
    };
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
    setChartJson(null);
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
        birth: birthPayload(),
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
    setChartJson(null);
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
        birth: birthPayload(),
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
    <main className={step === 'ziwei-result' ? 'w-full max-w-none px-0 py-0' : 'mx-auto max-w-5xl px-4 py-8 md:py-12'}>
      {(step === 'mode' || step === 'birth') && <div className="mb-8 text-center">
        <h1 className="font-heading text-3xl tracking-[-0.02em] md:text-4xl">
          {lang === 'en' ? 'Deep Ziwei Reading' : lang === 'zh-TW' ? '紫微深度解讀' : '紫微深度解读'}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === 'en'
            ? 'Eight Characters + Ziwei Dou Shu cross-validated, powered by Yiqi algorithm.'
            : '八字 + 紫微 综合印证 · 算法排盘 + AI 解读'}
        </p>
      </div>}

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
                <Label className="text-xs">{lang === 'en' ? 'Hour' : lang === 'zh-TW' ? '小時' : '小时'}</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={birth.hour}
                  onChange={(e) => setBirth({ ...birth, hour: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">{lang === 'en' ? 'Minute' : '分钟'}</Label>
                <Input
                  type="number"
                  min={0}
                  max={59}
                  value={birth.minute}
                  onChange={(e) => setBirth({ ...birth, minute: e.target.value })}
                />
                {Number.isInteger(Number(birth.hour)) && Number(birth.hour) >= 0 && Number(birth.hour) <= 23 && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {HOURS.find((item) => Number(birth.hour) === 23 ? item.hour === 23 : Number(birth.hour) >= item.hour && Number(birth.hour) < item.hour + 2)?.name}
                  </p>
                )}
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

            <div className="mt-5">
              <BirthLocationFields
                value={location}
                onChange={setLocation}
                lang={lang}
                idPrefix="ziwei-deep-birth"
              />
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
          chartJson={chartJson}
          streamedText={streamedText}
          streaming={streaming}
          error={error}
          showChart={showChart}
          setShowChart={setShowChart}
          stability={stability}
          workbench={step === 'ziwei-result'}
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
          chartJson={chartJson}
          streamedText={streamedText}
          streaming={streaming}
          error={error}
          showChart={showChart}
          setShowChart={setShowChart}
          stability={stability}
          workbench={false}
          onContinue={() => reset()}
          continueLabel="完成"
        />
      )}

    </main>
  );
}

// =============== ResultView 子组件 ===============

interface ZiweiGongData {
  gong: string;
  dizhi: string;
  tiangan: string;
  mainStars?: string[];
  auxStars?: string[];
  sihua?: Array<{ star: string; hua: string }>;
  daXian?: { startAge: number; endAge: number; isCurrent?: boolean };
}

interface ZiweiChartData {
  yinYang?: string;
  wuXingJu?: { name?: string };
  gongs?: ZiweiGongData[];
}

interface DeepChartData {
  ziwei?: ZiweiChartData;
  inputBirthInfo?: { year: number; month: number; day: number; hour: number; minute: number };
  effectiveBirthInfo?: { year: number; month: number; day: number; hour: number; minute: number };
  timeAdjustment?: {
    totalCorrectionMinutes: number;
    longitude: number;
  };
}

function ResultView({
  meta, chartText, chartJson, streamedText, streaming, error, showChart, setShowChart, stability, workbench, onContinue, continueLabel,
}: {
  meta: StreamMeta | null;
  chartText: string;
  chartJson: DeepChartData | null;
  streamedText: string;
  streaming: boolean;
  error: string | null;
  showChart: boolean;
  setShowChart: (v: boolean) => void;
  stability: StabilityReport | null;
  workbench: boolean;
  onContinue: () => void;
  continueLabel: string;
}) {
  if (workbench && chartJson?.ziwei?.gongs?.length) {
    return (
      <ZiweiWorkbench
        chart={chartJson}
        chartText={chartText}
        streamedText={streamedText}
        streaming={streaming}
        error={error}
        stability={stability}
        showChart={showChart}
        setShowChart={setShowChart}
        onContinue={onContinue}
        continueLabel={continueLabel}
      />
    );
  }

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

const PALACE_POSITIONS: Record<string, { column: number; row: number }> = {
  巳: { column: 1, row: 1 }, 午: { column: 2, row: 1 }, 未: { column: 3, row: 1 }, 申: { column: 4, row: 1 },
  辰: { column: 1, row: 2 }, 酉: { column: 4, row: 2 },
  卯: { column: 1, row: 3 }, 戌: { column: 4, row: 3 },
  寅: { column: 1, row: 4 }, 丑: { column: 2, row: 4 }, 子: { column: 3, row: 4 }, 亥: { column: 4, row: 4 },
};

const TOPIC_GONGS = [
  { key: 'overview', label: '命格总览', gongs: ['命宫'] },
  { key: 'career', label: '事业', gongs: ['官禄宫', '迁移宫'] },
  { key: 'wealth', label: '财运', gongs: ['财帛宫', '田宅宫'] },
  { key: 'love', label: '感情', gongs: ['夫妻宫', '福德宫'] },
  { key: 'health', label: '健康', gongs: ['疾厄宫', '父母宫'] },
  { key: 'people', label: '人际', gongs: ['交友宫', '兄弟宫'] },
  { key: 'migration', label: '迁移', gongs: ['迁移宫', '官禄宫'] },
];

function formatClock(input?: { year: number; month: number; day: number; hour: number; minute: number }) {
  if (!input) return '—';
  return `${input.year}.${String(input.month).padStart(2, '0')}.${String(input.day).padStart(2, '0')} ${String(input.hour).padStart(2, '0')}:${String(input.minute).padStart(2, '0')}`;
}

function gongStars(gong?: ZiweiGongData) {
  if (!gong) return '无明确星曜';
  return [...(gong.mainStars || []), ...(gong.auxStars || []).slice(0, 3)].join(' · ') || '无主星';
}

const MAIN_STAR_PROFILES: Record<string, { title: [string, string]; summary: string }> = {
  紫微: { title: ['执中定局', '统筹而成'], summary: '紫微坐命重在统筹与定盘。优势来自整合资源、建立秩序，并在复杂局面中形成稳定的判断中心。' },
  天机: { title: ['因势谋变', '以智开局'], summary: '天机坐命强调观察、推演与调整。面对变化时，先识别结构，再选择成本更低、回旋余地更大的路径。' },
  太阳: { title: ['向明而行', '以责立势'], summary: '太阳坐命重视公开、担当与影响力。清晰表达立场、持续兑现责任，往往比短期技巧更能累积位置。' },
  武曲: { title: ['以实立身', '以序聚财'], summary: '武曲坐命强调执行、边界与资源效率。把目标拆成可衡量的步骤，是释放命盘行动力的关键。' },
  天同: { title: ['守和养势', '顺时而进'], summary: '天同坐命重视关系质量与内在安定。真正的成长来自在舒适与进取之间建立清楚节奏。' },
  廉贞: { title: ['辨界明志', '借势成局'], summary: '廉贞坐命对规则、人情与边界更敏感。清楚辨别欲望与目标，能减少关系消耗并提升决策质量。' },
  天府: { title: ['厚积成仓', '稳中开局'], summary: '天府坐命擅长承载、配置与长期经营。优势不在急进，而在把资源沉淀为可持续的系统。' },
  太阴: { title: ['藏锋蓄势', '以静察微'], summary: '太阴坐命重视细节、感受与安全边界。耐心观察并积累专业深度，更容易形成不易替代的优势。' },
  贪狼: { title: ['广纳百川', '因缘成势'], summary: '贪狼坐命拥有较强的连接与探索倾向。聚焦真正有复利的关系和能力，能避免兴趣过度分散。' },
  巨门: { title: ['辨疑见真', '以言立论'], summary: '巨门坐命善于发现矛盾、追问因果。把质疑转化为清晰论证，比停留在争辩更能建立影响力。' },
  天相: { title: ['持衡定分', '协同成事'], summary: '天相坐命强调公平、协作与角色边界。明确责任和标准，是维护关系并推动事情落地的基础。' },
  天梁: { title: ['守正担责', '历事成望'], summary: '天梁坐命重视原则、经验与保护责任。把判断建立在事实和长期后果上，更容易获得稳定信任。' },
  七杀: { title: ['决断开锋', '于险立序'], summary: '七杀坐命面对压力时更能集中力量。先确认风险边界，再果断行动，能让冲劲转化为有效突破。' },
  破军: { title: ['破局而立', '行势而成'], summary: '破军坐命的优势不在守成，而在看见旧结构的限制后重建路径。变化越大，越需要保留清晰边界与长期主线。' },
};

function getMainProfile(gong?: ZiweiGongData) {
  const mainStar = gong?.mainStars?.[0] || '';
  return MAIN_STAR_PROFILES[mainStar] || {
    title: ['观局识势', '循证而行'] as [string, string],
    summary: '命盘结构需要结合命宫、三方四正与当前大限共同观察。先确认稳定事实，再讨论阶段性的选择与倾向。',
  };
}

function buildStageNodes(birthYear: number | undefined, startAge: number, endAge: number) {
  const span = Math.max(1, endAge - startAge);
  return [0, 0.34, 0.67, 1].map((ratio, index) => {
    const age = Math.round(startAge + span * ratio);
    return {
      age,
      year: birthYear ? birthYear + age - 1 : null,
      title: ['阶段开启', '结构成形', '方向验证', '阶段交接'][index],
      text: ['确认本阶段的主轴与资源边界。', '观察有效路径并减少分散投入。', '依据现实反馈调整节奏与协作方式。', '沉淀经验，为下一阶段预留空间。'][index],
    };
  });
}

function ZiweiWorkbench({
  chart,
  chartText,
  streamedText,
  streaming,
  error,
  stability,
  showChart,
  setShowChart,
  onContinue,
  continueLabel,
}: {
  chart: DeepChartData;
  chartText: string;
  streamedText: string;
  streaming: boolean;
  error: string | null;
  stability: StabilityReport | null;
  showChart: boolean;
  setShowChart: (value: boolean) => void;
  onContinue: () => void;
  continueLabel: string;
}) {
  const gongs = chart.ziwei?.gongs || [];
  const currentGong = gongs.find((gong) => gong.daXian?.isCurrent);
  const currentRange = currentGong?.daXian ? `${currentGong.daXian.startAge}-${currentGong.daXian.endAge}` : '';
  const [panel, setPanel] = useState<'analysis' | 'reading'>('analysis');
  const [topic, setTopic] = useState('overview');
  const [selectedRange, setSelectedRange] = useState(currentRange);
  const topicConfig = TOPIC_GONGS.find((item) => item.key === topic) || TOPIC_GONGS[0];
  const mingGong = gongs.find((gong) => gong.gong === '命宫');
  const fuDeGong = gongs.find((gong) => gong.gong === '福德宫');
  const guanLuGong = gongs.find((gong) => gong.gong === '官禄宫');
  const fuQiGong = gongs.find((gong) => gong.gong === '夫妻宫');
  const qianYiGong = gongs.find((gong) => gong.gong === '迁移宫');
  const selectedDaXianGong = gongs.find((gong) => gong.daXian && `${gong.daXian.startAge}-${gong.daXian.endAge}` === selectedRange);
  const profile = getMainProfile(mingGong);
  const selectedDaXian = selectedDaXianGong?.daXian;
  const stageNodes = selectedDaXian
    ? buildStageNodes(chart.inputBirthInfo?.year, selectedDaXian.startAge, selectedDaXian.endAge)
    : [];

  return (
    <div className="relative overflow-hidden border-y border-[#1d2a26] bg-[#090b0a] text-[#e8e3d8] shadow-[0_24px_90px_-54px_rgba(55,183,162,.45)]">
      <header className="flex min-h-16 items-center gap-5 border-b border-[#1d2a26] bg-[#080a09] px-5 py-3 md:px-8">
        <div>
          <p className="font-heading text-base text-[#e8e3d8]">紫微深度解读</p>
          <p className="mt-1 text-[10px] uppercase tracking-[.18em] text-[#5f6c66]">Zi Wei Dou Shu Workbench</p>
        </div>
        <span className="hidden h-7 w-px bg-[#1d2a26] sm:block" />
        <p className="hidden text-xs text-[#8b9690] sm:block">命盘分析 / 十二宫工作台</p>
        <div className="ml-auto text-right text-[11px] text-[#8b9690]">
          <span className="block text-[#e8e3d8]">{formatClock(chart.inputBirthInfo)}</span>
          <span className="mt-1 block text-[#37b7a2]">真太阳时 {formatClock(chart.effectiveBirthInfo).split(' ').at(-1)}</span>
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-8rem)] xl:grid-cols-[minmax(520px,39vw)_1fr]">
        <aside className="border-b border-[#1d2a26] bg-[#0b0f0d] p-4 md:p-6 xl:border-b-0 xl:border-r">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[.18em] text-[#37b7a2]">Zi Wei Dou Shu / Chart</p>
              <h2 className="mt-2 font-heading text-xl text-[#e8e3d8]">本命盘</h2>
            </div>
            <span className="text-xs text-[#8b9690]">{chart.ziwei?.yinYang} · {chart.ziwei?.wuXingJu?.name}</span>
          </div>

          <div className="grid auto-rows-[108px] grid-cols-4 border-l border-t border-[#40574f] bg-[#0c120f] sm:auto-rows-[132px] xl:auto-rows-[154px]">
            {gongs.map((gong) => {
              const position = PALACE_POSITIONS[gong.dizhi];
              if (!position) return null;
              const range = gong.daXian ? `${gong.daXian.startAge}-${gong.daXian.endAge}` : '';
              const topicActive = topicConfig.gongs.includes(gong.gong);
              const daXianActive = selectedRange && range === selectedRange;
              return (
                <button
                  key={`${gong.gong}-${gong.dizhi}`}
                  type="button"
                  style={{ gridColumn: position.column, gridRow: position.row }}
                  onClick={() => gong.daXian && setSelectedRange(range)}
                  className={`relative overflow-hidden border-b border-r border-[#2b3934] p-2 text-left transition-colors sm:p-3 ${topicActive || daXianActive ? 'bg-[#11251f] ring-1 ring-inset ring-[#47ad9e] shadow-[inset_0_0_0_1px_rgba(71,173,158,.45),0_0_28px_rgba(55,183,162,.10)]' : 'bg-[#0c120f] hover:bg-[#101915]'}`}
                >
                  <div className="flex items-start justify-between gap-2 text-[9px] text-[#71817a] sm:text-[10px]">
                    <span>{gong.tiangan}{gong.dizhi}</span>
                    {gong.daXian && <span>{range}</span>}
                  </div>
                  <div className="mt-2 font-heading text-xs text-[#ad796e] sm:text-sm">{gong.gong.replace('宫', '')}</div>
                  <div className="mt-1 line-clamp-3 text-[9px] leading-4 text-[#8b9690] sm:mt-2 sm:text-[11px] sm:leading-5">
                    {(gong.mainStars || []).map((star) => <span key={star} className="mr-1 font-heading text-[#c7aa6c]">{star}</span>)}
                    {(gong.auxStars || []).slice(0, 4).map((star) => <span key={star} className="mr-1">{star}</span>)}
                  </div>
                  {!!gong.sihua?.length && <div className="absolute bottom-1.5 right-1.5 text-[8px] text-[#d56a5f] sm:bottom-2 sm:right-2 sm:text-[10px]">{gong.sihua.map((item) => `${item.star}${item.hua}`).join(' · ')}</div>}
                </button>
              );
            })}

            <div className="col-start-2 col-end-4 row-start-2 row-end-4 flex flex-col items-center justify-center border-b border-r border-[#2b3934] bg-[#0d1511] p-3 text-center sm:p-5">
              <Orbit className="hidden h-5 w-5 text-[#37b7a2] sm:block" />
              <div className="font-heading text-sm tracking-[.08em] text-[#e8e3d8] sm:mt-3 sm:text-lg">{chart.ziwei?.yinYang} · {chart.ziwei?.wuXingJu?.name}</div>
              <div className="mt-2 text-[9px] leading-4 text-[#8b9690] sm:text-xs sm:leading-5">
                钟表时间 {formatClock(chart.inputBirthInfo)}
                <br />
                真太阳时 {formatClock(chart.effectiveBirthInfo)}
              </div>
              {chart.timeAdjustment && (
                <div className="mt-2 rounded-full border border-[#496057] px-3 py-1 text-[9px] text-[#37b7a2] sm:mt-3 sm:px-4 sm:text-[11px]">
                  总校正 {chart.timeAdjustment.totalCorrectionMinutes > 0 ? '+' : ''}{chart.timeAdjustment.totalCorrectionMinutes} 分钟
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-[#1d2a26] pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#8b9690]">时间层 · 选择后右侧解读与盘面同步联动</span>
              {selectedDaXianGong && <span className="text-[#37b7a2]">{selectedDaXianGong.gong}</span>}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {gongs.filter((gong) => gong.daXian).sort((a, b) => (a.daXian?.startAge || 0) - (b.daXian?.startAge || 0)).map((gong) => {
                const range = `${gong.daXian!.startAge}-${gong.daXian!.endAge}`;
                return (
                  <button key={range} type="button" onClick={() => setSelectedRange(range)} className={`min-w-[82px] border px-3 py-2 text-left text-xs ${selectedRange === range ? 'border-[#46a596] bg-[#11251f] text-[#37b7a2]' : 'border-[#27352f] text-[#8b9690] hover:border-[#40574f]'}`}>
                    <span>{range} 岁</span><b className="mt-1 block font-heading text-sm text-[#e8e3d8]">{gong.gong.replace('宫', '')}</b>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section className="min-w-0 bg-[#0a0d0b]">
          <div className="px-5 pt-5 md:px-8 xl:px-12 xl:pt-7">
            <div className="inline-flex gap-1">
              <button type="button" onClick={() => setPanel('analysis')} className={`rounded-[4px] border px-4 py-2 text-sm ${panel === 'analysis' ? 'border-[#42534d] bg-[#141d19] text-[#e8e3d8]' : 'border-transparent text-[#8b9690]'}`}>命盘分析</button>
              <button type="button" onClick={() => setPanel('reading')} className={`flex items-center gap-2 rounded-[4px] border px-4 py-2 text-sm ${panel === 'reading' ? 'border-[#42534d] bg-[#141d19] text-[#e8e3d8]' : 'border-transparent text-[#8b9690]'}`}><MessageSquareText className="h-4 w-4" />AI 解读</button>
            </div>
          </div>

          {panel === 'analysis' ? (
            <>
              <div className="mx-5 mt-5 flex gap-6 overflow-x-auto border-y border-[#1d2a26] py-3 md:mx-8 xl:mx-12">
                {TOPIC_GONGS.map((item) => (
                  <button key={item.key} type="button" onClick={() => setTopic(item.key)} className={`relative whitespace-nowrap py-1 text-sm ${topic === item.key ? 'text-[#e8e3d8] after:absolute after:-bottom-3 after:left-0 after:right-0 after:h-0.5 after:bg-[#37b7a2]' : 'text-[#7d8882]'}`}>{item.label}</button>
                ))}
              </div>

              <div className="px-5 pb-12 md:px-8 xl:px-12">
                <div className="grid gap-8 border-b border-[#1d2a26] py-9 xl:grid-cols-[1.05fr_.95fr] xl:gap-10">
                  <div>
                    <p className="text-[11px] uppercase tracking-[.12em] text-[#37b7a2]">命宫主轴 · {gongStars(mingGong)}</p>
                    <h1 className="mt-3 font-heading text-[36px] leading-[1.14] text-[#e8e3d8] md:text-[42px]">{profile.title[0]}，<br />{profile.title[1]}</h1>
                    <p className="mt-4 max-w-xl text-[15px] leading-8 text-[#a8afa9]">
                      {profile.summary} 当前查看「{topicConfig.label}」，所有摘要均可回溯到对应宫位和星曜。
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3 text-xs">
                      {topicConfig.gongs.map((gongName) => {
                        const gong = gongs.find((item) => item.gong === gongName);
                        return <span key={gongName} className="border border-[#31453e] px-3 py-1.5 text-[#b69a59]">{gongName}：{gongStars(gong)}</span>;
                      })}
                    </div>
                  </div>
                  <SignalRadar gongs={gongs} />
                </div>

                <div className="grid gap-3 py-6 md:grid-cols-3">
                  <InsightPanel icon={<CircleDot className="h-4 w-4" />} title="核心结构" text={`命宫：${gongStars(mingGong)}`} />
                  <InsightPanel icon={<Compass className="h-4 w-4" />} title="关系轴线" text={`夫妻 / 福德：${gongStars(fuQiGong)}；${gongStars(fuDeGong)}`} />
                  <InsightPanel icon={<Sparkles className="h-4 w-4" />} title="发展轴线" text={`官禄 / 迁移：${gongStars(guanLuGong)}；${gongStars(qianYiGong)}`} />
                </div>

                <div className="border-t border-[#1d2a26] pt-7">
                  <div className="flex items-end justify-between gap-4">
                    <div><p className="text-[10px] uppercase tracking-[.18em] text-[#37b7a2]">Traceable Reading</p><h2 className="mt-2 font-heading text-2xl text-[#e8e3d8]">命盘依据</h2></div>
                    <span className="hidden text-xs text-[#8b9690] sm:block">展开查看完整算法排盘文本</span>
                  </div>
                  <div className="mt-4 border-t border-[#26362f]">
                    <EvidenceRow title="命宫主轴" text={`${mingGong?.tiangan || ''}${mingGong?.dizhi || ''} · ${gongStars(mingGong)}`} />
                    <EvidenceRow title="三方四正" text={`官禄：${gongStars(guanLuGong)}；迁移：${gongStars(qianYiGong)}`} />
                    <button type="button" onClick={() => setShowChart(!showChart)} className="flex w-full items-center gap-4 border-b border-[#26362f] px-2 py-4 text-left text-sm">
                      <span className="w-32 font-heading text-[#e8e3d8]">完整排盘</span><span className="flex-1 text-[#8d9993]">八字、紫微十二宫、大限与流年原始数据</span><ChevronDown className={`h-4 w-4 text-[#37b7a2] transition-transform ${showChart ? 'rotate-180' : ''}`} />
                    </button>
                    {showChart && <pre className="max-h-[420px] overflow-auto border-b border-[#26362f] bg-[#0d1310] p-4 text-xs leading-6 text-[#8d9993] whitespace-pre-wrap">{chartText}</pre>}
                  </div>
                </div>

                {!!stageNodes.length && (
                  <section className="border-t border-[#1d2a26] py-8">
                    <p className="text-[10px] uppercase tracking-[.18em] text-[#37b7a2]">{selectedRange} 岁 · {selectedDaXianGong?.gong}大限</p>
                    <h2 className="mt-2 font-heading text-2xl text-[#e8e3d8]">阶段时间线</h2>
                    <div className="mt-7 grid border-l border-[#36534a] sm:grid-cols-2 xl:grid-cols-4">
                      {stageNodes.map((node) => (
                        <div key={`${node.age}-${node.title}`} className="relative px-5 pb-6 before:absolute before:-left-[5px] before:top-0 before:h-2 before:w-2 before:rounded-full before:border-2 before:border-[#37b7a2] before:bg-[#090b0a] xl:pb-0">
                          <span className="text-xs text-[#37b7a2]">{node.year || `${node.age} 岁`}</span>
                          <b className="mt-2 block font-heading text-sm text-[#e8e3d8]">{node.title}</b>
                          <p className="mt-2 text-xs leading-6 text-[#8b9690]">{node.text}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </>
          ) : (
            <div className="px-5 py-7 md:px-8 xl:px-12">
              <div className="flex items-center gap-3 border-b border-[#1d2a26] pb-5">
                <Sparkles className="h-5 w-5 text-[#37b7a2]" />
                <div><h2 className="font-heading text-xl text-[#e8e3d8]">AI 深度解读</h2><p className="mt-1 text-xs text-[#8b9690]">算法排盘、语料引证与稳定性校验共同约束</p></div>
                {streaming && <Loader2 className="ml-auto h-4 w-4 animate-spin text-[#37b7a2]" />}
              </div>
              <div className="min-h-[360px] py-6">
                {streamedText ? <div className="whitespace-pre-wrap text-sm leading-8 text-[#d7d8d2]">{streamedText}</div> : <p className="text-sm text-[#8b9690]">{streaming ? '正在完成推演与语言校验…' : '准备中…'}</p>}
              </div>
              {stability && !streaming && <StabilityCard stability={stability} />}
            </div>
          )}

          {error && <p className="mx-5 mb-4 text-sm text-[#d56a5f] lg:mx-8">{error}</p>}
          <div className="flex items-center justify-between border-t border-[#1d2a26] px-5 py-4 lg:px-8 xl:px-12">
            <Button variant="outline" onClick={() => setPanel(panel === 'analysis' ? 'reading' : 'analysis')}>
              {panel === 'analysis' ? '查看 AI 解读' : '返回命盘分析'}
            </Button>
            <Button onClick={onContinue} disabled={streaming || !!error || !streamedText}>{continueLabel} →</Button>
          </div>
        </section>
      </div>
      <button type="button" onClick={() => setPanel('reading')} className="fixed bottom-8 right-8 z-40 hidden items-center gap-2 rounded-full border border-[#4cb2a2] bg-[#153e36] px-5 py-3 text-sm text-[#e9f1eb] shadow-[0_0_24px_rgba(55,183,162,.18)] transition-colors hover:bg-[#1b4b41] md:flex">
        <Sparkles className="h-4 w-4 text-[#d5b668]" />问 AI
      </button>
    </div>
  );
}

function InsightPanel({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="min-h-32 rounded-[6px] border border-[#25342e] bg-[#0d1310] p-4 md:p-[18px]">
      <div className="text-[#37b7a2]">{icon}</div>
      <h3 className="mt-3 font-heading text-base text-[#e8e3d8]">{title}</h3>
      <p className="mt-2 text-xs leading-6 text-[#89958f]">{text}</p>
    </article>
  );
}

function EvidenceRow({ title, text }: { title: string; text: string }) {
  return <div className="grid gap-2 border-b border-[#26362f] px-2 py-4 text-sm md:grid-cols-[180px_1fr]"><span className="font-heading text-[#e8e3d8]">{title}</span><span className="leading-6 text-[#8d9993]">{text}</span></div>;
}

function SignalRadar({ gongs }: { gongs: ZiweiGongData[] }) {
  const axes = [
    { label: '事业', names: ['官禄宫', '迁移宫'] },
    { label: '财运', names: ['财帛宫', '田宅宫'] },
    { label: '感情', names: ['夫妻宫', '福德宫'] },
    { label: '性格', names: ['命宫', '福德宫'] },
    { label: '健康', names: ['疾厄宫', '父母宫'] },
    { label: '人际', names: ['交友宫', '兄弟宫'] },
  ];
  const raw = axes.map((axis) => axis.names.reduce((total, name) => {
    const gong = gongs.find((item) => item.gong === name);
    return total + (gong?.mainStars?.length || 0) * 2 + (gong?.auxStars?.length || 0) + (gong?.sihua?.length || 0) * 2;
  }, 0));
  const maximum = Math.max(...raw, 1);
  const points = raw.map((value, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 3;
    const radius = 34 + (value / maximum) * 62;
    return `${150 + Math.cos(angle) * radius},${135 + Math.sin(angle) * radius}`;
  }).join(' ');

  return (
    <div className="mx-auto w-full max-w-[360px]">
      <svg viewBox="0 0 300 270" className="w-full" aria-label="六维宫位信息密度">
        {[35, 65, 95].map((radius) => (
          <polygon key={radius} points={Array.from({ length: 6 }, (_, index) => {
            const angle = -Math.PI / 2 + index * Math.PI / 3;
            return `${150 + Math.cos(angle) * radius},${135 + Math.sin(angle) * radius}`;
          }).join(' ')} fill="none" stroke="#2d3c37" strokeWidth="1" />
        ))}
        {Array.from({ length: 3 }, (_, index) => {
          const angle = -Math.PI / 2 + index * Math.PI / 3;
          return <line key={index} x1={150 + Math.cos(angle) * 95} y1={135 + Math.sin(angle) * 95} x2={150 - Math.cos(angle) * 95} y2={135 - Math.sin(angle) * 95} stroke="#2d3c37" strokeWidth="1" />;
        })}
        <polygon points={points} fill="rgba(55,183,162,.17)" stroke="#37b7a2" strokeWidth="2.5" />
        {points.split(' ').map((point) => {
          const [cx, cy] = point.split(',');
          return <circle key={point} cx={cx} cy={cy} r="3.5" fill="#37b7a2" />;
        })}
        {axes.map((axis, index) => {
          const angle = -Math.PI / 2 + index * Math.PI / 3;
          const primaryGong = gongs.find((item) => item.gong === axis.names[0]);
          const x = 150 + Math.cos(angle) * 118;
          const y = 138 + Math.sin(angle) * 112;
          return (
            <g key={axis.label}>
              <text x={x} y={y} textAnchor="middle" fill="#dfe2dc" className="font-heading text-[12px]">{axis.label}</text>
              <text x={x} y={y + 14} textAnchor="middle" fill="#5d6e67" className="text-[9px]">{primaryGong?.mainStars?.[0] || '—'}</text>
            </g>
          );
        })}
      </svg>
      <p className="-mt-3 text-center text-[10px] text-[#5f6c66]">六维宫位信息密度 · 不代表吉凶评分</p>
    </div>
  );
}

// =============== StabilityCard 子组件 ===============

const FIELD_LABELS: Record<string, string> = {
  fourPillars: '四柱',
  primaryGeJu: '格局（当前算法口径）',
  wangShuai: '旺衰（当前算法口径）',
  tiaoHouYongShen: '调候（版本化表）',
  strongestWuXing: '最旺五行',
  currentDayun: '当前大运',
  currentLiuNian: '当前流年',
  mingGongZhuXing: '命宫主星',
};

function StabilityCard({ stability }: { stability: StabilityReport }) {
  const { matchedCount, mismatchedCount, unmatchedCount, confidenceRate, coverageRate, checks } = stability;
  const total = matchedCount + mismatchedCount + unmatchedCount;
  const pct = Math.round(confidenceRate * 100);
  const coveragePct = Math.round((coverageRate ?? ((matchedCount + mismatchedCount) / Math.max(total, 1))) * 100);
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
          算法输出一致性校验
          <span className="ml-auto text-xs font-normal opacity-80">
            {matchedCount}/{total} 项一致 · 一致率 {pct}%
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">
          将报告中可识别的确定排盘字段与当前版本的格局、旺衰、调候等算法口径逐项比对。
          未识别项同样会降低一致率；当前识别覆盖率为 {coveragePct}%。该数值不是整篇报告的正确率或置信度。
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
          <p className="mt-3 text-xs text-red-600">
            {mismatchedCount} 项与算法结果不一致，本报告不应作为可靠解读使用。
          </p>
        )}
        {unmatchedCount > 0 && (
          <p className="mt-2 text-xs text-amber-600">
            {unmatchedCount} 项未在报告中明确识别，因此未计为一致。
          </p>
        )}
      </CardContent>
    </Card>
  );
}
