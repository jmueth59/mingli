"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HouseResult } from "@/lib/fengshui/house";
import type { CardinalDirection } from "@/lib/fengshui/types";
import { useLang } from "@/lib/i18n";
import { localText, postFengshuiStream } from "./fengshui-stream";

const DIRECTIONS: CardinalDirection[] = ["北", "南", "东", "西", "东南", "西南", "东北", "西北"];
const EN_DIRECTION: Record<CardinalDirection, string> = {
  北: "North", 南: "South", 东: "East", 西: "West",
  东南: "Southeast", 西南: "Southwest", 东北: "Northeast", 西北: "Northwest",
};

interface FormState {
  sittingMountain: CardinalDirection | "";
  facing: CardinalDirection | "";
  residentBirthYear: string;
  residentGender: "" | "male" | "female";
  layoutDescription: string;
  question: string;
}

const EMPTY: FormState = { sittingMountain: "", facing: "", residentBirthYear: "", residentGender: "", layoutDescription: "", question: "" };

export function HouseClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<HouseResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    if (!form.sittingMountain) {
      setError(localText(lang, "请选择住宅坐山。", "請選擇住宅坐山。", "Select the residence sitting direction."));
      return;
    }
    if ((form.residentBirthYear && !form.residentGender) || (!form.residentBirthYear && form.residentGender)) {
      setError(localText(lang, "居住人出生年和性别需要同时填写。", "居住人出生年和性別需要同時填寫。", "Enter both resident birth year and gender, or leave both blank."));
      return;
    }
    setLoading(true);
    setError(null);
    setMeta(null);
    setInterpretation("");
    try {
      await postFengshuiStream<HouseResult>({
        url: "/api/fengshui/house",
        lang,
        body: {
          sittingMountain: form.sittingMountain,
          facing: form.facing || undefined,
          residentBirthYear: form.residentBirthYear ? Number(form.residentBirthYear) : undefined,
          residentGender: form.residentGender || undefined,
          layoutDescription: form.layoutDescription.trim() || undefined,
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

  const checklistLabels: Record<HouseResult["checklist"][number]["id"], string> = {
    "compass-degree": localText(lang, "二十四山精确度数", "二十四山精確度數", "24-mountain compass degree"),
    "building-period": localText(lang, "建成或大修时间", "建成或大修時間", "Construction or major-renovation period"),
    "floor-plan": localText(lang, "带方向的平面图", "帶方向的平面圖", "Oriented floor plan"),
    "site-conditions": localText(lang, "现场光风声湿与动线", "現場光風聲濕與動線", "On-site light, air, noise, moisture and access"),
  };

  return (
    <div className="space-y-6">
      {!meta && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label className="mb-2 block">{localText(lang, "坐山", "坐山", "Sitting direction")}</Label>
                <Select value={form.sittingMountain} onValueChange={(value) => update("sittingMountain", value as CardinalDirection)}>
                  <SelectTrigger><SelectValue placeholder={localText(lang, "请选择", "請選擇", "Select")} /></SelectTrigger>
                  <SelectContent>{DIRECTIONS.map((direction) => <SelectItem key={direction} value={direction}>{lang === "en" ? EN_DIRECTION[direction] : direction}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-2 block">{localText(lang, "朝向（可选）", "朝向（可選）", "Facing direction (optional)")}</Label>
                <Select value={form.facing} onValueChange={(value) => update("facing", value as CardinalDirection)}>
                  <SelectTrigger><SelectValue placeholder={localText(lang, "由坐山推导", "由坐山推導", "Derive from sitting direction")} /></SelectTrigger>
                  <SelectContent>{DIRECTIONS.map((direction) => <SelectItem key={direction} value={direction}>{lang === "en" ? EN_DIRECTION[direction] : direction}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label htmlFor="house-resident-year" className="mb-2 block">{localText(lang, "居住人出生年（可选）", "居住人出生年（可選）", "Resident birth year (optional)")}</Label>
                <Input id="house-resident-year" type="number" min={1900} max={2100} value={form.residentBirthYear} onChange={(event) => update("residentBirthYear", event.target.value)} />
              </div>
              <div>
                <Label className="mb-2 block">{localText(lang, "居住人性别（可选）", "居住人性別（可選）", "Resident gender (optional)")}</Label>
                <Select value={form.residentGender} onValueChange={(value) => update("residentGender", value as FormState["residentGender"])}>
                  <SelectTrigger><SelectValue placeholder={localText(lang, "不填写", "不填寫", "Not provided")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">{localText(lang, "女", "女", "Female")}</SelectItem>
                    <SelectItem value="male">{localText(lang, "男", "男", "Male")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="house-layout" className="mb-2 block">{localText(lang, "户型与现场描述（可选）", "戶型與現場描述（可選）", "Layout and site notes (optional)")}</Label>
              <textarea id="house-layout" maxLength={1000} value={form.layoutDescription} onChange={(event) => update("layoutDescription", event.target.value)} className="min-h-28 w-full border border-input bg-background px-3 py-2 text-sm" />
              <p className="mt-1 text-right text-xs text-muted-foreground">{form.layoutDescription.length} / 1000</p>
            </div>

            <div>
              <Label htmlFor="house-question" className="mb-2 block">{localText(lang, "关注点（可选）", "關注點（可選）", "Focus (optional)")}</Label>
              <Input id="house-question" maxLength={200} value={form.question} onChange={(event) => update("question", event.target.value)} />
              <p className="mt-1 text-right text-xs text-muted-foreground">{form.question.length} / 200</p>
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
              {loading ? localText(lang, "核对中…", "核對中…", "Checking…") : localText(lang, "生成阳宅核对", "生成陽宅核對", "Generate residence check")}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="space-y-4">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">{localText(lang, "坐向事实", "坐向事實", "Orientation facts")}</p>
              <div className="mt-2 grid gap-4 sm:grid-cols-3">
                <div><p className="text-xs text-muted-foreground">{localText(lang, "宅名", "宅名", "Residence")}</p><p className="mt-1 font-heading text-xl">{meta.zhaiGua}</p></div>
                <div><p className="text-xs text-muted-foreground">{localText(lang, "坐山", "坐山", "Sitting")}</p><p className="mt-1 font-heading text-xl">{meta.sittingMountain}</p></div>
                <div><p className="text-xs text-muted-foreground">{localText(lang, "几何对向", "幾何對向", "Geometric opposite")}</p><p className="mt-1 font-heading text-xl">{meta.expectedFacing}</p></div>
              </div>
              <p className="mt-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                {meta.orientationConsistency === "needs-measurement-review"
                  ? localText(lang, "填报朝向与几何对向不一致，需要重新测量。", "填報朝向與幾何對向不一致，需要重新測量。", "The reported facing conflicts with the geometric opposite; measure again.")
                  : localText(lang, "当前坐向输入在八方位层级一致。", "目前坐向輸入在八方位層級一致。", "The current inputs are consistent at the eight-direction level.")}
              </p>
            </CardContent>
          </Card>

          {meta.residentMinggua && (
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">{localText(lang, "居住人命卦分类", "居住人命卦分類", "Resident life-gua category")}</p>
                <p className="mt-2 font-heading text-xl">{meta.residentMinggua.mingguaName} · {meta.residentMinggua.minggua}</p>
                <p className="mt-2 text-sm text-muted-foreground">{meta.residentMinggua.sameHouseGroup ? localText(lang, "命卦与宅名属于同组。", "命卦與宅名屬於同組。", "The life gua and residence name are in the same group.") : localText(lang, "命卦与宅名属于不同组。", "命卦與宅名屬於不同組。", "The life gua and residence name are in different groups.")}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="pt-5">
              <p className="mb-3 text-xs text-muted-foreground">{localText(lang, "生成完整住宅飞星盘前仍缺少", "生成完整住宅飛星盤前仍缺少", "Still required before a full dwelling flying-star chart")}</p>
              <div className="grid gap-2 sm:grid-cols-2">{meta.checklist.map((item) => <div key={item.id} className="border border-border/60 p-3 text-sm">{checklistLabels[item.id]}</div>)}</div>
              <p className="mt-3 text-xs text-muted-foreground">{localText(lang, "本次阳宅核对未生成住宅本命、山星或向星盘，也未推断吉凶或装修方位。", "本次陽宅核對未生成住宅本命、山星或向星盤，也未推斷吉凶或裝修方位。", "This residence check did not generate a dwelling natal, mountain, or facing chart, nor infer favorable sectors or renovation directions.")}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {(interpretation || loading) && <Card><CardContent className="pt-6"><div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><span>{localText(lang, "AI 核对摘要", "AI 核對摘要", "AI check summary")}</span>{loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />}</div><div className="whitespace-pre-wrap font-serif text-sm leading-7">{interpretation || localText(lang, "准备中…", "準備中…", "Preparing…")}</div></CardContent></Card>}
      {meta && error && <p className="text-sm text-destructive">{error}</p>}
      {meta && !loading && <div className="text-center"><Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setError(null); }}>{localText(lang, "重新核对", "重新核對", "Start over")}</Button></div>}
    </div>
  );
}
