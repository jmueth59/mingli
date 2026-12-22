"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toTraditional, useLang, type Lang, t } from "@/lib/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BirthLocationFields,
  resolveBirthLocation,
  type BirthLocationValue,
} from "@/components/birth-location-fields";
import type { SolarTimeAdjustment } from "@/lib/solar-time";
import { saveCachedBirthProfile } from "@/lib/birth-profile-cache";
import { useAuth } from "@/components/auth-context";

const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const BRANCHES_EN = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"];
// 十二宫名三语 (API 返回简体宫名, 前端映射展示; 未知宫名原样回退)
const PALACE_LABELS: Record<string, { tw: string; en: string }> = {
  命宫: { tw: "命宮", en: "Life Palace" },
  兄弟宫: { tw: "兄弟宮", en: "Siblings Palace" },
  夫妻宫: { tw: "夫妻宮", en: "Spouse Palace" },
  子女宫: { tw: "子女宮", en: "Children Palace" },
  财帛宫: { tw: "財帛宮", en: "Wealth Palace" },
  疾厄宫: { tw: "疾厄宮", en: "Health Palace" },
  迁移宫: { tw: "遷移宮", en: "Travel Palace" },
  交友宫: { tw: "交友宮", en: "Friends Palace" },
  官禄宫: { tw: "官祿宮", en: "Career Palace" },
  田宅宫: { tw: "田宅宮", en: "Property Palace" },
  福德宫: { tw: "福德宮", en: "Fortune Palace" },
  父母宫: { tw: "父母宮", en: "Parents Palace" },
};
function palaceLabel(name: string, lang: Lang) {
  const entry = PALACE_LABELS[name];
  if (!entry) return lang === "zh-TW" ? toTraditional(name) : name;
  return lang === "en" ? entry.en : lang === "zh-TW" ? entry.tw : name;
}
// 五行局名 (如 木三局) 三语
function wuxingJuLabel(name: string, lang: Lang) {
  if (lang === "zh-TW") return toTraditional(name);
  if (lang !== "en") return name;
  const elements: Record<string, string> = { 木: "Wood", 火: "Fire", 土: "Earth", 金: "Metal", 水: "Water" };
  const numbers: Record<string, string> = { 二: "2", 三: "3", 四: "4", 五: "5", 六: "6" };
  const m = name.match(/^([木火土金水])([二三四五六])局$/);
  return m ? `${elements[m[1]]} ${numbers[m[2]]} Bureau` : name;
}
const HOURS = [
  { hour: 0, name: "早子时", range: "00:00-01:00" },
  { hour: 1, name: "丑时", range: "01:00-03:00" },
  { hour: 3, name: "寅时", range: "03:00-05:00" },
  { hour: 5, name: "卯时", range: "05:00-07:00" },
  { hour: 7, name: "辰时", range: "07:00-09:00" },
  { hour: 9, name: "巳时", range: "09:00-11:00" },
  { hour: 11, name: "午时", range: "11:00-13:00" },
  { hour: 13, name: "未时", range: "13:00-15:00" },
  { hour: 15, name: "申时", range: "15:00-17:00" },
  { hour: 17, name: "酉时", range: "17:00-19:00" },
  { hour: 19, name: "戌时", range: "19:00-21:00" },
  { hour: 21, name: "亥时", range: "21:00-23:00" },
  { hour: 23, name: "晚子时", range: "23:00-00:00" },
];

function hourLabel(name: string, range: string, lang: ReturnType<typeof useLang>) {
  if (lang === "zh-TW") return `${toTraditional(name)} (${range})`;
  if (lang !== "en") return `${name} (${range})`;
  return `${name
    .replace("早子时", "Early Zi hour")
    .replace("晚子时", "Late Zi hour")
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
    .replace("亥时", "Hai hour")} (${range})`;
}

function genderLabel(value: "male" | "female", lang: ReturnType<typeof useLang>) {
  if (lang === "en") return value === "male" ? "Male" : "Female";
  return value === "male" ? "男" : "女";
}

