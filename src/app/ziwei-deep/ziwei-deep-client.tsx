"use client";

import { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpenText, ChevronDown, ChevronRight, CircleDot, Compass, Download, Layers3, Loader2, MessageSquareText, Orbit, Sparkles, ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";
import type { StabilityReport } from "@/lib/interpret/stability";
import { loadCachedBirthProfile, saveCachedBirthProfile } from "@/lib/birth-profile-cache";
import { useAuth } from "@/components/auth-context";
import { MingliSealMark } from "@/components/mingli-seal-mark";
import {
  createCombinedReportPdfBlob,
  type CombinedReportPdfInput,
} from "@/lib/combined-report-pdf";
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

const ANALYZE_TIMEOUT_MS = 110_000;

export default function ZiweiDeepClient() {
  const lang = useLang();
  const { user } = useAuth();
  const [step, setStep] = useState<'mode' | 'birth' | 'bazi-result' | 'ziwei-result' | 'zonghe-result'>('mode');
  const [birth, setBirth] = useState<BirthState>(initialBirth);
  const [location, setLocation] = useState<BirthLocationValue>(initialLocation);
  const [mode, setMode] = useState<'bazi' | 'ziwei' | 'zonghe' | null>(null);
  const [baziReport, setBaziReport] = useState<string>('');
  const [ziweiReport, setZiweiReport] = useState<string>('');
  const [chartText, setChartText] = useState<string>('');
  const [chartJson, setChartJson] = useState<any>(null);
  const [meta, setMeta] = useState<StreamMeta | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamStatus, setStreamStatus] = useState('');
  const [streamedText, setStreamedText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showChart, setShowChart] = useState(false);
  const [stability, setStability] = useState<StabilityReport | null>(null);

  useEffect(() => {
    if (!user) return;
    const cached = loadCachedBirthProfile(user.id);
    if (!cached) return;

    setBirth({
      year: String(cached.year),
      month: String(cached.month),
      day: String(cached.day),
      hour: String(cached.hour),
      minute: String(cached.minute),
      gender: cached.gender,
    });
    setLocation(cached.location);
  }, [user]);

  const reset = () => {
    setStep('mode');
    setMode(null);
    setBaziReport('');
    setZiweiReport('');
    setChartText('');
    setChartJson(null);
    setMeta(null);
    setStreamStatus('');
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
      if (eventName === 'status') {
        setStreamStatus(String(parsed.message || ''));
        return;
      }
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
    if (user) {
      saveCachedBirthProfile(user.id, {
        year: Number(birth.year),
        month: Number(birth.month),
        day: Number(birth.day),
        hour: Number(birth.hour),
        minute: Number(birth.minute),
        gender: birth.gender,
        location,
      });
    }
    setError(null);
    setMeta(null);
    setChartText('');
    setChartJson(null);
    setShowChart(false);
    setStreaming(true);
    setStreamStatus(lang === 'en' ? 'Generating the reading...' : lang === 'zh-TW' ? '正在生成解讀…' : '正在生成解读…');
    setStreamedText('');
    setStep(which === 'bazi' ? 'bazi-result' : 'ziwei-result');

    let acc = '';
    const abortController = new AbortController();
    const requestTimeout = setTimeout(() => abortController.abort(), ANALYZE_TIMEOUT_MS);
    try {
      const res = await fetch('/api/ziwei-skill/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          mode: which,
          language: lang,
          birth: birthPayload(),
        }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({ error: '请求失败' }));
        setError(e.error || '请求失败');
        return;
      }
      acc = await consumeAnalyzeStream(res);
    } catch (e) {
      const timedOut = e instanceof Error && e.name === 'AbortError';
      setError(timedOut ? 'AI 生成超时，请重试' : e instanceof Error ? e.message : '响应解析失败');
    } finally {
      clearTimeout(requestTimeout);
      setStreaming(false);
      setStreamStatus('');
    }
    if (which === 'bazi') {
      setBaziReport(acc);
    } else {
      setZiweiReport(acc);
    }
  };

  // 综合印证流程: 先 bazi → 再 ziwei → 生成综合报告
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
    setStreamStatus(lang === 'en' ? 'Generating the reading...' : lang === 'zh-TW' ? '正在生成解讀…' : '正在生成解读…');
    setStreamedText('');
    setStep('zonghe-result');

    const abortController = new AbortController();
    const requestTimeout = setTimeout(() => abortController.abort(), ANALYZE_TIMEOUT_MS);
    try {
      const res = await fetch('/api/ziwei-skill/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: abortController.signal,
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
        return;
      }
      await consumeAnalyzeStream(res);
    } catch (e) {
      const timedOut = e instanceof Error && e.name === 'AbortError';
      setError(timedOut ? 'AI 生成超时，请重试' : e instanceof Error ? e.message : '响应解析失败');
    } finally {
      clearTimeout(requestTimeout);
      setStreaming(false);
      setStreamStatus('');
    }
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
          streamStatus={streamStatus}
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
              // 紫微完成 → 直接生成综合报告
              await runZongheLong();
            } else {
              // 单盘完成 → 回首页
              reset();
            }
          }}
          continueLabel={
            mode === 'zonghe' && step === 'bazi-result' ? '生成紫微图形分析' :
            mode === 'zonghe' && step === 'ziwei-result'
              ? lang === 'en' ? 'Generate Ba Zi × Zi Wei Report' : lang === 'zh-TW' ? '生成八字 × 紫微綜合報告' : '生成八字 × 紫微综合报告'
              :
            '完成'
          }
          continueTitle={mode === 'zonghe' && step === 'bazi-result' ? '进入紫微十二宫图形工作台' : undefined}
          continueDescription={mode === 'zonghe' && step === 'bazi-result'
            ? '下一步将生成十二宫命盘、主题模块、六维雷达图与大限时间线，并与本次八字结论交叉印证。'
            : undefined}
        />
      )}

      {/* Step 4: Zonghe Result */}
      {step === 'zonghe-result' && (
        <CombinedReportView
          streamedText={streamedText}
          streamStatus={streamStatus}
          streaming={streaming}
          error={error}
          birth={birth}
          lang={lang}
          onDone={reset}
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
  daXian?: { startAge: number; endAge: number; isCurrent?: boolean; daXianGongName?: string };
  liuNian?: number[];
  liuNianYear?: number;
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
  meta, chartText, chartJson, streamedText, streamStatus, streaming, error, showChart, setShowChart, stability, workbench, onContinue, continueLabel, continueTitle, continueDescription,
}: {
  meta: StreamMeta | null;
  chartText: string;
  chartJson: DeepChartData | null;
  streamedText: string;
  streamStatus: string;
  streaming: boolean;
  error: string | null;
  showChart: boolean;
  setShowChart: (v: boolean) => void;
  stability: StabilityReport | null;
  workbench: boolean;
  onContinue: () => void;
  continueLabel: string;
  continueTitle?: string;
  continueDescription?: string;
}) {
  if (workbench && chartJson?.ziwei?.gongs?.length) {
    return (
      <ZiweiWorkbench
        chart={chartJson}
        chartText={chartText}
        streamedText={streamedText}
        streamStatus={streamStatus}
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
            <p className="text-sm text-muted-foreground">{streamStatus || '正在生成解读…'}</p>
          ) : error ? (
            <p className="text-sm text-muted-foreground">本次解读未生成，请重试。</p>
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

      {continueDescription ? (
        <div className="border border-jade/40 bg-jade/[0.07] px-5 py-5 shadow-[0_0_36px_rgba(45,212,191,0.08)] sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-jade">下一阶段</p>
            <h3 className="mt-2 font-heading text-xl text-foreground">{continueTitle}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{continueDescription}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-foreground/80">
              {['十二宫命盘', '主题模块', '六维雷达', '大限时间线'].map((item) => (
                <span key={item} className="border border-jade/20 bg-background/40 px-2.5 py-1.5">{item}</span>
              ))}
            </div>
          </div>
          <Button
            className="mt-5 min-h-12 w-full shrink-0 px-6 text-base shadow-[0_0_28px_rgba(45,212,191,0.2)] sm:mt-0 sm:w-auto"
            onClick={onContinue}
            disabled={streaming || !!error || !streamedText}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            {continueLabel}
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex justify-end">
          <Button onClick={onContinue} disabled={streaming || !!error || !streamedText}>
            {continueLabel} →
          </Button>
        </div>
      )}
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
  { key: 'overview', label: '命格总览', gongs: ['命宫', '福德宫'], context: '观察命宫主轴、内在动机与三方四正的基本结构。' },
  { key: 'career', label: '事业', gongs: ['官禄宫', '迁移宫'], context: '观察职业承载方式、外部环境与行动空间。' },
  { key: 'wealth', label: '财运', gongs: ['财帛宫', '田宅宫'], context: '观察资源取得、配置方式与长期积累结构。' },
  { key: 'love', label: '感情', gongs: ['夫妻宫', '福德宫'], context: '观察亲密关系、情感需求与相处边界。' },
  { key: 'personality', label: '性格', gongs: ['命宫', '福德宫'], context: '观察外在反应模式与内在价值取向。' },
  { key: 'health', label: '健康', gongs: ['疾厄宫', '父母宫'], context: '仅呈现传统命理中的结构线索，不替代医学判断。' },
  { key: 'partnership', label: '兄弟合伙', gongs: ['兄弟宫', '交友宫'], context: '观察同辈关系、协作方式与资源边界。' },
  { key: 'children', label: '子女', gongs: ['子女宫', '田宅宫'], context: '观察子女宫位及家庭结构中的互动线索。' },
  { key: 'migration', label: '迁移外出', gongs: ['迁移宫', '官禄宫'], context: '观察异地环境、对外发展与事业轴线的联动。' },
  { key: 'network', label: '人际贵人', gongs: ['交友宫', '父母宫'], context: '观察社会关系、支持系统与合作网络。' },
  { key: 'property', label: '田宅', gongs: ['田宅宫', '财帛宫'], context: '观察居所、资产承载与家庭资源结构。' },
  { key: 'wellbeing', label: '福德', gongs: ['福德宫', '命宫'], context: '观察精神需求、恢复方式与长期满足感。' },
  { key: 'parents', label: '父母长辈', gongs: ['父母宫', '疾厄宫'], context: '观察长辈关系、支持模式与责任边界。' },
] as const;

type TopicKey = typeof TOPIC_GONGS[number]['key'];

const PALACE_TOPIC: Record<string, TopicKey> = {
  命宫: 'overview', 官禄宫: 'career', 财帛宫: 'wealth', 夫妻宫: 'love', 疾厄宫: 'health',
  兄弟宫: 'partnership', 子女宫: 'children', 迁移宫: 'migration', 交友宫: 'network',
  田宅宫: 'property', 福德宫: 'wellbeing', 父母宫: 'parents',
};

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

function buildStageNodes(birthYear: number | undefined, gong: ZiweiGongData) {
  if (!gong.daXian) return [];
  const { startAge, endAge } = gong.daXian;
  const ages = gong.liuNian?.length ? gong.liuNian : Array.from({ length: endAge - startAge + 1 }, (_, index) => startAge + index);
  const points = [0, Math.round((ages.length - 1) / 3), Math.round((ages.length - 1) * 2 / 3), ages.length - 1];
  return points.map((point, index) => {
    const age = ages[point];
    return {
      age,
      year: birthYear ? birthYear + age - 1 : null,
      title: ['阶段起点', '阶段前段', '阶段后段', '阶段交接'][index],
      text: index === 0
        ? `进入${gong.gong}大限，主轴星曜为${gongStars(gong)}。`
        : index === 3
          ? `本限末段，下一大限切换前的结构观察点。`
          : `延续${gong.gong}大限主轴；具体事件需结合流年盘与现实条件。`,
    };
  });
}

interface ReadingSection {
  id: string;
  title: string;
  body: string;
}

function cleanReadingText(text: string) {
  return text.replace(/\*\*/g, '').replace(/^>\s?/gm, '').trim();
}

function parseReadingSections(text: string): ReadingSection[] {
  const lines = text.split(/\r?\n/);
  const sections: ReadingSection[] = [];
  let title = '解读总览';
  let body: string[] = [];
  const flush = () => {
    const content = cleanReadingText(body.join('\n'));
    if (content) sections.push({ id: `section-${sections.length}`, title: cleanReadingText(title), body: content });
    body = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const heading = trimmed.match(/^(?:#{1,4}\s+|【)(.+?)(?:】)?$/)
      || trimmed.match(/^(\d+(?:\.\d+)*[.、]\s*.+)$/);
    if (heading) {
      flush();
      title = heading[1].replace(/^\d+(?:\.\d+)*[.、]\s*/, '').trim();
    } else {
      body.push(line);
    }
  }
  flush();
  return sections.length ? sections : text.trim() ? [{ id: 'section-0', title: '解读总览', body: cleanReadingText(text) }] : [];
}

function CombinedReportView({
  streamedText,
  streamStatus,
  streaming,
  error,
  birth,
  lang,
  onDone,
}: {
  streamedText: string;
  streamStatus: string;
  streaming: boolean;
  error: string | null;
  birth: BirthState;
  lang: ReturnType<typeof useLang>;
  onDone: () => void;
}) {
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfPreparing, setPdfPreparing] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [pdfRetry, setPdfRetry] = useState(0);
  const sections = useMemo(() => parseReadingSections(streamedText), [streamedText]);
  const copy = useMemo(() => lang === 'en' ? {
    generating: 'Generating the Ba Zi × Zi Wei report',
    checking: 'Cross-checking the two chart readings...',
    back: 'Back',
    completed: 'Cross-validation complete',
    title: 'Ba Zi × Zi Wei Integrated Report',
    ready: 'Formatted as a formal report and ready to download as PDF.',
    downloading: 'Generating PDF...',
    download: 'Download PDF Report',
    retry: 'Generate PDF Again',
    pdfError: 'PDF generation failed. Please try again.',
    brand: 'MINGLI · INTEGRATED CHART READING',
    subtitle: 'A cross-reading of the Ba Zi structure and Zi Wei palaces, highlighting shared themes, timing signals, and differences.',
    birthDate: 'Birth date',
    birthTime: 'Birth time',
    gender: 'Gender',
    generated: 'Generated',
    male: 'Male',
    female: 'Female',
    footer: 'mingli.dev · AI Fortune Teller',
    disclaimer: 'For cultural research and entertainment only',
    done: 'Done',
    subject: 'Ba Zi and Zi Wei cross-validated reading',
  } : lang === 'zh-TW' ? {
    generating: '正在生成八字 × 紫微綜合報告',
    checking: '正在交叉核對兩套命盤結論…',
    back: '返回',
    completed: '綜合印證已完成',
    title: '八字 × 紫微綜合報告',
    ready: '已按正式報告版式整理，可直接下載 PDF。',
    downloading: '正在生成 PDF…',
    download: '下載 PDF 報告',
    retry: '重新生成 PDF',
    pdfError: 'PDF 生成失敗，請稍後重試',
    brand: 'MINGLI · 命理綜合印證',
    subtitle: '以八字命局與紫微十二宮交叉核對，歸納共同主軸、階段信號與差異邊界。',
    birthDate: '出生日期',
    birthTime: '出生時間',
    gender: '性別',
    generated: '生成日期',
    male: '男',
    female: '女',
    footer: 'mingli.dev · 專業 AI 解讀師',
    disclaimer: '僅供文化研究與娛樂參考',
    done: '完成',
    subject: '八字與紫微斗數綜合印證',
  } : {
    generating: '正在生成八字 × 紫微综合报告',
    checking: '正在交叉核对两套命盘结论…',
    back: '返回',
    completed: '综合印证已完成',
    title: '八字 × 紫微综合报告',
    ready: '已按正式报告版式整理，可直接下载 PDF。',
    downloading: '正在生成 PDF…',
    download: '下载 PDF 报告',
    retry: '重新生成 PDF',
    pdfError: 'PDF 生成失败，请稍后重试',
    brand: 'MINGLI · 命理综合印证',
    subtitle: '以八字命局与紫微十二宫交叉核对，归纳共同主轴、阶段信号与差异边界。',
    birthDate: '出生日期',
    birthTime: '出生时间',
    gender: '性别',
    generated: '生成日期',
    male: '男',
    female: '女',
    footer: 'mingli.dev · 专业 AI 解读师',
    disclaimer: '仅供文化研究与娱乐参考',
    done: '完成',
    subject: '八字与紫微斗数综合印证',
  }, [lang]);
  const generatedDate = useMemo(() => new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : lang === 'zh-TW' ? 'zh-TW' : 'zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date()), [lang]);
  const pdfFilename = useMemo(
    () => `mingli-bazi-ziwei-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    [],
  );
  const pdfInput = useMemo<CombinedReportPdfInput>(() => ({
    lang,
    title: copy.title,
    subtitle: copy.subtitle,
    brand: copy.brand,
    subject: copy.subject,
    footer: copy.footer,
    disclaimer: copy.disclaimer,
    filename: pdfFilename,
    details: [
      { label: copy.birthDate, value: `${birth.year}.${birth.month}.${birth.day}` },
      { label: copy.birthTime, value: `${String(birth.hour).padStart(2, '0')}:${String(birth.minute).padStart(2, '0')}` },
      { label: copy.gender, value: birth.gender === 'male' ? copy.male : copy.female },
      { label: copy.generated, value: generatedDate },
    ],
    sections,
  }), [birth, copy, generatedDate, lang, pdfFilename, sections]);

  useEffect(() => {
    if (streaming || !streamedText.trim()) return;

    let active = true;
    let objectUrl = '';
    setPdfPreparing(true);
    setDownloadError('');
    setPdfUrl('');

    createCombinedReportPdfBlob(pdfInput)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      })
      .catch((pdfError) => {
        console.error('PDF generation failed', pdfError);
        if (active) setDownloadError(copy.pdfError);
      })
      .finally(() => {
        if (active) setPdfPreparing(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [copy.pdfError, pdfInput, pdfRetry, streamedText, streaming]);

  if (streaming || (!streamedText && !error)) {
    return (
      <div className="border border-jade/30 bg-jade/[0.05] px-6 py-12 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-jade" />
        <h2 className="mt-5 font-heading text-xl">{copy.generating}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{streamStatus || copy.checking}</p>
      </div>
    );
  }

  if (error && !streamedText) {
    return (
      <div className="border border-red-500/30 bg-red-500/[0.05] px-6 py-10 text-center">
        <p className="text-sm text-red-500">{error}</p>
        <Button className="mt-5" variant="outline" onClick={onDone}>{copy.back}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 border border-jade/30 bg-jade/[0.05] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-jade">{copy.completed}</p>
          <h2 className="mt-1 font-heading text-xl">{copy.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{pdfPreparing ? copy.downloading : copy.ready}</p>
        </div>
        {pdfUrl ? (
          <a
            className={buttonVariants({ className: 'min-h-11 px-5' })}
            href={pdfUrl}
            download={pdfFilename}
          >
            <Download className="mr-2 h-4 w-4" />
            {copy.download}
          </a>
        ) : (
          <Button
            className="min-h-11 px-5"
            onClick={() => setPdfRetry((value) => value + 1)}
            disabled={pdfPreparing || !downloadError}
          >
            {pdfPreparing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {pdfPreparing ? copy.downloading : downloadError ? copy.retry : copy.download}
          </Button>
        )}
      </div>

      <div className="overflow-x-auto bg-[#171916] p-2 sm:p-5">
        <article
          className="mx-auto min-h-[1120px] w-full max-w-[820px] bg-[#f7f4ed] px-7 py-10 text-[#24231f] shadow-[0_24px_70px_rgba(0,0,0,.28)] sm:px-12 sm:py-14"
        >
          <header className="border-b border-[#b9ad91] pb-8">
            <div className="flex items-start justify-between gap-8">
              <div>
                <p className="text-xs text-[#8a3a32]">{copy.brand}</p>
                <h1 className="mt-4 font-heading text-3xl text-[#1e1d1a]">{copy.title}</h1>
                <p className="mt-3 text-sm leading-6 text-[#686158]">{copy.subtitle}</p>
              </div>
              <MingliSealMark className="h-12 w-12" />
            </div>
            <div className="mt-7 grid grid-cols-2 gap-x-8 gap-y-3 border-t border-[#d8cfbc] pt-5 text-xs text-[#5f594f] sm:grid-cols-4">
              <div><span className="block text-[#948b7d]">{copy.birthDate}</span><b className="mt-1 block font-medium">{birth.year}.{birth.month}.{birth.day}</b></div>
              <div><span className="block text-[#948b7d]">{copy.birthTime}</span><b className="mt-1 block font-medium">{String(birth.hour).padStart(2, '0')}:{String(birth.minute).padStart(2, '0')}</b></div>
              <div><span className="block text-[#948b7d]">{copy.gender}</span><b className="mt-1 block font-medium">{birth.gender === 'male' ? copy.male : copy.female}</b></div>
              <div><span className="block text-[#948b7d]">{copy.generated}</span><b className="mt-1 block font-medium">{generatedDate}</b></div>
            </div>
          </header>

          <main className="py-4">
            {sections.map((section, index) => (
              <section key={section.id} className="break-inside-avoid border-b border-[#d8cfbc] py-7 last:border-b-0">
                <div className="flex items-start gap-4">
                  <span className="mt-1 text-xs text-[#9f4138]">{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-xl text-[#27241f]">{section.title}</h2>
                    <div className="mt-4 whitespace-pre-wrap text-[14px] leading-7 text-[#4e4941]">{section.body}</div>
                  </div>
                </div>
              </section>
            ))}
          </main>

          <footer className="mt-8 border-t border-[#b9ad91] pt-5 text-[10px] leading-5 text-[#81796d]">
            <div className="flex items-center justify-between gap-4">
              <span>{copy.footer}</span>
              <span>{copy.disclaimer}</span>
            </div>
          </footer>
        </article>
      </div>

      {downloadError && <p className="text-sm text-red-500">{downloadError}</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end">
        <Button variant="outline" onClick={onDone}>{copy.done}</Button>
      </div>
    </div>
  );
}

function ZiweiWorkbench({
  chart,
  chartText,
  streamedText,
  streamStatus,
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
  streamStatus: string;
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
  const [topic, setTopic] = useState<TopicKey>('overview');
  const [selectedPalaceName, setSelectedPalaceName] = useState('命宫');
  const [selectedRange, setSelectedRange] = useState(currentRange);
  const readingSections = useMemo(() => parseReadingSections(streamedText), [streamedText]);
  const [activeReadingSection, setActiveReadingSection] = useState('section-0');
  useEffect(() => {
    if (readingSections.length && !readingSections.some((section) => section.id === activeReadingSection)) {
      setActiveReadingSection(readingSections[0].id);
    }
  }, [activeReadingSection, readingSections]);
  const topicConfig = TOPIC_GONGS.find((item) => item.key === topic) || TOPIC_GONGS[0];
  const mingGong = gongs.find((gong) => gong.gong === '命宫');
  const selectedPalace = gongs.find((gong) => gong.gong === selectedPalaceName) || mingGong;
  const topicGongs = topicConfig.gongs.map((name) => gongs.find((gong) => gong.gong === name)).filter((gong): gong is ZiweiGongData => Boolean(gong));
  const focusGong = topicGongs.find((gong) => gong.gong === selectedPalace?.gong) || topicGongs[0] || selectedPalace;
  const relatedGong = topicGongs.find((gong) => gong.gong !== focusGong?.gong);
  const topicSiHua = topicGongs.flatMap((gong) => (gong.sihua || []).map((item) => `${gong.gong.replace('宫', '')} · ${item.star}${item.hua}`));
  const selectedDaXianGong = gongs.find((gong) => gong.daXian && `${gong.daXian.startAge}-${gong.daXian.endAge}` === selectedRange);
  const profile = getMainProfile(focusGong);
  const stageNodes = selectedDaXianGong ? buildStageNodes(chart.inputBirthInfo?.year, selectedDaXianGong) : [];
  const activeSection = readingSections.find((section) => section.id === activeReadingSection) || readingSections[0];
  const relatedReadingSection = readingSections.find((section) => section.title.includes(topicConfig.label.replace('总览', '')));

  const selectTopic = (key: TopicKey) => {
    const nextTopic = TOPIC_GONGS.find((item) => item.key === key) || TOPIC_GONGS[0];
    setTopic(key);
    setSelectedPalaceName(nextTopic.gongs[0]);
  };

  const selectPalace = (gong: ZiweiGongData) => {
    setSelectedPalaceName(gong.gong);
    setTopic(PALACE_TOPIC[gong.gong] || 'overview');
  };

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

      <div className="grid min-h-[calc(100vh-8rem)] min-w-0 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(520px,39vw)_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-[#1d2a26] bg-[#0b0f0d] p-4 md:p-6 xl:border-b-0 xl:border-r">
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
              const topicActive = (topicConfig.gongs as readonly string[]).includes(gong.gong);
              const palaceActive = selectedPalace?.gong === gong.gong;
              const daXianActive = selectedRange && range === selectedRange;
              return (
                <button
                  key={`${gong.gong}-${gong.dizhi}`}
                  type="button"
                  style={{ gridColumn: position.column, gridRow: position.row }}
                  onClick={() => selectPalace(gong)}
                  className={`relative overflow-hidden border-b border-r border-[#2b3934] p-2 text-left transition-colors sm:p-3 ${palaceActive ? 'bg-[#143028] ring-1 ring-inset ring-[#57c6b5] shadow-[inset_0_0_0_1px_rgba(71,173,158,.55),0_0_28px_rgba(55,183,162,.12)]' : topicActive ? 'bg-[#11211c]' : 'bg-[#0c120f] hover:bg-[#101915]'} ${daXianActive ? 'after:absolute after:inset-x-2 after:top-0 after:h-px after:bg-[#d5b668]' : ''}`}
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
                  {palaceActive && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#57c6b5] shadow-[0_0_8px_rgba(87,198,181,.8)]" />}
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

          {selectedPalace && (
            <div className="mt-3 grid gap-3 border border-[#27352f] bg-[#0d1310] p-3 text-xs sm:grid-cols-[88px_1fr]">
              <div>
                <span className="text-[10px] text-[#71817a]">{selectedPalace.tiangan}{selectedPalace.dizhi}</span>
                <strong className="mt-1 block font-heading text-sm text-[#e8e3d8]">{selectedPalace.gong}</strong>
              </div>
              <div className="grid gap-2 text-[#8b9690] sm:grid-cols-2">
                <p><span className="text-[#b69a59]">主星</span>　{selectedPalace.mainStars?.join(' · ') || '空宫'}</p>
                <p><span className="text-[#b69a59]">辅曜</span>　{selectedPalace.auxStars?.join(' · ') || '未标'}</p>
                {!!selectedPalace.sihua?.length && <p className="sm:col-span-2"><span className="text-[#d56a5f]">四化</span>　{selectedPalace.sihua.map((item) => `${item.star}${item.hua}`).join(' · ')}</p>}
              </div>
            </div>
          )}

          <div className="mt-5 border-t border-[#1d2a26] pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#8b9690]">时间层 · 选择后右侧解读与盘面同步联动</span>
              {selectedDaXianGong && <span className="text-[#37b7a2]">{selectedDaXianGong.gong}</span>}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button type="button" onClick={() => setSelectedRange('')} className={`min-w-[82px] border px-3 py-2 text-left text-xs ${!selectedRange ? 'border-[#46a596] bg-[#11251f] text-[#37b7a2]' : 'border-[#27352f] text-[#8b9690] hover:border-[#40574f]'}`}>
                <span>时间层</span><b className="mt-1 block font-heading text-sm text-[#e8e3d8]">本命</b>
              </button>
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
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setPanel('analysis')} className={`rounded-[4px] border px-4 py-2 text-sm ${panel === 'analysis' ? 'border-[#42534d] bg-[#141d19] text-[#e8e3d8]' : 'border-transparent text-[#8b9690]'}`}>命盘分析</button>
              <button type="button" onClick={() => setPanel('reading')} className={`flex items-center gap-2 rounded-[4px] border px-4 py-2 text-sm ${panel === 'reading' ? 'border-[#42534d] bg-[#141d19] text-[#e8e3d8]' : 'border-transparent text-[#8b9690]'}`}><MessageSquareText className="h-4 w-4" />AI 解读</button>
              {streaming && <span className="ml-auto flex items-center gap-2 text-xs text-[#37b7a2]"><Loader2 className="h-3.5 w-3.5 animate-spin" />{streamStatus || '正在生成解读…'}</span>}
            </div>
          </div>

          {panel === 'analysis' ? (
            <>
              <div className="mx-5 mt-5 flex gap-6 overflow-x-auto border-y border-[#1d2a26] py-3 md:mx-8 xl:mx-12">
                {TOPIC_GONGS.map((item) => (
                  <button key={item.key} type="button" onClick={() => selectTopic(item.key)} className={`relative whitespace-nowrap py-1 text-sm ${topic === item.key ? 'text-[#e8e3d8] after:absolute after:-bottom-3 after:left-0 after:right-0 after:h-0.5 after:bg-[#37b7a2]' : 'text-[#7d8882] hover:text-[#b6bdb8]'}`}>{item.label}</button>
                ))}
              </div>

              <div className="px-5 pb-12 md:px-8 xl:px-12">
                <div className="grid gap-8 border-b border-[#1d2a26] py-9 xl:grid-cols-[1.05fr_.95fr] xl:gap-10">
                  <div>
                    <p className="text-[11px] uppercase tracking-[.12em] text-[#37b7a2]">{focusGong?.gong || '命宫'}主轴 · {gongStars(focusGong)}</p>
                    <h1 className="mt-3 font-heading text-[36px] leading-[1.14] text-[#e8e3d8] md:text-[42px]">{profile.title[0]}，<br />{profile.title[1]}</h1>
                    <p className="mt-4 max-w-xl text-[15px] leading-8 text-[#a8afa9]">
                      {profile.summary} {topicConfig.context} 本页结构描述只整理算法盘面，不替代 AI 深度判断。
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
                  <InsightPanel icon={<CircleDot className="h-4 w-4" />} title="主宫结构" text={`${focusGong?.gong || '未标'}：${gongStars(focusGong)}`} />
                  <InsightPanel icon={<Compass className="h-4 w-4" />} title="关联宫位" text={relatedGong ? `${relatedGong.gong}：${gongStars(relatedGong)}` : '当前专题以单宫结构为主'} />
                  <InsightPanel icon={<Layers3 className="h-4 w-4" />} title="四化线索" text={topicSiHua.length ? topicSiHua.join('；') : '相关宫位未见本命四化直接落点'} />
                </div>

                <div className="border-t border-[#1d2a26] pt-7">
                  <div className="flex items-end justify-between gap-4">
                    <div><p className="text-[10px] uppercase tracking-[.18em] text-[#37b7a2]">Traceable Reading</p><h2 className="mt-2 font-heading text-2xl text-[#e8e3d8]">命盘依据</h2></div>
                    <span className="hidden text-xs text-[#8b9690] sm:block">展开查看完整算法排盘文本</span>
                  </div>
                  <div className="mt-4 border-t border-[#26362f]">
                    <EvidenceRow title="当前主宫" text={`${focusGong?.tiangan || ''}${focusGong?.dizhi || ''} · ${focusGong?.gong || '未标'} · ${gongStars(focusGong)}`} />
                    <EvidenceRow title="关联宫位" text={relatedGong ? `${relatedGong.tiangan}${relatedGong.dizhi} · ${relatedGong.gong} · ${gongStars(relatedGong)}` : '当前专题未配置第二关联宫位'} />
                    <EvidenceRow title="四化与大限" text={`${topicSiHua.join('；') || '相关宫位无本命四化直接落点'}${selectedDaXianGong ? `；当前查看 ${selectedRange} 岁 ${selectedDaXianGong.gong}大限` : '；当前查看本命层'}`} />
                    <button type="button" onClick={() => setShowChart(!showChart)} className="flex w-full items-center gap-4 border-b border-[#26362f] px-2 py-4 text-left text-sm">
                      <span className="w-32 font-heading text-[#e8e3d8]">完整排盘</span><span className="flex-1 text-[#8d9993]">八字、紫微十二宫、大限与流年原始数据</span><ChevronDown className={`h-4 w-4 text-[#37b7a2] transition-transform ${showChart ? 'rotate-180' : ''}`} />
                    </button>
                    {showChart && <pre className="max-h-[420px] overflow-auto border-b border-[#26362f] bg-[#0d1310] p-4 text-xs leading-6 text-[#8d9993] whitespace-pre-wrap">{chartText}</pre>}
                  </div>
                  {relatedReadingSection && (
                    <button type="button" onClick={() => { setActiveReadingSection(relatedReadingSection.id); setPanel('reading'); }} className="mt-4 flex w-full items-center gap-3 border border-[#2f4b42] bg-[#0d1713] px-4 py-3 text-left text-sm text-[#a8b4ae] transition-colors hover:bg-[#11211c]">
                      <BookOpenText className="h-4 w-4 text-[#37b7a2]" />
                      <span>AI 报告中已有「{relatedReadingSection.title}」章节</span>
                      <ChevronRight className="ml-auto h-4 w-4 text-[#5f6c66]" />
                    </button>
                  )}
                </div>

                {!!stageNodes.length && (
                  <section className="border-t border-[#1d2a26] py-8">
                    <p className="text-[10px] uppercase tracking-[.18em] text-[#37b7a2]">{selectedRange} 岁 · {selectedDaXianGong?.gong}大限</p>
                    <h2 className="mt-2 font-heading text-2xl text-[#e8e3d8]">阶段时间线</h2>
                    <div className="mt-7 grid border-l border-[#36534a] sm:grid-cols-2 xl:grid-cols-4">
                      {stageNodes.map((node) => (
                        <div key={`${node.age}-${node.title}`} className="relative px-5 pb-6 before:absolute before:-left-[5px] before:top-0 before:h-2 before:w-2 before:rounded-full before:border-2 before:border-[#37b7a2] before:bg-[#090b0a] xl:pb-0">
                          <span className="text-xs text-[#37b7a2]">{node.age} 虚岁{node.year ? ` · 约 ${node.year}` : ''}</span>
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
              <div className="min-h-[420px] py-6">
                {readingSections.length ? (
                  <div className="grid gap-6 lg:grid-cols-[190px_minmax(0,1fr)]">
                    <nav className="flex gap-2 overflow-x-auto border-b border-[#26362f] pb-3 lg:block lg:space-y-1 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4" aria-label="AI 解读章节">
                      {readingSections.map((section, index) => (
                        <button key={section.id} type="button" onClick={() => setActiveReadingSection(section.id)} className={`min-w-[150px] border px-3 py-2 text-left text-xs transition-colors lg:block lg:w-full lg:min-w-0 ${activeSection?.id === section.id ? 'border-[#39645a] bg-[#11211c] text-[#e8e3d8]' : 'border-transparent text-[#7f8b85] hover:bg-[#0e1512] hover:text-[#b8c0bb]'}`}>
                          <span className="mr-2 text-[10px] text-[#37b7a2]">{String(index + 1).padStart(2, '0')}</span>{section.title}
                        </button>
                      ))}
                    </nav>
                    <article className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[.18em] text-[#37b7a2]">AI Reading / Section</p>
                      <h3 className="mt-2 font-heading text-2xl text-[#e8e3d8]">{activeSection?.title}</h3>
                      <div className="mt-5 whitespace-pre-wrap text-sm leading-8 text-[#d1d5cf]">{activeSection?.body}</div>
                    </article>
                  </div>
                ) : (
                  <p className="text-sm text-[#8b9690]">{streaming ? streamStatus || '正在生成解读…' : error ? '本次解读未生成，请重试。' : '准备中…'}</p>
                )}
              </div>
              {stability && !streaming && <StabilityCard stability={stability} />}
            </div>
          )}

          {error && <p className="mx-5 mb-4 text-sm text-[#d56a5f] lg:mx-8">{error}</p>}
          <div className="flex flex-col-reverse gap-3 border-t border-[#1d2a26] px-5 py-4 sm:flex-row sm:items-center sm:justify-between lg:px-8 xl:px-12">
            <Button className="w-full sm:w-auto" variant="outline" onClick={() => setPanel(panel === 'analysis' ? 'reading' : 'analysis')}>
              {panel === 'analysis' ? '查看 AI 解读' : '返回命盘分析'}
            </Button>
            <Button className="min-h-11 w-full px-5 text-sm sm:w-auto" onClick={onContinue} disabled={streaming || !!error || !streamedText}>
              <Sparkles className="mr-1 h-4 w-4" />
              {continueLabel}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </section>
      </div>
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
