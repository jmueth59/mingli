"use client";

import { useEffect, useState } from "react";
import { BirthLocationFields, resolveBirthLocation, type BirthLocationValue } from "@/components/birth-location-fields";
import { useAuth } from "@/components/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BaziFengshuiResult, WuXing } from "@/lib/fengshui/bazi";
import { loadCachedBirthProfile, saveCachedBirthProfile } from "@/lib/birth-profile-cache";
import { toTraditional, useLang } from "@/lib/i18n";
import { localText, postFengshuiStream } from "./fengshui-stream";

interface FormState {
  gender: "male" | "female";
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  question: string;
}

const EMPTY_FORM: FormState = { gender: "female", year: "", month: "", day: "", hour: "12", minute: "0", question: "" };
const EMPTY_LOCATION: BirthLocationValue = { countryCode: "", cityId: "", direction: "E", longitudeDegrees: "" };
const ELEMENT_COLOR: Record<WuXing, string> = { 木: "#53c59a", 火: "#df655d", 土: "#d0a95c", 金: "#d7c7a3", 水: "#64a7d8" };
const EN_ELEMENT: Record<WuXing, string> = { 木: "Wood", 火: "Fire", 土: "Earth", 金: "Metal", 水: "Water" };
const EN_STEM: Record<string, string> = { 甲: "Jia", 乙: "Yi", 丙: "Bing", 丁: "Ding", 戊: "Wu", 己: "Ji", 庚: "Geng", 辛: "Xin", 壬: "Ren", 癸: "Gui" };
const EN_DIRECTION: Record<string, string> = { 东: "East", 南: "South", 西: "West", 北: "North", 中央: "Center" };
const EN_TERM: Record<string, string> = {
  绿色: "green", 青色: "blue-green", 浅蓝: "light blue", 红色: "red", 橙色: "orange", 紫色: "purple",
  黄色: "yellow", 棕色: "brown", 土色: "earth tone", 白色: "white", 银色: "silver", 灰色: "gray", 黑色: "black", 深蓝: "dark blue",
  木材: "wood", 竹: "bamboo", 藤编: "rattan", 纸: "paper", 灯光: "lighting", 布料: "fabric", 陶瓷: "ceramic",
  石材: "stone", 土质材料: "earthen material", 金属: "metal", 玻璃: "glass", 不锈钢: "stainless steel", 透明材质: "transparent material", 反光材质: "reflective material",
};