function selectedHourLabel(value: number, lang: ReturnType<typeof useLang>) {
  const h = HOURS.find((item) => value === 23 ? item.hour === 23 : value >= item.hour && value < item.hour + 2);
  return h ? hourLabel(h.name, h.range, lang) : "";
}

const initialLocation: BirthLocationValue = {
  countryCode: "",
  cityId: "",
  direction: "E",
  longitudeDegrees: "",
};

interface Palace {
  branch: number;
  stem: number;
  name: string;
  stars: { name: string; type: string; brightness?: string; siHua?: string }[];
  isMingGong?: boolean;
  isShenGong?: boolean;
  isEmpty?: boolean;
  borrowedStars?: string[];
}

interface ChartResult {
  birthInfo: any;
  lunarInfo: any;
  mingGongBranch: number;
  shenGongBranch: number;
  wuxingJu: number;
  wuxingJuName: string;
  ziweiPos: number;
  palaces: Palace[];
  daXians: any[];
  currentAge: number;
  currentDaXianIndex: number;
  effectiveBirthInfo?: { year: number; month: number; day: number; hour: number; minute: number };
  timeAdjustment?: SolarTimeAdjustment;
}

export default function ZiweiClient() {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  const { user } = useAuth();
  const [yearStr, setYearStr] = useState("1990");
  const [monthStr, setMonthStr] = useState("6");
  const [dayStr, setDayStr] = useState("15");
  const [hourStr, setHourStr] = useState("13");
  const [minuteStr, setMinuteStr] = useState("0");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [location, setLocation] = useState<BirthLocationValue>(initialLocation);
  const [loading, setLoading] = useState(false);
  const [chart, setChart] = useState<ChartResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cast() {
    setError(null);
    // 解析 + 校验 (允许空,提交时校验)
    if (yearStr === "" || monthStr === "" || dayStr === "") {
      setError(c("请输入完整年/月/日", "Please fill in year/month/day"));
      return;
    }
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);
    if (Number.isNaN(year) || year < 1900 || year > 2100) {
      setError(c("年份须在 1900-2100 之间", "Year should be 1900-2100"));
      return;
    }
    if (Number.isNaN(month) || month < 1 || month > 12) {
      setError(c("月份须在 1-12 之间", "Month should be 1-12"));
      return;
    }
    if (Number.isNaN(day) || day < 1 || day > 31) {
      setError(c("日期须在 1-31 之间", "Day should be 1-31"));
      return;
    }
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      setError(c("小时须在 0-23 之间", "Hour should be 0-23"));
      return;
    }
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
      setError(c("分钟须在 0-59 之间", "Minute should be 0-59"));
      return;
    }
    if (location.longitudeDegrees.trim()) {
      const longitude = Number(location.longitudeDegrees);
      if (!Number.isFinite(longitude) || longitude < 0 || longitude > 180) {
        setError(c("经度须在 0-180 之间", "Longitude should be 0-180"));
        return;
      }
    }
    const resolvedLocation = resolveBirthLocation(location);
    setLoading(true);
    setChart(null);
    try {
      const r = await fetch("/api/ziwei/cast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          year, month, day, hour, minute,
          gender,
          longitude: resolvedLocation?.longitude,
          timeZone: resolvedLocation?.timeZone,
          standardMeridian: resolvedLocation?.standardMeridian,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || data.error || c("排盘失败", "Failed to cast the chart"));
      if (user) {
        saveCachedBirthProfile(user.id, { year, month, day, hour, minute, gender, location });
      }
      setChart(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
      <div className="text-center mb-8">
        <h1 className="font-heading text-3xl md:text-4xl font-bold mb-2">{t(lang, "page.ziwei.title")}</h1>
        <p className="text-muted-foreground text-sm">{t(lang, "page.ziwei.subtitle")}</p>
      </div>

      <Card className="p-6 md:p-8 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div>
            <Label htmlFor="year" className="text-xs">{t(lang, "form.year")}</Label>
            <Input id="year" type="number" min={1900} max={2100} value={yearStr} onChange={(e) => setYearStr(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="month" className="text-xs">{t(lang, "form.month")}</Label>
            <Input id="month" type="number" min={1} max={12} value={monthStr} onChange={(e) => setMonthStr(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="day" className="text-xs">{t(lang, "form.day")}</Label>
            <Input id="day" type="number" min={1} max={31} value={dayStr} onChange={(e) => setDayStr(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="gender" className="text-xs">{t(lang, "form.gender")}</Label>
            <Select value={gender} onValueChange={(v) => setGender(v as "male" | "female")}>
              <SelectTrigger id="gender"><SelectValue>{(value) => genderLabel(value as "male" | "female", lang)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="male">{t(lang, "form.male")}</SelectItem>
                <SelectItem value="female">{t(lang, "form.female")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div>
            <Label htmlFor="hour" className="text-xs">{t(lang, "form.hour")}</Label>
            <Input id="hour" type="number" min={0} max={23} value={hourStr} onChange={(e) => setHourStr(e.target.value)} />
            {Number.isInteger(Number(hourStr)) && Number(hourStr) >= 0 && Number(hourStr) <= 23 && (
              <p className="mt-1 text-[11px] text-muted-foreground">{selectedHourLabel(Number(hourStr), lang)}</p>
            )}
          </div>
          <div>
            <Label htmlFor="minute" className="text-xs">
              {lang === "en" ? "Minute" : lang === "zh-TW" ? "分鐘" : "分钟"}
            </Label>
            <Input id="minute" type="number" min={0} max={59} value={minuteStr} onChange={(e) => setMinuteStr(e.target.value)} />
          </div>
        </div>
        <BirthLocationFields
          value={location}
          onChange={setLocation}
          lang={lang}
          idPrefix="ziwei-birth"
        />
        <Button onClick={cast} disabled={loading} className="mt-6 w-full font-heading" size="lg">
          {loading ? t(lang, "common.loading") : t(lang, "page.ziwei.castBtn")}
        </Button>
        {error && <div className="mt-3 text-sm text-destructive">{error}</div>}
      </Card>

      {chart && <ChartDisplay chart={chart} />}
    </div>
  );
}

function ChartDisplay({ chart }: { chart: ChartResult }) {
  // 紫微盘 4x4 布局: 4 个角 + 12 宫
  // 顺序(传统): 寅 卯 辰 / 巳  午 未 / 申 酉 戌 / 亥  子 丑 (逆时针)
  // 简化: 用 branch 排序展示
  const lang = useLang();

  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  const branchName = (b: number) =>
    lang === "en" ? `${BRANCHES_EN[b]} Palace` : BRANCHES[b] + (lang === "zh-TW" ? "宮" : "宫");

  return (
    <div className="space-y-6">
      {/* 命盘元信息 */}
      <Card className="p-6">
        {chart.effectiveBirthInfo && chart.timeAdjustment && (
          <p className="mb-4 text-center text-xs text-muted-foreground">
            {lang === "en" ? "Chart time" : lang === "zh-TW" ? "排盤時間" : "排盘时间"}：
            {chart.effectiveBirthInfo.year}-{String(chart.effectiveBirthInfo.month).padStart(2, "0")}-{String(chart.effectiveBirthInfo.day).padStart(2, "0")}{" "}
            {String(chart.effectiveBirthInfo.hour).padStart(2, "0")}:{String(chart.effectiveBirthInfo.minute).padStart(2, "0")}{" "}
            ({lang === "en" ? "true solar time" : lang === "zh-TW" ? "真太陽時" : "真太阳时"}，
            {chart.timeAdjustment.totalCorrectionMinutes >= 0 ? "+" : ""}{Math.round(chart.timeAdjustment.totalCorrectionMinutes)} min)
          </p>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <InfoCell label={c("命宫", "Life Palace")} value={branchName(chart.mingGongBranch)} />
          <InfoCell label={c("身宫", "Body Palace")} value={branchName(chart.shenGongBranch)} />
          <InfoCell label={c("五行局", "Five Elements Bureau")} value={wuxingJuLabel(chart.wuxingJuName, lang)} />
          <InfoCell label={c("现年", "Current Age")} value={lang === "en" ? `${chart.currentAge} yrs` : `${chart.currentAge} ${lang === "zh-TW" ? "歲" : "岁"}`} />
        </div>
      </Card>

      {/* 十二宫网格 — 4x3 + 中间留空给命主 */}
      <Card className="p-4 md:p-6">
        <div className="grid grid-cols-4 gap-1.5 md:gap-2">
          {chart.palaces.map((p, idx) => (
            <PalaceCell key={idx} palace={p} />
          ))}
        </div>
      </Card>

      <div className="text-center py-6">
        <Link
          href="/ziwei-deep"
          className="inline-flex items-center gap-2 rounded-full border border-jade/40 bg-jade/5 px-5 py-2 text-sm text-jade transition-all hover:bg-jade/15 hover:shadow-[0_0_20px_-8px_var(--jade)]"
        >
          <Sparkles className="h-4 w-4" />
          {lang === 'en' ? 'AI Deep Reading · Ba Zi × Zi Wei' : lang === 'zh-TW' ? 'AI 深度解讀 · 八字紫微綜合印證' : 'AI 深度解读 · 八字紫微综合印证'} →
        </Link>
        <p className="mt-2 text-xs text-muted-foreground/70">
          {lang === 'en'
            ? 'Cross-validated Ba Zi + Zi Wei analysis · Full report uses 3 credits (Pro unlimited)'
            : lang === 'zh-TW'
              ? '八字 + 紫微 綜合印證 · Yiqi 算法排盤 · 完整報告共扣 3 次（Pro 不扣）'
              : '八字 + 紫微 综合印证 · Yiqi 算法排盘 · 完整报告共扣 3 次（Pro 不扣）'}
        </p>
      </div>
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground mb-1">{label}</div>
      <div className="font-heading text-lg font-semibold text-brand">{value}</div>
    </div>
  );
}

function PalaceCell({ palace }: { palace: Palace }) {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  return (
    <div className={`relative border rounded-md p-2 min-h-[100px] text-xs ${palace.isMingGong ? "border-brand bg-brand/5" : "border-border/40 bg-card"}`}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-mono text-[10px] text-muted-foreground">
          {BRANCHES[palace.branch]} · {STEMS[palace.stem]}
        </span>
        {palace.isMingGong && <span className="text-[10px] text-brand font-bold">{c("命", "Life")}</span>}
        {palace.isShenGong && <span className="text-[10px] text-brand/70 font-bold">{c("身", "Body")}</span>}
      </div>
      <div className="font-semibold text-foreground mb-1.5 text-[13px]">{palaceLabel(palace.name, lang)}</div>
      <div className="space-y-0.5">
        {palace.stars.slice(0, 4).map((s, i) => (
          <div key={i} className="flex items-center gap-1">
            <span className={s.type === "major" ? "text-brand font-semibold" : "text-foreground/80"}>
              {s.name}
            </span>
            {s.siHua && <span className="text-[10px] text-amber-500">·{s.siHua}</span>}
          </div>
        ))}
        {palace.stars.length > 4 && (
          <div className="text-[10px] text-muted-foreground">+{palace.stars.length - 4}</div>
        )}
        {palace.isEmpty && palace.borrowedStars && palace.borrowedStars.length > 0 && (
          <div className="text-[10px] text-muted-foreground italic mt-1">
            {c("空宫 · 借", "Empty palace · borrows ")}{palace.borrowedStars.slice(0, 2).join("/")}
          </div>
        )}
      </div>
    </div>
  );
}
