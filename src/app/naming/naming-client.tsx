"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { HOURS_LIST } from "@/lib/bazi/bazi";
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

function hourLabel(name: string, lang: ReturnType<typeof useLang>) {
  if (lang !== "en") return name;
  return name
    .replace("子时", "Zi hour")
    .replace("丑时", "Chou hour")
    .replace("寅时", "Yin hour")
    .replace("卯时", "Mao hour")
    .replace("辰时", "Chen hour")
    .replace("巳时", "Si hour")
    .replace("午时", "Wu hour")
    .replace("未时", "Wei hour")
    .replace("申时", "Shen hour")
    .replace("酉时", "You hour")
    .replace("戌时", "Xu hour")
    .replace("亥时", "Hai hour");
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
  const [hourIdx, setHourIdx] = useState(6);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    candidates: Candidate[];
    dayMaster: string;
    useGod: string;
    dayMasterElement: string;
    readingId: string;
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
    if (yearStr === "" || monthStr === "" || dayStr === "") {
      setError(lang === "en" ? "Please fill in year/month/day" : "请输入完整年/月/日");
      return;
    }
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);
    if (Number.isNaN(year) || year < 1900 || year > 2100) {
      setError(lang === "en" ? "Year should be 1900-2100" : "年份须在 1900-2100 之间");
      return;
    }
    if (Number.isNaN(month) || month < 1 || month > 12) {
      setError(lang === "en" ? "Month should be 1-12" : "月份须在 1-12 之间");
      return;
    }
    if (Number.isNaN(day) || day < 1 || day > 31) {
      setError(lang === "en" ? "Day should be 1-31" : "日期须在 1-31 之间");
      return;
    }
    setLoading(true);
    setResult(null);
    setInterpretation('');
    const h = HOURS_LIST[hourIdx].hour;
    try {
      const r = await fetch('/api/naming/suggest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          surname: surname.trim(),
          year, month, day, hour: h,
          gender,
          question: question.trim(),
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
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);
    setInterpretLoading(true);
    setError(null);
    try {
      const r = await fetch('/api/naming/interpret', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: question.trim() || (lang === "en" ? "Please review these 3 candidate names" : '请点评这 3 个候选名字'),
          surname: surname.trim(),
          birthInfo: { year, month, day, hour: HOURS_LIST[hourIdx].hour },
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
          <div>
            <Label className="text-xs mb-1 block">{t(lang, "form.hour")}</Label>
            <select value={hourIdx} onChange={(e) => setHourIdx(parseInt(e.target.value))}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm w-full">
              {HOURS_LIST.map((h, i) => (
                <option key={i} value={i}>{hourLabel(h.name, lang)}</option>
              ))}
            </select>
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
