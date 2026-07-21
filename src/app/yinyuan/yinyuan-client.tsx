"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BirthLocationFields,
  resolveBirthLocation,
  type BirthLocationValue,
} from "@/components/birth-location-fields";
import { useAuth } from "@/components/auth-context";
import { loadCachedBirthProfile, saveCachedBirthProfile } from "@/lib/birth-profile-cache";
import { getYinyuanSections, parseInterpretSections } from "@/lib/interpret/format";
import { useLang } from "@/lib/i18n";
import type {
  PillarName,
  RedLineResult,
  RelationshipFocus,
  RelationshipStatus,
  XianchiBasis,
} from "@/lib/yinyuan/types";

const AI_TIMEOUT_MS = 120_000;

interface FormState {
  gender: "male" | "female";
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  relationship: RelationshipStatus | "";
  focus: RelationshipFocus | "";
  question: string;
}

const EMPTY_FORM: FormState = {
  gender: "female",
  year: "",
  month: "",
  day: "",
  hour: "12",
  minute: "0",
  relationship: "",
  focus: "",
  question: "",
};

const EMPTY_LOCATION: BirthLocationValue = {
  countryCode: "",
  cityId: "",
  direction: "E",
  longitudeDegrees: "",
};

const STEM_EN: Record<string, string> = {
  甲: "Jia", 乙: "Yi", 丙: "Bing", 丁: "Ding", 戊: "Wu",
  己: "Ji", 庚: "Geng", 辛: "Xin", 壬: "Ren", 癸: "Gui",
};
const BRANCH_EN: Record<string, string> = {
  子: "Zi", 丑: "Chou", 寅: "Yin", 卯: "Mao", 辰: "Chen", 巳: "Si",
  午: "Wu", 未: "Wei", 申: "Shen", 酉: "You", 戌: "Xu", 亥: "Hai",
};

function localized(lang: ReturnType<typeof useLang>, simplified: string, traditional: string, english: string) {
  if (lang === "en") return english;
  if (lang === "zh-TW") return traditional;
  return simplified;
}

function branchLabel(value: string, lang: ReturnType<typeof useLang>) {
  return lang === "en" ? (BRANCH_EN[value] || value) : value;
}

function ganzhiLabel(value: string, lang: ReturnType<typeof useLang>) {
  if (lang !== "en") return value;
  return `${STEM_EN[value[0]] || value[0]}-${BRANCH_EN[value[1]] || value[1]}`;
}

function basisLabel(value: XianchiBasis, lang: ReturnType<typeof useLang>) {
  if (value === "year") return localized(lang, "年支查法", "年支查法", "Year-branch basis");
  return localized(lang, "日支查法", "日支查法", "Day-branch basis");
}

function pillarLabel(value: PillarName, lang: ReturnType<typeof useLang>) {
  const labels: Record<PillarName, [string, string, string]> = {
    year: ["年柱", "年柱", "Year pillar"],
    month: ["月柱", "月柱", "Month pillar"],
    day: ["日柱", "日柱", "Day pillar"],
    hour: ["时柱", "時柱", "Hour pillar"],
  };
  return localized(lang, ...labels[value]);
}

function relationshipLabel(value: FormState["relationship"], lang: ReturnType<typeof useLang>) {
  const labels: Record<FormState["relationship"], [string, string, string]> = {
    single: ["单身", "單身", "Single"],
    dating: ["恋爱中", "戀愛中", "Dating"],
    married: ["已婚", "已婚", "Married"],
    complicated: ["关系待厘清", "關係待釐清", "Relationship unclear"],
    "": ["未选择", "未選擇", "Not selected"],
  };
  return localized(lang, ...labels[value]);
}

function focusLabel(value: FormState["focus"], lang: ReturnType<typeof useLang>) {
  const labels: Record<FormState["focus"], [string, string, string]> = {
    features: ["命盘与咸池查法", "命盤與咸池查法", "Chart and Xianchi convention"],
    timing: ["未来五年地支对照", "未來五年地支對照", "Five-year branch comparison"],
    "how-to": ["现实关系行动", "現實關係行動", "Practical relationship actions"],
    "": ["全面说明", "全面說明", "All sections"],
  };
  return localized(lang, ...labels[value]);
}

function isValidDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function dateTimeLabel(value: RedLineResult["bazi"]["inputSolar"]) {
  return `${value.year}-${String(value.month).padStart(2, "0")}-${String(value.day).padStart(2, "0")} ${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`;
}

export function YinyuanClient() {
  const lang = useLang();
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [location, setLocation] = useState<BirthLocationValue>(EMPTY_LOCATION);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<RedLineResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const cached = loadCachedBirthProfile(user.id);
    if (!cached) return;
    setForm((current) => ({
      ...current,
      year: String(cached.year),
      month: String(cached.month),
      day: String(cached.day),
      hour: String(cached.hour),
      minute: String(cached.minute),
      gender: cached.gender,
    }));
    setLocation(cached.location);
  }, [user]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    const year = Number(form.year);
    const month = Number(form.month);
    const day = Number(form.day);
    const hour = Number(form.hour);
    const minute = Number(form.minute);
    const resolvedLocation = resolveBirthLocation(location);

    if (
      ![year, month, day, hour, minute].every(Number.isInteger)
      || year < 1900 || year > 2100
      || month < 1 || month > 12
      || day < 1 || day > 31
      || hour < 0 || hour > 23
      || minute < 0 || minute > 59
      || !isValidDate(year, month, day)
    ) {
      setError(localized(lang, "请输入有效的出生日期和时间。", "請輸入有效的出生日期和時間。", "Please enter a valid birth date and time."));
      return;
    }
    if (location.longitudeDegrees.trim() && !resolvedLocation) {
      setError(localized(lang, "请输入 0–180 度之间的有效经度。", "請輸入 0–180 度之間的有效經度。", "Enter a valid longitude between 0 and 180 degrees."));
      return;
    }
    if (form.question.trim().length > 200) {
      setError(localized(lang, "问题不能超过 200 字。", "問題不能超過 200 字。", "The question must be 200 characters or fewer."));
      return;
    }

    if (user) {
      saveCachedBirthProfile(user.id, {
        year,
        month,
        day,
        hour,
        minute,
        gender: form.gender,
        location,
      });
    }

    setError(null);
    setMeta(null);
    setInterpretation("");
    setLoading(true);
    const abortController = new AbortController();
    const timeout = window.setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);

    try {
      const response = await fetch("/api/yinyuan/red", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          language: lang,
          year,
          month,
          day,
          hour,
          minute,
          gender: form.gender,
          trueSolarTime: true,
          longitude: resolvedLocation?.longitude,
          timeZone: resolvedLocation?.timeZone,
          standardMeridian: resolvedLocation?.standardMeridian,
          relationship: form.relationship || undefined,
          focus: form.focus || undefined,
          question: form.question.trim() || undefined,
        }),
      });

      if (response.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || localized(lang, "关系参考报告生成失败。", "關係參考報告生成失敗。", "Relationship report generation failed."));
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let terminalEventReceived = false;

      const consumeEvent = (eventBlock: string) => {
        const lines = eventBlock.split("\n").map((line) => line.trimEnd());
        const eventType = lines.find((line) => line.startsWith("event: "))?.slice(7).trim();
        const dataLines = lines.filter((line) => line.startsWith("data: ")).map((line) => line.slice(6));
        if (!eventType || dataLines.length === 0) return;
        const payload = JSON.parse(dataLines.join("\n"));

        if (eventType === "meta") {
          setMeta(payload.result);
        } else if (eventType === "chunk") {
          accumulated += typeof payload.chunk === "string" ? payload.chunk : "";
          setInterpretation(accumulated);
        } else if (eventType === "done") {
          terminalEventReceived = true;
          const full = typeof payload.full === "string" ? payload.full : accumulated;
          if (!full.trim()) throw new Error(localized(lang, "AI 未返回可显示内容，请重试。", "AI 未返回可顯示內容，請重試。", "The AI returned no displayable content. Please try again."));
          setInterpretation(full);
        } else if (eventType === "error") {
          terminalEventReceived = true;
          throw new Error(payload.message);
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        events.forEach(consumeEvent);
      }
      buffer += decoder.decode();
      if (buffer.trim()) consumeEvent(buffer);

      if (!terminalEventReceived) {
        throw new Error(localized(lang, "报告连接提前中断，请重试。", "報告連線提前中斷，請重試。", "The report stream ended early. Please try again."));
      }
    } catch (caught) {
      setInterpretation("");
      const displayError = caught instanceof Error && caught.name === "AbortError"
        ? localized(lang, "报告生成超时，请重试。", "報告生成逾時，請重試。", "The report timed out. Please try again.")
        : String(caught instanceof Error ? caught.message : caught);
      setError(displayError);
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  const showResults = meta !== null;

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="mb-2 font-heading text-3xl font-semibold md:text-4xl">
          {localized(lang, "姻缘关系参考", "姻緣關係參考", "Relationship Pattern Reference")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {localized(
            lang,
            "四柱咸池查法 + 未来五年地支对照 · 不预测对象、外貌或婚期",
            "四柱咸池查法 + 未來五年地支對照 · 不預測對象、外貌或婚期",
            "Four Pillars Xianchi convention and five-year branch comparison, without partner or marriage predictions",
          )}
        </p>
      </div>

      {!showResults && (
        <Card className="mb-6">
          <CardContent className="space-y-5 pt-6">
            <div className="space-y-2">
              <Label>{localized(lang, "性别", "性別", "Gender")}</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={form.gender === "female" ? "default" : "outline"}
                  onClick={() => set("gender", "female")}
                  disabled={loading}
                >
                  {localized(lang, "女", "女", "Female")}
                </Button>
                <Button
                  type="button"
                  variant={form.gender === "male" ? "default" : "outline"}
                  onClick={() => set("gender", "male")}
                  disabled={loading}
                >
                  {localized(lang, "男", "男", "Male")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {localized(lang, "性别用于保存统一命盘资料，不改变本次咸池查表结果。", "性別用於儲存統一命盤資料，不改變本次咸池查表結果。", "Gender is stored with the birth profile but does not change this Xianchi lookup.")}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="yinyuan-year" className="text-xs">{localized(lang, "年", "年", "Year")}</Label>
                <Input id="yinyuan-year" type="number" min={1900} max={2100} value={form.year} onChange={(event) => set("year", event.target.value)} disabled={loading} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="yinyuan-month" className="text-xs">{localized(lang, "月", "月", "Month")}</Label>
                <Input id="yinyuan-month" type="number" min={1} max={12} value={form.month} onChange={(event) => set("month", event.target.value)} disabled={loading} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="yinyuan-day" className="text-xs">{localized(lang, "日", "日", "Day")}</Label>
                <Input id="yinyuan-day" type="number" min={1} max={31} value={form.day} onChange={(event) => set("day", event.target.value)} disabled={loading} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="yinyuan-hour" className="text-xs">{localized(lang, "小时（0–23）", "小時（0–23）", "Hour (0–23)")}</Label>
                <Input id="yinyuan-hour" type="number" min={0} max={23} value={form.hour} onChange={(event) => set("hour", event.target.value)} disabled={loading} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="yinyuan-minute" className="text-xs">{localized(lang, "分钟", "分鐘", "Minute")}</Label>
                <Input id="yinyuan-minute" type="number" min={0} max={59} value={form.minute} onChange={(event) => set("minute", event.target.value)} disabled={loading} />
              </div>
            </div>

            <fieldset disabled={loading}>
              <BirthLocationFields
                value={location}
                onChange={setLocation}
                lang={lang}
                idPrefix="yinyuan-birth"
              />
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-xs">{localized(lang, "当前关系状态", "當前關係狀態", "Current relationship status")}</Label>
                <Select value={form.relationship} onValueChange={(value) => set("relationship", value as RelationshipStatus)} disabled={loading}>
                  <SelectTrigger><SelectValue>{(value) => relationshipLabel(value as FormState["relationship"], lang)}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">{relationshipLabel("single", lang)}</SelectItem>
                    <SelectItem value="dating">{relationshipLabel("dating", lang)}</SelectItem>
                    <SelectItem value="married">{relationshipLabel("married", lang)}</SelectItem>
                    <SelectItem value="complicated">{relationshipLabel("complicated", lang)}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">{localized(lang, "关注重点", "關注重點", "Focus")}</Label>
                <Select value={form.focus} onValueChange={(value) => set("focus", value as RelationshipFocus)} disabled={loading}>
                  <SelectTrigger><SelectValue>{(value) => focusLabel(value as FormState["focus"], lang)}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="features">{focusLabel("features", lang)}</SelectItem>
                    <SelectItem value="timing">{focusLabel("timing", lang)}</SelectItem>
                    <SelectItem value="how-to">{focusLabel("how-to", lang)}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="yinyuan-question">{localized(lang, "想核对的问题（可选）", "想核對的問題（可選）", "Question to examine (optional)")}</Label>
              <Input
                id="yinyuan-question"
                value={form.question}
                onChange={(event) => set("question", event.target.value)}
                placeholder={localized(lang, "例：我该如何厘清目前关系中的边界？", "例：我該如何釐清目前關係中的界線？", "Example: How can I clarify boundaries in my current relationship?")}
                maxLength={200}
                disabled={loading}
              />
              <p className="text-right text-xs text-muted-foreground">{form.question.length} / 200</p>
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading
                ? localized(lang, "正在生成关系参考报告…", "正在生成關係參考報告…", "Generating relationship report...")
                : localized(lang, "生成关系参考报告", "生成關係參考報告", "Generate Relationship Report")}
            </Button>
            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="mb-6 space-y-4">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="space-y-4 pt-5">
              <div>
                <div className="text-xs text-muted-foreground">{localized(lang, "命盘事实", "命盤事實", "Chart facts")}</div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
                  {(["year", "month", "day", "hour"] as PillarName[]).map((pillar) => (
                    <div key={pillar}>
                      <div className="text-xs text-muted-foreground">{pillarLabel(pillar, lang)}</div>
                      <div className="font-heading text-xl">{branchLabel(meta.bazi.fourBranches[pillar], lang)}</div>
                    </div>
                  ))}
                  <div>
                    <div className="text-xs text-muted-foreground">{localized(lang, "日主", "日主", "Day master")}</div>
                    <div className="font-heading text-xl">{lang === "en" ? STEM_EN[meta.bazi.dayMaster] : meta.bazi.dayMaster}</div>
                  </div>
                </div>
              </div>
              <div className="border-t border-border/60 pt-3 text-xs leading-5 text-muted-foreground">
                <p>{localized(lang, "输入时间", "輸入時間", "Input time")}: {dateTimeLabel(meta.bazi.inputSolar)}</p>
                <p>{localized(lang, "排盘时间", "排盤時間", "Effective chart time")}: {dateTimeLabel(meta.bazi.effectiveSolar)}</p>
                {meta.bazi.timeAdjustment && (
                  <p>
                    {localized(lang, "真太阳时总校正", "真太陽時總校正", "True solar-time correction")}: {meta.bazi.timeAdjustment.totalCorrectionMinutes.toFixed(1)} {localized(lang, "分钟", "分鐘", "minutes")}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <section className="border-y border-border/70 py-5">
            <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-heading text-lg">{localized(lang, "咸池查法对照", "咸池查法對照", "Xianchi Convention")}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {localized(lang, "年支、日支分别查四柱其他地支", "年支、日支分別查四柱其他地支", "Year and day branches are checked against the other natal branches")}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">SRC-030 · S2 cross-reference</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {meta.xianchiReferences.map((reference) => (
                <div key={reference.basis} className="border border-border/70 bg-background/40 p-4">
                  <div className="text-xs font-medium text-brand">{basisLabel(reference.basis, lang)}</div>
                  <div className="mt-2 font-heading text-xl">
                    {branchLabel(reference.sourceZhi, lang)} <span className="text-muted-foreground">→</span> {branchLabel(reference.targetZhi, lang)}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {localized(lang, "目标支方位", "目標支方位", "Target branch direction")}: {localized(
                      lang,
                      reference.direction,
                      reference.direction === "东" ? "東" : reference.direction === "西" ? "西" : reference.direction === "南" ? "南" : "北",
                      reference.direction === "东" ? "East" : reference.direction === "西" ? "West" : reference.direction === "南" ? "South" : "North",
                    )}
                  </p>
                  <p className="mt-3 text-sm">
                    {reference.presentInNatalBranches
                      ? localized(lang, "四柱其他地支有出现", "四柱其他地支有出現", "Target appears in the other natal branches")
                      : localized(lang, "四柱其他地支未出现", "四柱其他地支未出現", "Target does not appear in the other natal branches")}
                  </p>
                  {reference.presentPillars.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">{reference.presentPillars.map((pillar) => pillarLabel(pillar, lang)).join(" · ")}</p>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {localized(
                lang,
                "命中只表示这项传统查表条件出现；未命中也不表示缺少关系机会。该口径是 S2 交叉参考，不作为唯一流派定论。",
                "命中只表示這項傳統查表條件出現；未命中也不表示缺少關係機會。該口徑是 S2 交叉參考，不作為唯一流派定論。",
                "A match means only that this lookup condition is present. A non-match does not mean relationship opportunities are absent. This is an S2 cross-reference convention, not a universal rule.",
              )}
            </p>
          </section>

          <section className="border-b border-border/70 pb-5">
            <h2 className="font-heading text-lg">{localized(lang, "未来五年地支对照", "未來五年地支對照", "Five-Year Branch Comparison")}</h2>
            <div className="mt-3 divide-y divide-border/60 border-y border-border/60">
              {meta.yearlyReferences.map((year) => (
                <div key={year.year} className="grid grid-cols-[7rem_1fr] gap-3 py-3 text-sm sm:grid-cols-[9rem_1fr]">
                  <div className="font-mono">{year.year} {ganzhiLabel(year.ganzhi, lang)}</div>
                  <div className="text-muted-foreground">
                    {year.matchedBases.length
                      ? year.matchedBases.map((basis) => basisLabel(basis, lang)).join(" · ")
                      : localized(lang, "未与两项目标支重合", "未與兩項目標支重合", "No target-branch overlap")}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {localized(lang, "这里只比较流年地支，不表示关系概率、对象出现或婚期。", "這裡只比較流年地支，不表示關係機率、對象出現或婚期。", "This table compares annual branches only; it does not predict relationship probability, a partner, or marriage timing.")}
            </p>
          </section>
        </div>
      )}

      {loading && !interpretation && (
        <div className="py-5 text-center text-sm text-muted-foreground">
          {localized(lang, "正在核对命盘事实与查法边界…", "正在核對命盤事實與查法邊界…", "Checking chart facts and method boundaries...")}
        </div>
      )}

      {interpretation && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="mb-4 text-xs text-muted-foreground">{localized(lang, "关系参考报告", "關係參考報告", "Relationship Reference Report")}</div>
            <YinyuanInterpretation text={interpretation} lang={lang} streaming={loading} />
          </CardContent>
        </Card>
      )}

      {showResults && error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      {showResults && !loading && (
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          {error && <Button onClick={submit}>{localized(lang, "重试生成报告", "重試生成報告", "Retry Report")}</Button>}
          <Button
            variant="outline"
            onClick={() => {
              setMeta(null);
              setInterpretation("");
              setError(null);
            }}
          >
            {localized(lang, "修改资料", "修改資料", "Edit Details")}
          </Button>
        </div>
      )}

      <div className="py-6 text-center text-xs text-muted-foreground/60">
        {localized(
          lang,
          "仅供传统文化研究、娱乐与关系自我反思，不作婚恋预测或现实决策依据。",
          "僅供傳統文化研究、娛樂與關係自我反思，不作婚戀預測或現實決策依據。",
          "For cultural study, entertainment, and relationship reflection only; not a relationship prediction or decision basis.",
        )}
      </div>
    </div>
  );
}

function YinyuanInterpretation({
  text,
  lang,
  streaming,
}: {
  text: string;
  lang: ReturnType<typeof useLang>;
  streaming: boolean;
}) {
  const parsed = parseInterpretSections(text, "yinyuan-red", lang);
  const sections = getYinyuanSections(lang);

  return (
    <div className="space-y-5 text-sm leading-loose">
      {sections.map((section) => {
        const content = parsed.sections[section.key];
        if (!content) return null;
        return (
          <section key={section.key}>
            <h2 className="mb-1 font-heading text-base font-semibold text-brand">{section.title}</h2>
            <div className="whitespace-pre-wrap">{content}</div>
          </section>
        );
      })}
      {streaming && (
        <div className="animate-pulse text-xs text-muted-foreground/60">
          {localized(lang, "正在生成…", "正在生成…", "Generating...")}
        </div>
      )}
    </div>
  );
}
