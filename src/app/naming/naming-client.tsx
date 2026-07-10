"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useLang, t } from "@/lib/i18n";

interface Wuge {
  tianGe: number; renGe: number; diGe: number; waiGe: number; zongGe: number;
  tianEl: string; renEl: string; diEl: string; sancai: string;
}

interface Candidate {
  name: string;
  pinyin: string;
  meaning: string;
  wuge: Wuge;
  useCase: string;
  score: number;
}

interface NamingBirthInfo {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  trueSolarTime?: boolean;
  longitude?: number | null;
  standardMeridian?: number;
}

interface NamingSolarTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

interface NamingTimeAdjustment {
  enabled: boolean;
  longitude?: number;
  standardMeridian: number;
  equationOfTimeMinutes: number;
  longitudeCorrectionMinutes: number;
  totalCorrectionMinutes: number;
  dayOffset: number;
}

const CITY_PRESETS = [
  { label: "北京 Beijing", longitude: 116.4 },
  { label: "上海 Shanghai", longitude: 121.47 },
  { label: "广州 Guangzhou", longitude: 113.26 },
  { label: "深圳 Shenzhen", longitude: 114.06 },
  { label: "成都 Chengdu", longitude: 104.07 },
  { label: "重庆 Chongqing", longitude: 106.55 },
  { label: "西安 Xi'an", longitude: 108.94 },
  { label: "杭州 Hangzhou", longitude: 120.16 },
  { label: "南京 Nanjing", longitude: 118.8 },
  { label: "武汉 Wuhan", longitude: 114.31 },
  { label: "香港 Hong Kong", longitude: 114.17 },
  { label: "台北 Taipei", longitude: 121.56 },
  { label: "新加坡 Singapore", longitude: 103.85 },
];

function formatTime(hour: number, minute: number) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function formatUseCaseLabel(useCase: string, lang: ReturnType<typeof useLang>) {
  if (useCase === "男孩更佳") return t(lang, "page.naming.maleUseCase");
  if (useCase === "女孩更佳") return t(lang, "page.naming.femaleUseCase");
  return useCase;
}