export function BaziFengshuiClient() {
  const lang = useLang();
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [location, setLocation] = useState<BirthLocationValue>(EMPTY_LOCATION);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<BaziFengshuiResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const cached = loadCachedBirthProfile(user.id);
    if (!cached) return;
    setForm((current) => ({ ...current, gender: cached.gender, year: String(cached.year), month: String(cached.month), day: String(cached.day), hour: String(cached.hour), minute: String(cached.minute) }));
    setLocation(cached.location);
  }, [user]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function displayTerm(value: string) {
    if (lang === "en") return EN_TERM[value] || value;
    return lang === "zh-TW" ? toTraditional(value) : value;
  }

  async function submit() {
    const year = Number(form.year);
    const month = Number(form.month);
    const day = Number(form.day);
    const hour = Number(form.hour);
    const minute = Number(form.minute);
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid = [year, month, day, hour, minute].every(Number.isInteger)
      && year >= 1900 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31
      && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59
      && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
    if (!valid) {
      setError(localText(lang, "请填写有效的出生日期和钟点。", "請填寫有效的出生日期和鐘點。", "Enter a valid birth date and clock time."));
      return;
    }
    const resolvedLocation = resolveBirthLocation(location);
    if (location.longitudeDegrees.trim() && !resolvedLocation) {
      setError(localText(lang, "请输入 0–180 度之间的有效经度。", "請輸入 0–180 度之間的有效經度。", "Enter a valid longitude between 0 and 180 degrees."));
      return;
    }
    if (user) saveCachedBirthProfile(user.id, { year, month, day, hour, minute, gender: form.gender, location });

    setLoading(true);
    setError(null);
    setMeta(null);
    setInterpretation("");
    try {
      await postFengshuiStream<BaziFengshuiResult>({
        url: "/api/fengshui/bazi",
        lang,
        body: {
          gender: form.gender, year, month, day, hour, minute,
          trueSolarTime: true,
          longitude: resolvedLocation?.longitude,
          timeZone: resolvedLocation?.timeZone,
          standardMeridian: resolvedLocation?.standardMeridian,
          question: form.question.trim() || undefined,
        },
        onMeta: setMeta,
        onText: setInterpretation,
      });
    } catch (caught) {
      setError(String(caught instanceof Error ? caught.message : caught));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {!meta && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            <div>
              <Label className="mb-2 block">{localText(lang, "性别", "性別", "Gender")}</Label>
              <div className="grid grid-cols-2 gap-2">{(["female", "male"] as const).map((gender) => <Button key={gender} type="button" variant={form.gender === gender ? "default" : "outline"} className={form.gender === gender ? "bg-brand text-brand-foreground" : ""} onClick={() => update("gender", gender)}>{gender === "female" ? localText(lang, "女", "女", "Female") : localText(lang, "男", "男", "Male")}</Button>)}</div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div><Label htmlFor="theme-year" className="mb-1 block text-xs">{localText(lang, "年", "年", "Year")}</Label><Input id="theme-year" type="number" value={form.year} onChange={(event) => update("year", event.target.value)} /></div>
              <div><Label htmlFor="theme-month" className="mb-1 block text-xs">{localText(lang, "月", "月", "Month")}</Label><Input id="theme-month" type="number" min={1} max={12} value={form.month} onChange={(event) => update("month", event.target.value)} /></div>
              <div><Label htmlFor="theme-day" className="mb-1 block text-xs">{localText(lang, "日", "日", "Day")}</Label><Input id="theme-day" type="number" min={1} max={31} value={form.day} onChange={(event) => update("day", event.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label htmlFor="theme-hour" className="mb-1 block text-xs">{localText(lang, "小时（0–23）", "小時（0–23）", "Hour (0–23)")}</Label><Input id="theme-hour" type="number" min={0} max={23} value={form.hour} onChange={(event) => update("hour", event.target.value)} /></div>
              <div><Label htmlFor="theme-minute" className="mb-1 block text-xs">{localText(lang, "分钟", "分鐘", "Minute")}</Label><Input id="theme-minute" type="number" min={0} max={59} value={form.minute} onChange={(event) => update("minute", event.target.value)} /></div>
            </div>

            <BirthLocationFields value={location} onChange={setLocation} lang={lang} idPrefix="fengshui-theme-birth" />

            <div><Label htmlFor="theme-question" className="mb-2 block">{localText(lang, "视觉偏好（可选）", "視覺偏好（可選）", "Visual preference (optional)")}</Label><Input id="theme-question" maxLength={200} value={form.question} onChange={(event) => update("question", event.target.value)} /><p className="mt-1 text-right text-xs text-muted-foreground">{form.question.length} / 200</p></div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">{loading ? localText(lang, "生成中…", "生成中…", "Generating…") : localText(lang, "生成五行空间主题", "生成五行空間主題", "Generate element-based space theme")}</Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="space-y-4">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="pt-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div><p className="text-xs text-muted-foreground">{localText(lang, "日主", "日主", "Day master")}</p><p className="mt-1 font-heading text-xl">{lang === "en" ? EN_STEM[meta.bazi.dayMaster] || meta.bazi.dayMaster : meta.bazi.dayMaster} · {lang === "en" ? EN_ELEMENT[meta.bazi.dayMasterElement] : meta.bazi.dayMasterElement}</p></div>
                <div><p className="text-xs text-muted-foreground">{localText(lang, "旺衰", "旺衰", "Strength")}</p><p className="mt-1 font-heading text-xl">{lang === "en" ? ({ 旺: "Strong", 弱: "Weak", 中和: "Balanced" } as const)[meta.bazi.strongWeak] : meta.bazi.strongWeak}</p></div>
                <div><p className="text-xs text-muted-foreground">{localText(lang, "主题主元素", "主題主元素", "Primary theme element")}</p><p className="mt-1 font-heading text-xl">{lang === "en" ? EN_ELEMENT[meta.primaryElement] : meta.primaryElement}</p></div>
              </div>
              {meta.timeAdjustment?.enabled && <p className="mt-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">{localText(lang, "已按真太阳时校正：", "已按真太陽時校正：", "True-solar-time adjustment applied: ")}{meta.inputSolar.hour.toString().padStart(2, "0")}:{meta.inputSolar.minute.toString().padStart(2, "0")} → {meta.solar.hour.toString().padStart(2, "0")}:{meta.solar.minute.toString().padStart(2, "0")}</p>}
            </CardContent>
          </Card>

          {[meta.theme.primary, meta.theme.secondary].filter((theme): theme is NonNullable<typeof theme> => Boolean(theme)).map((theme, index) => (
            <section key={theme.element} className="border border-border/60 p-5">
              <div className="flex items-center gap-3"><span className="h-8 w-8 border border-white/20" style={{ backgroundColor: ELEMENT_COLOR[theme.element] }} /><div><p className="text-xs text-muted-foreground">{index === 0 ? localText(lang, "主主题", "主主題", "Primary theme") : localText(lang, "辅助主题", "輔助主題", "Secondary theme")}</p><h2 className="font-heading text-xl">{lang === "en" ? EN_ELEMENT[theme.element] : theme.element} · {lang === "en" ? EN_DIRECTION[theme.direction] || theme.direction : theme.direction}</h2></div></div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><p className="mb-2 text-xs text-muted-foreground">{localText(lang, "色彩", "色彩", "Colors")}</p><div className="flex flex-wrap gap-2">{theme.colors.map((value) => <span key={value} className="border border-border/60 px-3 py-1 text-xs">{displayTerm(value)}</span>)}</div></div><div><p className="mb-2 text-xs text-muted-foreground">{localText(lang, "材质", "材質", "Materials")}</p><div className="flex flex-wrap gap-2">{theme.materials.map((value) => <span key={value} className="border border-border/60 px-3 py-1 text-xs">{displayTerm(value)}</span>)}</div></div></div>
            </section>
          ))}
          <p className="text-xs text-muted-foreground">{localText(lang, "主题只作视觉灵感，不用于指定床、门、书桌或装修位置。", "主題只作視覺靈感，不用於指定床、門、書桌或裝修位置。", "Themes are visual inspiration only and do not prescribe bed, door, desk, or renovation placement.")}</p>
        </div>
      )}

      {(interpretation || loading) && <Card><CardContent className="pt-6"><div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><span>{localText(lang, "AI 主题摘要", "AI 主題摘要", "AI theme summary")}</span>{loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />}</div><div className="whitespace-pre-wrap font-serif text-sm leading-7">{interpretation || localText(lang, "准备中…", "準備中…", "Preparing…")}</div></CardContent></Card>}
      {meta && error && <p className="text-sm text-destructive">{error}</p>}
      {meta && !loading && <div className="text-center"><Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setError(null); }}>{localText(lang, "重新生成", "重新生成", "Start over")}</Button></div>}
    </div>
  );
}
