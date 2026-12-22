"use client";

import { useEffect, useState } from "react";
import { BirthLocationFields, resolveBirthLocation, type BirthLocationValue } from "@/components/birth-location-fields";
import { useAuth } from "@/components/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InviteCollabButton } from "@/components/naming-collab/invite-button";
import { loadCachedBirthProfile, saveCachedBirthProfile } from "@/lib/birth-profile-cache";
import { getNamingSections, parseInterpretSections, type SectionKey } from "@/lib/interpret/format";
import { toTraditional, useLang } from "@/lib/i18n";

const AI_TIMEOUT_MS = 120_000;

type Element = "木" | "火" | "土" | "金" | "水";

interface CandidateCharacter {
  char: string;
  pinyin: string;
  meaning: string;
  meaningEn: string;
  element: Element;
}

interface Candidate {
  name: string;
  pinyin: string;
  meaning: string;
  meaningEn: string;
  characters: [CandidateCharacter, CandidateCharacter];
  elements: [Element, Element];
  matchedUseGodCount: number;
  selectionBasis: string[];
}

interface NamingResult {
  method: {
    id: "curated-character-tags-v2";
    evidenceGrade: "product-convention";
    characterElementBasis: "editorial-tags-not-universal-fact";
    fiveGridUsed: false;
  };
  bazi: {
    dayMaster: string;
    dayMasterElement: Element;
    useGod: string;
    avoidGod: string;
    useGodElement: Element;
  };
  candidates: Candidate[];
  birthInfo: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    trueSolarTime: boolean;
    longitude: number | null;
  };
  inputSolar: { year: number; month: number; day: number; hour: number; minute: number };
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  timeAdjustment?: {
    enabled: boolean;
    longitude?: number;
    standardMeridian: number;
    equationOfTimeMinutes: number;
    longitudeCorrectionMinutes: number;
    totalCorrectionMinutes: number;
    dayOffset: number;
  };
  readingId: string;
}

interface FormState {
  surname: string;
  gender: "male" | "female";
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  question: string;
}

const EMPTY_FORM: FormState = {
  surname: "",
  gender: "male",
  year: "",
  month: "",
  day: "",
  hour: "12",
  minute: "0",
  question: "",
};

const EMPTY_LOCATION: BirthLocationValue = {
  countryCode: "",
  cityId: "",
  direction: "E",
  longitudeDegrees: "",
};

const ELEMENT_COLOR: Record<Element, string> = {
  木: "#53c59a",
  火: "#df655d",
  土: "#d0a95c",
  金: "#d7c7a3",
  水: "#64a7d8",
};

const ELEMENT_EN: Record<Element, string> = {
  木: "Wood",
  火: "Fire",
  土: "Earth",
  金: "Metal",
  水: "Water",
};

const STEM_EN: Record<string, string> = {
  甲: "Jia",
  乙: "Yi",
  丙: "Bing",
  丁: "Ding",
  戊: "Wu",
  己: "Ji",
  庚: "Geng",
  辛: "Xin",
  壬: "Ren",
  癸: "Gui",
};

function localized(lang: ReturnType<typeof useLang>, simplified: string, traditional: string, english: string) {
  if (lang === "en") return english;
  if (lang === "zh-TW") return traditional;
  return simplified;
}

function displayChinese(value: string, lang: ReturnType<typeof useLang>) {
  return lang === "zh-TW" ? toTraditional(value) : value;
}

function elementLabel(value: Element, lang: ReturnType<typeof useLang>) {
  return lang === "en" ? ELEMENT_EN[value] : value;
}

function dayMasterLabel(stem: string, element: Element, lang: ReturnType<typeof useLang>) {
  return lang === "en" ? `${STEM_EN[stem] || stem} · ${ELEMENT_EN[element]}` : `${stem} · ${element}`;
}

function formatUseGodLabel(value: string, element: Element, lang: ReturnType<typeof useLang>) {
  if (lang !== "en") return displayChinese(value, lang);
  const relation = value.includes("克")
    ? "control relation"
    : value.includes("生")
      ? "support relation"
      : value.includes("顺势")
        ? "follow-strength relation"
        : "calculated relation";
  return `${ELEMENT_EN[element]} · ${relation}`;
}

function isValidDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function dateTimeLabel(value: NamingResult["inputSolar"]) {
  return `${value.year}-${String(value.month).padStart(2, "0")}-${String(value.day).padStart(2, "0")} ${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`;
}

