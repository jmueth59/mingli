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
    <main className={`mx-auto px-4 py-8 md:py-12 ${step === 'ziwei-result' ? 'max-w-[1680px]' : 'max-w-5xl'}`}>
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
  { key: 'character', label: '性格', gongs: ['命宫', '福德宫'] },
  { key: 'health', label: '健康', gongs: ['疾厄宫', '父母宫'] },
  { key: 'people', label: '人际', gongs: ['交友宫', '兄弟宫'] },
];

function formatClock(input?: { year: number; month: number; day: number; hour: number; minute: number }) {
  if (!input) return '—';
  return `${input.year}.${String(input.month).padStart(2, '0')}.${String(input.day).padStart(2, '0')} ${String(input.hour).padStart(2, '0')}:${String(input.minute).padStart(2, '0')}`;
}

function gongStars(gong?: ZiweiGongData) {
  if (!gong) return '无明确星曜';
  return [...(gong.mainStars || []), ...(gong.auxStars || []).slice(0, 3)].join(' · ') || '无主星';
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

  return (
    <div className="overflow-hidden border border-border/70 bg-background/75 shadow-[0_24px_80px_-50px_rgba(69,181,162,.35)]">
      <div className="grid min-h-[760px] lg:grid-cols-[minmax(520px,40%)_1fr]">
        <aside className="border-b border-border/70 bg-card/45 p-4 lg:border-b-0 lg:border-r lg:p-5">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase text-jade">Zi Wei Dou Shu / Chart</p>
              <h2 className="mt-1 font-heading text-xl">本命十二宫</h2>
            </div>
            <span className="text-xs text-muted-foreground">{chart.ziwei?.yinYang} · {chart.ziwei?.wuXingJu?.name}</span>
          </div>

          <div className="grid auto-rows-[132px] grid-cols-4 border-l border-t border-border/70 xl:auto-rows-[145px]">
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
                  className={`relative overflow-hidden border-b border-r p-2.5 text-left transition-colors ${topicActive || daXianActive ? 'bg-jade/10 ring-1 ring-inset ring-jade/60' : 'bg-background/35 hover:bg-muted/35'}`}
                >
                  <div className="flex items-start justify-between gap-2 text-[10px] text-muted-foreground">
                    <span>{gong.tiangan}{gong.dizhi}</span>
                    {gong.daXian && <span>{range}</span>}
                  </div>
                  <div className="mt-2 font-heading text-sm text-foreground">{gong.gong}</div>
                  <div className="mt-1.5 line-clamp-3 text-[11px] leading-5 text-muted-foreground">
                    {(gong.mainStars || []).map((star) => <span key={star} className="mr-1 text-brand">{star}</span>)}
                    {(gong.auxStars || []).slice(0, 4).map((star) => <span key={star} className="mr-1">{star}</span>)}
                  </div>
                  {!!gong.sihua?.length && <div className="absolute bottom-2 right-2 text-[10px] text-jade">{gong.sihua.map((item) => `${item.star}${item.hua}`).join(' · ')}</div>}
                </button>
              );
            })}

            <div className="col-start-2 col-end-4 row-start-2 row-end-4 flex flex-col items-center justify-center border-b border-r border-border/70 bg-background/70 p-5 text-center">
              <Orbit className="h-6 w-6 text-jade" />
              <div className="mt-3 font-heading text-lg">{chart.ziwei?.yinYang} · {chart.ziwei?.wuXingJu?.name}</div>
              <div className="mt-2 text-xs leading-5 text-muted-foreground">
                钟表时间 {formatClock(chart.inputBirthInfo)}
                <br />
                真太阳时 {formatClock(chart.effectiveBirthInfo)}
              </div>
              {chart.timeAdjustment && (
                <div className="mt-3 border border-jade/25 px-3 py-1.5 text-[11px] text-jade">
                  总校正 {chart.timeAdjustment.totalCorrectionMinutes > 0 ? '+' : ''}{chart.timeAdjustment.totalCorrectionMinutes} 分钟
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-border/60 pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">大限层 · 点击联动宫位</span>
              {selectedDaXianGong && <span className="text-jade">{selectedDaXianGong.gong}</span>}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {gongs.filter((gong) => gong.daXian).sort((a, b) => (a.daXian?.startAge || 0) - (b.daXian?.startAge || 0)).map((gong) => {
                const range = `${gong.daXian!.startAge}-${gong.daXian!.endAge}`;
                return (
                  <button key={range} type="button" onClick={() => setSelectedRange(range)} className={`min-w-[82px] border px-3 py-2 text-left text-xs ${selectedRange === range ? 'border-jade/60 bg-jade/10 text-jade' : 'border-border/60 text-muted-foreground'}`}>
                    <span>{range} 岁</span><b className="mt-1 block font-heading text-sm text-foreground">{gong.gong.replace('宫', '')}</b>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section className="min-w-0 bg-background/60">
          <div className="border-b border-border/60 px-5 py-4 lg:px-8">
            <div className="inline-flex border border-border/70 bg-muted/20 p-1">
              <button type="button" onClick={() => setPanel('analysis')} className={`px-4 py-2 text-sm ${panel === 'analysis' ? 'bg-card text-foreground' : 'text-muted-foreground'}`}>命盘分析</button>
              <button type="button" onClick={() => setPanel('reading')} className={`flex items-center gap-2 px-4 py-2 text-sm ${panel === 'reading' ? 'bg-card text-foreground' : 'text-muted-foreground'}`}><MessageSquareText className="h-4 w-4" />AI 解读</button>
            </div>
          </div>

          {panel === 'analysis' ? (
            <>
              <div className="flex gap-6 overflow-x-auto border-b border-border/60 px-5 py-3 lg:px-8">
                {TOPIC_GONGS.map((item) => (
                  <button key={item.key} type="button" onClick={() => setTopic(item.key)} className={`relative whitespace-nowrap py-1 text-sm ${topic === item.key ? 'text-foreground after:absolute after:-bottom-3 after:left-0 after:right-0 after:h-0.5 after:bg-jade' : 'text-muted-foreground'}`}>{item.label}</button>
                ))}
              </div>

              <div className="p-5 lg:p-8">
                <div className="grid gap-8 border-b border-border/60 pb-8 xl:grid-cols-[1fr_360px]">
                  <div>
                    <p className="text-xs text-jade">命宫主轴 · {gongStars(mingGong)}</p>
                    <h1 className="mt-4 font-heading text-3xl leading-tight md:text-4xl">命盘有据，<br />结论可追</h1>
                    <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
                      当前查看「{topicConfig.label}」。右侧摘要只展示宫位与星曜依据，完整判断以 AI 解读和机械稳定性校验共同为准。
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2 text-xs">
                      {topicConfig.gongs.map((gongName) => {
                        const gong = gongs.find((item) => item.gong === gongName);
                        return <span key={gongName} className="border border-border/70 px-3 py-1.5 text-brand">{gongName}：{gongStars(gong)}</span>;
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

                <div className="border-t border-border/60 pt-6">
                  <div className="flex items-end justify-between gap-4">
                    <div><p className="text-[10px] uppercase text-jade">Traceable Reading</p><h2 className="mt-1 font-heading text-xl">命盘依据</h2></div>
                    <span className="text-xs text-muted-foreground">展开查看完整算法排盘文本</span>
                  </div>
                  <div className="mt-4 border-t border-border/60">
                    <EvidenceRow title="命宫主轴" text={`${mingGong?.tiangan || ''}${mingGong?.dizhi || ''} · ${gongStars(mingGong)}`} />
                    <EvidenceRow title="三方四正" text={`官禄：${gongStars(guanLuGong)}；迁移：${gongStars(qianYiGong)}`} />
                    <button type="button" onClick={() => setShowChart(!showChart)} className="flex w-full items-center gap-4 border-b border-border/60 px-2 py-4 text-left text-sm">
                      <span className="w-32 font-heading">完整排盘</span><span className="flex-1 text-muted-foreground">八字、紫微十二宫、大限与流年原始数据</span><ChevronDown className={`h-4 w-4 text-jade transition-transform ${showChart ? 'rotate-180' : ''}`} />
                    </button>
                    {showChart && <pre className="max-h-[420px] overflow-auto border-b border-border/60 bg-card/30 p-4 text-xs leading-6 text-muted-foreground whitespace-pre-wrap">{chartText}</pre>}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="p-5 lg:p-8">
              <div className="flex items-center gap-3 border-b border-border/60 pb-5">
                <Sparkles className="h-5 w-5 text-jade" />
                <div><h2 className="font-heading text-xl">AI 深度解读</h2><p className="mt-1 text-xs text-muted-foreground">算法排盘、语料引证与稳定性校验共同约束</p></div>
                {streaming && <Loader2 className="ml-auto h-4 w-4 animate-spin text-jade" />}
              </div>
              <div className="min-h-[360px] py-6">
                {streamedText ? <div className="whitespace-pre-wrap text-sm leading-8 text-foreground/90">{streamedText}</div> : <p className="text-sm text-muted-foreground">{streaming ? '正在完成推演与语言校验…' : '准备中…'}</p>}
              </div>
              {stability && !streaming && <StabilityCard stability={stability} />}
            </div>
          )}

          {error && <p className="mx-5 mb-4 text-sm text-red-500 lg:mx-8">{error}</p>}
          <div className="flex items-center justify-between border-t border-border/60 px-5 py-4 lg:px-8">
            <Button variant="outline" onClick={() => setPanel(panel === 'analysis' ? 'reading' : 'analysis')}>
              {panel === 'analysis' ? '查看 AI 解读' : '返回命盘分析'}
            </Button>
            <Button onClick={onContinue} disabled={streaming || !!error || !streamedText}>{continueLabel} →</Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function InsightPanel({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="min-h-28 rounded-md border border-border/70 bg-card/35 p-4">
      <div className="text-jade">{icon}</div>
      <h3 className="mt-3 font-heading text-sm">{title}</h3>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}

function EvidenceRow({ title, text }: { title: string; text: string }) {
  return <div className="grid gap-2 border-b border-border/60 px-2 py-4 text-sm md:grid-cols-[128px_1fr]"><span className="font-heading">{title}</span><span className="text-muted-foreground">{text}</span></div>;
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
          }).join(' ')} fill="none" stroke="currentColor" className="text-border" />
        ))}
        <polygon points={points} fill="rgba(55,183,162,.14)" stroke="currentColor" strokeWidth="2" className="text-jade" />
        {axes.map((axis, index) => {
          const angle = -Math.PI / 2 + index * Math.PI / 3;
          return <text key={axis.label} x={150 + Math.cos(angle) * 118} y={139 + Math.sin(angle) * 112} textAnchor="middle" className="fill-muted-foreground text-[11px]">{axis.label}</text>;
        })}
      </svg>
      <p className="-mt-3 text-center text-[10px] text-muted-foreground">六维宫位信息密度 · 不代表吉凶评分</p>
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