export function NamingClient() {
  const lang = useLang();
  const [surname, setSurname] = useState('');
  const [yearStr, setYearStr] = useState("2024");
  const [monthStr, setMonthStr] = useState("6");
  const [dayStr, setDayStr] = useState("1");
  const [hourStr, setHourStr] = useState("12");
  const [minuteStr, setMinuteStr] = useState("0");
  const [trueSolarTime, setTrueSolarTime] = useState(false);
  const [longitudeStr, setLongitudeStr] = useState("116.4");
  const [cityPreset, setCityPreset] = useState("116.4");
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    candidates: Candidate[];
    dayMaster: string;
    useGod: string;
    dayMasterElement: string;
    readingId: string;
    birthInfo: NamingBirthInfo;
    inputSolar?: NamingSolarTime;
    solar?: NamingSolarTime;
    timeAdjustment?: NamingTimeAdjustment;
  } | null>(null);
  const [interpretation, setInterpretation] = useState('');
  const [interpretLoading, setInterpretLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggest() {
    setError(null);
    if (!surname.trim()) {
      setError(lang === "en" ? "Please enter the surname" : '请输入姓氏');
      return;
    }
    // 解析 + 校验 (允许空,提交时校验)
    if (yearStr === "" || monthStr === "" || dayStr === "" || hourStr === "" || minuteStr === "") {
      setError(lang === "en" ? "Please fill in full birth date and time" : "请输入完整出生年月日时分");
      return;
    }
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    const hour = Number(hourStr);
    const minute = Number(minuteStr);
    const longitude = Number(longitudeStr);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      setError(lang === "en" ? "Year should be 1900-2100" : "年份须在 1900-2100 之间");
      return;
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      setError(lang === "en" ? "Month should be 1-12" : "月份须在 1-12 之间");
      return;
    }
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      setError(lang === "en" ? "Day should be 1-31" : "日期须在 1-31 之间");
      return;
    }
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      setError(lang === "en" ? "Hour should be 0-23" : "小时须在 0-23 之间");
      return;
    }
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
      setError(lang === "en" ? "Minute should be 0-59" : "分钟须在 0-59 之间");
      return;
    }
    if (trueSolarTime && (longitudeStr === "" || Number.isNaN(longitude) || longitude < -180 || longitude > 180)) {
      setError(lang === "en" ? "Longitude should be -180 to 180" : "经度须在 -180 到 180 之间");
      return;
    }
    setLoading(true);
    setResult(null);
    setInterpretation('');
    try {
      const r = await fetch('/api/naming/suggest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          surname: surname.trim(),
          year, month, day, hour, minute,
          gender,
          question: question.trim(),
          trueSolarTime,
          longitude: trueSolarTime ? longitude : undefined,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || (lang === "en" ? "Failed to suggest names" : '起名失败'));
      setResult({
        candidates: data.candidates,
        dayMaster: data.dayMaster,
        useGod: data.useGod,
        dayMasterElement: data.dayMasterElement,
        readingId: data.readingId,
        birthInfo: data.birthInfo,
        inputSolar: data.inputSolar,
        solar: data.solar,
        timeAdjustment: data.timeAdjustment,
      });
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  async function interpret() {
    if (!result) return;
    // 解析 (suggest 已校验过,但 interpret 单独被调用时仍需检查)
    if (yearStr === "" || monthStr === "" || dayStr === "") return;
    setInterpretLoading(true);
    setError(null);
    try {
      const r = await fetch('/api/naming/interpret', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          language: lang,
          question: question.trim() || (lang === "en" ? "Please review these 3 candidate names" : '请点评这 3 个候选名字'),
          surname: surname.trim(),
          birthInfo: result.birthInfo,
          inputSolar: result.inputSolar,
          solar: result.solar,
          timeAdjustment: result.timeAdjustment,
          dayMaster: result.dayMaster,
          useGod: result.useGod,
          candidates: result.candidates,
          readingId: result.readingId,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || (lang === "en" ? "Failed to interpret" : '解读失败'));
      }
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let acc = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split('\n\n')) {
          if (!line.startsWith('event: ')) continue;
          const eventType = line.slice(7, line.indexOf('\n'));
          const dataLine = line.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine.slice(6));
          if (eventType === 'chunk') {
            acc += payload.chunk;
            setInterpretation(acc);
          } else if (eventType === 'done') {
            setInterpretation(payload.full || acc);
          } else if (eventType === 'error') {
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

  const ELEMENT_COLOR: Record<string, string> = {
    '木': '#22c55e', '火': '#ef4444', '土': '#eab308', '金': '#f59e0b', '水': '#3b82f6',
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="font-heading text-4xl font-semibold mb-2">{t(lang, "page.naming.title")}</h1>
        <p className="text-muted-foreground text-sm">
          {t(lang, "page.naming.subtitle")}
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6 space-y-4">
          <div>
            <Label htmlFor="surname" className="text-xs mb-1 block">{t(lang, "page.naming.surnameLabel")}</Label>
            <Input
              id="surname"
              placeholder={t(lang, "page.naming.surnamePh")}
              value={surname}
              onChange={(e) => setSurname(e.target.value)}
              maxLength={4}
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <Label className="text-xs mb-1 block">{t(lang, "form.year")}</Label>
              <Input type="number" value={yearStr} min={1900} max={2100}
                onChange={(e) => setYearStr(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">{t(lang, "form.month")}</Label>
              <Input type="number" value={monthStr} min={1} max={12}
                onChange={(e) => setMonthStr(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">{t(lang, "form.day")}</Label>
              <Input type="number" value={dayStr} min={1} max={31}
                onChange={(e) => setDayStr(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">{t(lang, "form.gender")}</Label>
              <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm">
                <option value="male">{t(lang, "form.male")}</option>
                <option value="female">{t(lang, "form.female")}</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="naming-hour" className="text-xs mb-1 block">
                {lang === "en" ? "Birth hour (0-23)" : "出生小时 (0-23)"}
              </Label>
              <Input
                id="naming-hour"
                type="number"
                value={hourStr}
                min={0}
                max={23}
                onChange={(e) => setHourStr(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="naming-minute" className="text-xs mb-1 block">
                {lang === "en" ? "Minute" : "分钟"}
              </Label>
              <Input
                id="naming-minute"
                type="number"
                value={minuteStr}
                min={0}
                max={59}
                onChange={(e) => setMinuteStr(e.target.value)}
              />
            </div>
          </div>
          <div className="rounded-md border border-border/50 bg-muted/20 p-3 space-y-3">
            <label htmlFor="naming-true-solar-time" className="flex items-center gap-2 text-sm">
              <input
                id="naming-true-solar-time"
                type="checkbox"
                checked={trueSolarTime}
                onChange={(e) => setTrueSolarTime(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              <span>{lang === "en" ? "Use true solar time for naming" : "起名采用真太阳时校正"}</span>
            </label>
            {trueSolarTime && (
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label htmlFor="naming-birth-city" className="text-xs mb-1 block">
                    {lang === "en" ? "Birth city preset" : "出生城市预设"}
                  </Label>
                  <select
                    id="naming-birth-city"
                    value={cityPreset}
                    onChange={(e) => {
                      setCityPreset(e.target.value);
                      if (e.target.value !== "custom") setLongitudeStr(e.target.value);
                    }}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                  >
                    {CITY_PRESETS.map((city) => (
                      <option key={city.label} value={String(city.longitude)}>{city.label}</option>
                    ))}
                    <option value="custom">{lang === "en" ? "Custom longitude" : "手动填写经度"}</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="naming-longitude" className="text-xs mb-1 block">
                    {t(lang, "form.longitude")}
                  </Label>
                  <Input
                    id="naming-longitude"
                    type="number"
                    value={longitudeStr}
                    min={-180}
                    max={180}
                    step="0.01"
                    onChange={(e) => {
                      setLongitudeStr(e.target.value);
                      setCityPreset("custom");
                    }}
                  />
                </div>
              </div>
            )}
          </div>
          <div>
            <Label className="text-xs mb-1 block">{t(lang, "form.question")}</Label>
            <Input placeholder={t(lang, "page.naming.qPlaceholder")}
              value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} />
          </div>
          <Button onClick={suggest} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
            {loading ? t(lang, 'common.loading') : t(lang, 'page.naming.suggestBtn')}
          </Button>
          {error && <div className="text-sm text-destructive">{error}</div>}
        </CardContent>
      </Card>

      {result && (
        <>
          {/* 用神提示 */}
          <Card className="mb-4 bg-gradient-to-r from-brand/10 to-brand/5 border-brand/30">
            <CardContent className="pt-4 pb-4">
              {result.timeAdjustment?.enabled && result.inputSolar && result.solar && (
                <div className="mb-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                  <div>
                    {lang === "en" ? "True solar time" : "真太阳时"}:
                    {" "}
                    {result.inputSolar.year}-{result.inputSolar.month}-{result.inputSolar.day}
                    {" "}
                    {formatTime(result.inputSolar.hour, result.inputSolar.minute)}
                    {" → "}
                    {result.solar.year}-{result.solar.month}-{result.solar.day}
                    {" "}
                    {formatTime(result.solar.hour, result.solar.minute)}
                  </div>
                  <div className="mt-1 text-amber-100/70">
                    {lang === "en" ? "Longitude correction" : "经度校正"} {result.timeAdjustment.longitudeCorrectionMinutes} min ·
                    {" "}
                    {lang === "en" ? "Equation of time" : "均时差"} {result.timeAdjustment.equationOfTimeMinutes} min ·
                    {" "}
                    {lang === "en" ? "Total" : "总校正"} {result.timeAdjustment.totalCorrectionMinutes} min
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t(lang, "page.naming.dayMaster")}</span>
                <span className="font-semibold" style={{ color: ELEMENT_COLOR[result.dayMasterElement] }}>{result.dayMaster} · {result.dayMasterElement}</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-muted-foreground">{t(lang, "page.naming.useGod")}</span>
                <span className="font-semibold text-emerald-400">{result.useGod}</span>
              </div>
            </CardContent>
          </Card>

          {/* 候选名字 */}
          <div className="grid md:grid-cols-3 gap-3 mb-4">
            {result.candidates.map((c, i) => (
              <Card key={i} className="hover:border-brand/50 transition-colors">
                <CardContent className="pt-4 pb-4 text-center">
                  <div className="text-xs text-muted-foreground mb-1">{t(lang, "page.naming.candidate")} {i + 1}</div>
                  <div className="font-heading text-3xl mb-1">
                    {surname}
                    <span style={{ color: ELEMENT_COLOR[result.dayMasterElement] }}>{c.name}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mb-2">{c.pinyin}</div>
                  <div className="text-xs text-foreground/80 leading-relaxed">{c.meaning}</div>
                  <div className="mt-3 pt-3 border-t border-border/30 text-[10px] text-muted-foreground space-y-1">
                    <div>{t(lang, "page.naming.sancai")}: {c.wuge.sancai}</div>
                    <div>{t(lang, "page.naming.totalGrid")}: {c.wuge.zongGe} · {t(lang, "page.naming.score")}: {c.score}</div>
                    <div>{formatUseCaseLabel(c.useCase, lang)}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {!interpretation && !interpretLoading && (
            <Button onClick={interpret} className="w-full bg-brand text-brand-foreground mb-4" size="lg">
              {t(lang, "page.naming.aiBtn")}
            </Button>
          )}

          {interpretLoading && !interpretation && (
            <div className="text-center py-4 text-muted-foreground text-sm mb-4">{t(lang, "page.naming.aiLoading")}</div>
          )}

          {interpretation && (
            <Card className="mb-4">
              <CardContent className="pt-6">
                <div className="text-xs text-muted-foreground mb-2">{t(lang, "page.naming.aiTitle")}</div>
                <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
                  {interpretation}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