export function NamingClient() {
  const lang = useLang();
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [location, setLocation] = useState<BirthLocationValue>(EMPTY_LOCATION);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NamingResult | null>(null);
  const [interpretLoading, setInterpretLoading] = useState(false);
  const [interpretation, setInterpretation] = useState("");
  const [sections, setSections] = useState<Record<SectionKey, string> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const cached = loadCachedBirthProfile(user.id);
    if (!cached) return;
    setForm((current) => ({
      ...current,
      gender: cached.gender,
      year: String(cached.year),
      month: String(cached.month),
      day: String(cached.day),
      hour: String(cached.hour),
      minute: String(cached.minute),
    }));
    setLocation(cached.location);
  }, [user]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function suggest() {
    const surname = form.surname.trim();
    const year = Number(form.year);
    const month = Number(form.month);
    const day = Number(form.day);
    const hour = Number(form.hour);
    const minute = Number(form.minute);
    const resolvedLocation = resolveBirthLocation(location);

    if (!/^\p{Script=Han}{1,2}$/u.test(surname)) {
      setError(localized(lang, "请输入 1–2 个汉字的中文姓氏。", "請輸入 1–2 個漢字的中文姓氏。", "Enter a Chinese surname containing one or two Han characters."));
      return;
    }
    if (
      ![year, month, day, hour, minute].every(Number.isInteger)
      || year < 1900 || year > 2100
      || month < 1 || month > 12
      || day < 1 || day > 31
      || hour < 0 || hour > 23
      || minute < 0 || minute > 59
      || !isValidDate(year, month, day)
    ) {
      setError(localized(lang, "请输入有效的出生日期和时间。", "請輸入有效的出生日期與鐘點。", "Enter a valid birth date and clock time."));
      return;
    }
    if (location.longitudeDegrees.trim() && !resolvedLocation) {
      setError(localized(lang, "请输入 0–180 度之间的有效经度。", "請輸入 0–180 度之間的有效經度。", "Enter a valid longitude between 0 and 180 degrees."));
      return;
    }
    if (form.question.trim().length > 200) {
      setError(localized(lang, "点评重点不能超过 200 字。", "點評重點不能超過 200 字。", "The review focus must be 200 characters or fewer."));
      return;
    }

    if (user) {
      saveCachedBirthProfile(user.id, { year, month, day, hour, minute, gender: form.gender, location });
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setInterpretation("");
    setSections(null);
    try {
      const response = await fetch("/api/naming/suggest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          surname,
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
          question: form.question.trim() || undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || localized(lang, "候选名字生成失败。", "候選名字生成失敗。", "Name suggestions could not be generated."));
      }
      setResult(data as NamingResult);
    } catch (caught) {
      setError(String(caught instanceof Error ? caught.message : caught));
    } finally {
      setLoading(false);
    }
  }

  async function interpret() {
    if (!result) return;
    setInterpretLoading(true);
    setInterpretation("");
    setSections(null);
    setError(null);
    const abortController = new AbortController();
    const timeout = window.setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);

    try {
      const response = await fetch("/api/naming/interpret", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          language: lang,
          question: form.question.trim() || undefined,
          readingId: result.readingId,
        }),
      });
      if (response.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || localized(lang, "姓名点评生成失败。", "姓名點評生成失敗。", "The name review failed."));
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

        if (eventType === "chunk") {
          accumulated += typeof payload.chunk === "string" ? payload.chunk : "";
          setInterpretation(accumulated);
        } else if (eventType === "done") {
          terminalEventReceived = true;
          const full = typeof payload.full === "string" ? payload.full : accumulated;
          if (!full.trim()) throw new Error(localized(lang, "AI 未返回可显示内容，请重试。", "AI 未返回可顯示內容，請重試。", "The AI returned no displayable content. Please try again."));
          setInterpretation(full);
          setSections(payload.sections || parseInterpretSections(full, "naming", lang).sections);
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
        throw new Error(localized(lang, "点评连接提前中断，请重试。", "點評連線提前中斷，請重試。", "The review stream ended early. Please try again."));
      }
    } catch (caught) {
      setInterpretation("");
      setSections(null);
      const displayError = caught instanceof Error && caught.name === "AbortError"
        ? localized(lang, "点评生成超时，请重试。", "點評生成逾時，請重試。", "The review timed out. Please try again.")
        : String(caught instanceof Error ? caught.message : caught);
      setError(displayError);
    } finally {
      window.clearTimeout(timeout);
      setInterpretLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="mb-2 font-heading text-3xl font-semibold md:text-4xl">
          {localized(lang, "姓名候选", "姓名候選", "Chinese Name Candidates")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {localized(
            lang,
            "八字时间事实 + 本站编辑字库 · 不使用康熙笔画、三才五格或吉凶分数",
            "八字時間事實 + 本站編輯字庫 · 不使用康熙筆畫、三才五格或吉凶分數",
            "Ba Zi time facts + Mingli editorial character library · no stroke-count fortune score",
          )}
        </p>
      </div>

      <Card className="mb-6 border-brand/25 bg-card/90 ring-1 ring-brand/15">
        <CardContent className="space-y-5 pt-6">
          <div className="grid gap-3 sm:grid-cols-[1fr_.7fr]">
            <div>
              <Label htmlFor="naming-surname" className="mb-1 block text-xs">
                {localized(lang, "姓氏", "姓氏", "Chinese surname")}
              </Label>
              <Input
                id="naming-surname"
                value={form.surname}
                maxLength={2}
                placeholder={localized(lang, "例：王 / 欧阳", "例：王／歐陽", "e.g. 王 / 欧阳")}
                onChange={(event) => set("surname", event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="naming-gender" className="mb-1 block text-xs">
                {localized(lang, "候选字库偏好", "候選字庫偏好", "Character-library preference")}
              </Label>
              <select
                id="naming-gender"
                value={form.gender}
                onChange={(event) => set("gender", event.target.value as FormState["gender"])}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="male">{localized(lang, "偏传统男名用字", "偏傳統男名用字", "Traditionally masculine set")}</option>
                <option value="female">{localized(lang, "偏传统女名用字", "偏傳統女名用字", "Traditionally feminine set")}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(["year", "month", "day"] as const).map((key) => (
              <div key={key}>
                <Label htmlFor={`naming-${key}`} className="mb-1 block text-xs">
                  {key === "year"
                    ? localized(lang, "年", "年", "Year")
                    : key === "month"
                      ? localized(lang, "月", "月", "Month")
                      : localized(lang, "日", "日", "Day")}
                </Label>
                <Input
                  id={`naming-${key}`}
                  type="number"
                  value={form[key]}
                  min={key === "year" ? 1900 : 1}
                  max={key === "year" ? 2100 : key === "month" ? 12 : 31}
                  onChange={(event) => set(key, event.target.value)}
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="naming-hour" className="mb-1 block text-xs">
                {localized(lang, "小时（0–23）", "小時（0–23）", "Hour (0–23)")}
              </Label>
              <Input id="naming-hour" type="number" min={0} max={23} value={form.hour} onChange={(event) => set("hour", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="naming-minute" className="mb-1 block text-xs">
                {localized(lang, "分钟", "分鐘", "Minute")}
              </Label>
              <Input id="naming-minute" type="number" min={0} max={59} value={form.minute} onChange={(event) => set("minute", event.target.value)} />
            </div>
          </div>

          <BirthLocationFields value={location} onChange={setLocation} lang={lang} idPrefix="naming-birth" />

          <div>
            <Label htmlFor="naming-question" className="mb-1 block text-xs">
              {localized(lang, "AI 点评关注点（可选）", "AI 點評關注點（可選）", "AI review focus (optional)")}
            </Label>
            <Input
              id="naming-question"
              value={form.question}
              maxLength={200}
              placeholder={localized(lang, "例：希望读音稳重，避开家族同音字", "例：希望讀音穩重，避開家族同音字", "e.g. steady pronunciation; avoid a family homophone")}
              onChange={(event) => set("question", event.target.value)}
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">{form.question.length} / 200</p>
          </div>

          <Button onClick={suggest} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
            {loading
              ? localized(lang, "生成中…", "生成中…", "Generating…")
              : localized(lang, "生成候选名字", "生成候選名字", "Generate candidates")}
          </Button>
          {error && <div className="text-sm text-destructive">{error}</div>}
        </CardContent>
      </Card>

      {result && (
        <>
          <Card className="mb-4 border-jade/25 bg-card/85">
            <CardContent className="space-y-3 pt-5">
              <div className="grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <div className="text-xs text-muted-foreground">{localized(lang, "日主", "日主", "Day Master")}</div>
                  <div className="mt-1 font-semibold" style={{ color: ELEMENT_COLOR[result.bazi.dayMasterElement] }}>
                    {dayMasterLabel(result.bazi.dayMaster, result.bazi.dayMasterElement, lang)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{localized(lang, "用神计算结果", "用神計算結果", "Useful-element result")}</div>
                  <div className="mt-1 font-semibold text-jade">{formatUseGodLabel(result.bazi.useGod, result.bazi.useGodElement, lang)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{localized(lang, "候选字库标签", "候選字庫標籤", "Library tag")}</div>
                  <div className="mt-1 font-semibold">{elementLabel(result.bazi.useGodElement, lang)}</div>
                </div>
              </div>
              {result.timeAdjustment?.enabled && (
                <div className="border-t border-border/50 pt-3 text-xs text-muted-foreground">
                  {localized(lang, "真太阳时", "真太陽時", "True solar time")}: {dateTimeLabel(result.inputSolar)} → {dateTimeLabel(result.solar)}
                  <span className="ml-2">
                    {result.birthInfo.longitude === null
                      ? localized(lang, "后台默认经度校正", "後台預設經度校正", "server-default longitude correction")
                      : localized(lang, `总校正 ${result.timeAdjustment.totalCorrectionMinutes} 分钟`, `總校正 ${result.timeAdjustment.totalCorrectionMinutes} 分鐘`, `total correction ${result.timeAdjustment.totalCorrectionMinutes} min`)}
                  </span>
                </div>
              )}
              <p className="border-t border-border/50 pt-3 text-xs text-muted-foreground">
                {localized(
                  lang,
                  "汉字五行是本站编辑字库的分类约定，不是统一古法；本次未使用康熙笔画、三才五格或吉凶评分。",
                  "漢字五行是本站編輯字庫的分類約定，不是統一古法；本次未使用康熙筆畫、三才五格或吉凶評分。",
                  "Character-element labels are Mingli editorial conventions, not a universal classical rule. No Kangxi stroke count, Five Grids, or fortune score was used.",
                )}
              </p>
            </CardContent>
          </Card>

          <div className="mb-4 grid gap-3 md:grid-cols-3">
            {result.candidates.map((candidate, index) => (
              <Card key={candidate.name} className="border-border/70 bg-card/90 transition-colors hover:border-jade/45">
                <CardContent className="pt-5">
                  <div className="text-xs text-muted-foreground">
                    {localized(lang, `候选 ${index + 1}`, `候選 ${index + 1}`, `Candidate ${index + 1}`)}
                  </div>
                  <div className="mt-2 font-heading text-3xl">
                    {displayChinese(form.surname.trim(), lang)}{displayChinese(candidate.name, lang)}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{candidate.pinyin}</div>
                  <div className="mt-4 space-y-3">
                    {candidate.characters.map((character) => (
                      <div key={character.char} className="border-t border-border/45 pt-3 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium">{displayChinese(character.char, lang)} · {character.pinyin}</span>
                          <span style={{ color: ELEMENT_COLOR[character.element] }}>{elementLabel(character.element, lang)}</span>
                        </div>
                        <div className="mt-1 text-muted-foreground">
                          {lang === "en" ? character.meaningEn : displayChinese(character.meaning, lang)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 text-[11px] text-jade">
                    {localized(lang, `命中 ${candidate.matchedUseGodCount} 个“${result.bazi.useGodElement}”标签`, `命中 ${candidate.matchedUseGodCount} 個「${result.bazi.useGodElement}」標籤`, `${candidate.matchedUseGodCount} of 2 characters match the ${ELEMENT_EN[result.bazi.useGodElement]} tag`)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <InviteCollabButton
            loggedIn={Boolean(user)}
            birth={{
              surname: form.surname.trim(),
              gender: form.gender,
              year: Number(form.year),
              month: Number(form.month),
              day: Number(form.day),
              hour: Number(form.hour),
              minute: Number(form.minute),
              longitude: resolveBirthLocation(location)?.longitude ?? null,
              trueSolarTime: Boolean(location.longitudeDegrees.trim()),
            }}
            onAuthRequired={() =>
              setError(
                localized(
                  lang,
                  "邀请家人需要先登录 mingli。",
                  "邀請家人需要先登入 mingli。",
                  "Sign in to invite family members.",
                ),
              )
            }
          />

          {!interpretLoading && !sections && (
            <Button onClick={interpret} className="mb-4 w-full bg-brand text-brand-foreground" size="lg">
              {localized(lang, "生成候选对比与家庭核对清单", "生成候選對比與家庭核對清單", "Generate comparison and family checklist")}
            </Button>
          )}

          {interpretLoading && (
            <Card className="mb-4">
              <CardContent className="pt-5">
                <div className="mb-3 text-xs text-muted-foreground">
                  {localized(lang, "姓名点评生成中…", "姓名點評生成中…", "Generating name review…")}
                </div>
                {interpretation && <div className="whitespace-pre-wrap text-sm leading-relaxed">{interpretation}</div>}
              </CardContent>
            </Card>
          )}

          {sections && (
            <div className="mb-4 space-y-3">
              {getNamingSections(lang).map((section) => (
                <Card key={section.key}>
                  <CardContent className="pt-5">
                    <h2 className="font-heading text-lg font-semibold">{section.label}</h2>
                    <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-foreground/85">
                      {sections[section.key]}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <div className="py-6 text-center text-xs text-muted-foreground/60">
        {localized(lang, "仅供文化研究、娱乐与家庭取名讨论，不保证任何现实结果。", "僅供文化研究、娛樂與家庭取名討論，不保證任何現實結果。", "For cultural study, entertainment, and family naming discussion only; no real-world outcome is guaranteed.")}
      </div>
    </div>
  );
}
