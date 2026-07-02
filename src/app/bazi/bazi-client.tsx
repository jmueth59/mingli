"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { HOURS_LIST, type BaziResult } from "@/lib/bazi/bazi";
import { useLang, t } from "@/lib/i18n";

const ELEMENT_COLOR: Record<string, string> = {
  '木': '#22c55e',
  '火': '#ef4444',
  '土': '#eab308',
  '金': '#f59e0b',
  '水': '#3b82f6',
};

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

export function BaziClient() {
  const lang = useLang();
  const [yearStr, setYearStr] = useState("1990");
  const [monthStr, setMonthStr] = useState("6");
  const [dayStr, setDayStr] = useState("15");
  const [hourIdx, setHourIdx] = useState(6);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [bazi, setBazi] = useState<BaziResult | null>(null);
  const [readingId, setReadingId] = useState<string | null>(null);
  const [interpretation, setInterpretation] = useState('');
  const [interpretLoading, setInterpretLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cast() {
    setError(null);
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
    setBazi(null);
    setInterpretation('');
    setReadingId(null);
    setLoading(true);
    const h = HOURS_LIST[hourIdx].hour;
    try {
      const r = await fetch('/api/bazi/cast', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ year, month, day, hour: h, question: question.trim(), gender }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || '排盘失败');
      setBazi(data.bazi);
      setReadingId(data.readingId);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  async function interpret() {
    if (!bazi || !readingId) return;
    setInterpretLoading(true);
    setError(null);
    try {
      const r = await fetch('/api/bazi/interpret', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: question.trim() || '请分析我的四柱命盘',
          bazi,
          gender,
          readingId,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || '解读失败');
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

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="font-heading text-4xl font-semibold mb-2">{t(lang, "page.bazi.title")}</h1>
        <p className="text-muted-foreground text-sm">
          {t(lang, "page.bazi.subtitle")}
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="year" className="text-xs mb-1 block">{t(lang, "form.year")}</Label>
              <Input id="year" type="number" value={yearStr} min={1900} max={2100}
                onChange={(e) => setYearStr(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="month" className="text-xs mb-1 block">{t(lang, "form.month")}</Label>
              <Input id="month" type="number" value={monthStr} min={1} max={12}
                onChange={(e) => setMonthStr(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="day" className="text-xs mb-1 block">{t(lang, "form.day")}</Label>
              <Input id="day" type="number" value={dayStr} min={1} max={31}
                onChange={(e) => setDayStr(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="gender" className="text-xs mb-1 block">{t(lang, "form.gender")}</Label>
              <select id="gender" value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm">
                <option value="male">{t(lang, "form.male")}</option>
                <option value="female">{t(lang, "form.female")}</option>
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="hour" className="text-xs mb-1 block">{t(lang, "form.hour")}</Label>
            <select id="hour" value={hourIdx} onChange={(e) => setHourIdx(parseInt(e.target.value))}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm">
              {HOURS_LIST.map((h, i) => (
                <option key={i} value={i}>{hourLabel(h.name, lang)}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="q" className="text-xs mb-1 block">{t(lang, "form.question")}</Label>
            <Input id="q" placeholder={t(lang, "page.bazi.qPlaceholder")}
              value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} />
          </div>
          <Button onClick={cast} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
            {loading ? t(lang, 'common.loading') : t(lang, 'page.bazi.castBtn')}
          </Button>
          {error && <div className="text-sm text-destructive">{error}</div>}
        </CardContent>
      </Card>

      {bazi && (
        <>
          {/* 命盘 - 四柱竖排 */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="text-center mb-4">
                <div className="text-xs text-muted-foreground">{bazi.lunar.yearInChinese}年生</div>
                <div className="font-heading text-2xl mt-1">
                  {bazi.fourPillars.year.ganzhi} · {bazi.fourPillars.month.ganzhi} · {bazi.fourPillars.day.ganzhi} · {bazi.fourPillars.hour.ganzhi}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  纳音: {bazi.yearNayin}
                </div>
              </div>

              {/* 四柱网格 */}
              <div className="grid grid-cols-4 gap-2 text-center">
                {(['year','month','day','hour'] as const).map((k) => {
                  const p = bazi.fourPillars[k];
                  const el = ELEMENT_COLOR[
                    ({ '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' } as any)[p.gan]
                  ] || '#fff';
                  return (
                    <div key={k} className="border border-border/40 rounded-lg p-2">
                      <div className="text-[10px] text-muted-foreground mb-1">
                        {k === 'year' ? '年柱' : k === 'month' ? '月柱' : k === 'day' ? '日柱' : '时柱'}
                      </div>
                      <div className="font-heading text-lg" style={{ color: el }}>{p.gan}</div>
                      <div className="font-heading text-lg" style={{ color: el }}>{p.zhi}</div>
                      <div className="text-[10px] text-muted-foreground mt-1 truncate">{p.mainStar}</div>
                      <div className="text-[10px] text-muted-foreground truncate">{p.hiddenStars.map(h => h.star).join('·')}</div>
                    </div>
                  );
                })}
              </div>

              {/* 日主 + 旺衰 + 用神 */}
              <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-center text-xs">
                <div className="bg-muted/40 rounded p-2">
                  <div className="text-muted-foreground">日主</div>
                  <div className="font-semibold mt-1" style={{ color: ELEMENT_COLOR[bazi.dayMasterElement] }}>{bazi.dayMaster}·{bazi.dayMasterElement}</div>
                </div>
                <div className="bg-muted/40 rounded p-2">
                  <div className="text-muted-foreground">旺衰</div>
                  <div className="font-semibold mt-1">{bazi.strongWeak}</div>
                </div>
                <div className="bg-muted/40 rounded p-2">
                  <div className="text-muted-foreground">用神</div>
                  <div className="font-semibold mt-1 text-emerald-400">{bazi.useGod}</div>
                </div>
                <div className="bg-muted/40 rounded p-2">
                  <div className="text-muted-foreground">忌神</div>
                  <div className="font-semibold mt-1 text-red-400">{bazi.avoidGod}</div>
                </div>
              </div>

              {/* 五行 */}
              <div className="mt-4">
                <div className="text-xs text-muted-foreground mb-2 text-center">五行分布</div>
                <div className="grid grid-cols-5 gap-1 text-center text-xs">
                  {(['木','火','土','金','水'] as const).map((el) => (
                    <div key={el} className="border border-border/40 rounded p-2">
                      <div style={{ color: ELEMENT_COLOR[el] }} className="font-semibold">{el}</div>
                      <div className="text-lg font-bold mt-1">{bazi.elementCount[el]}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 大运 */}
              <div className="mt-4">
                <div className="text-xs text-muted-foreground mb-2 text-center">大运 (前 8 步)</div>
                <div className="grid grid-cols-4 md:grid-cols-8 gap-1 text-center text-[11px]">
                  {bazi.dayun.map((d) => {
                    const el = ELEMENT_COLOR[
                      ({ '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' } as any)[d.gan]
                    ] || '#fff';
                    return (
                      <div key={d.age} className="border border-border/40 rounded p-1.5">
                        <div className="text-muted-foreground">{d.age}岁</div>
                        <div className="font-heading text-base" style={{ color: el }}>{d.ganzhi}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 解读按钮 */}
          {!interpretation && !interpretLoading && (
            <Button onClick={interpret} className="w-full bg-brand text-brand-foreground mb-6" size="lg">
              {t(lang, "page.bazi.aiBtn")}
            </Button>
          )}

          {interpretLoading && !interpretation && (
            <div className="text-center py-4 text-muted-foreground text-sm mb-6">解盘生成中...</div>
          )}

          {interpretation && (
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="text-xs text-muted-foreground mb-2">AI 解读</div>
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
