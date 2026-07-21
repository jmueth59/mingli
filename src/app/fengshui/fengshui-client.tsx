"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { BazhaiResult, CardinalDirection } from "@/lib/fengshui/types";
import { useLang } from "@/lib/i18n";
import { localText, postFengshuiStream } from "./fengshui-stream";

const DIRECTIONS: CardinalDirection[] = ["北", "南", "东", "西", "东南", "西南", "东北", "西北"];
const EN_DIRECTION: Record<CardinalDirection, string> = {
  北: "North", 南: "South", 东: "East", 西: "West",
  东南: "Southeast", 西南: "Southwest", 东北: "Northeast", 西北: "Northwest",
};

interface FormState {
  gender: "male" | "female";
  year: string;
  sittingMountain: CardinalDirection | "";
  question: string;
}

const EMPTY: FormState = { gender: "female", year: "", sittingMountain: "", question: "" };

export function FengshuiClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<BazhaiResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    const year = Number(form.year);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      setError(localText(lang, "请输入 1900–2100 年之间的出生年份。", "請輸入 1900–2100 年之間的出生年份。", "Enter a birth year from 1900 to 2100."));
      return;
    }
    setLoading(true);
    setError(null);
    setMeta(null);
    setInterpretation("");
    try {
      await postFengshuiStream<BazhaiResult>({
        url: "/api/fengshui/bazhai",
        lang,
        body: {
          year,
          gender: form.gender,
          sittingMountain: form.sittingMountain || undefined,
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
              <div className="grid grid-cols-2 gap-2">
                {(["female", "male"] as const).map((gender) => (
                  <Button
                    key={gender}
                    type="button"
                    variant={form.gender === gender ? "default" : "outline"}
                    className={form.gender === gender ? "bg-brand text-brand-foreground" : ""}
                    onClick={() => update("gender", gender)}
                  >
                    {gender === "female" ? localText(lang, "女", "女", "Female") : localText(lang, "男", "男", "Male")}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="bazhai-year" className="mb-2 block">
                {localText(lang, "出生年份（公历）", "出生年份（公曆）", "Birth year (Gregorian)")}
              </Label>
              <Input id="bazhai-year" type="number" min={1900} max={2100} value={form.year} onChange={(event) => update("year", event.target.value)} placeholder="1990" />
            </div>

            <div>
              <Label className="mb-2 block">{localText(lang, "住宅坐山（可选）", "住宅坐山（可選）", "Residence sitting direction (optional)")}</Label>
              <Select value={form.sittingMountain} onValueChange={(value) => update("sittingMountain", value as CardinalDirection)}>
                <SelectTrigger><SelectValue placeholder={localText(lang, "未测量", "未測量", "Not measured")} /></SelectTrigger>
                <SelectContent>
                  {DIRECTIONS.map((direction) => (
                    <SelectItem key={direction} value={direction}>{lang === "en" ? EN_DIRECTION[direction] : direction}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="bazhai-question" className="mb-2 block">{localText(lang, "关注点（可选）", "關注點（可選）", "Focus (optional)")}</Label>
              <Input id="bazhai-question" maxLength={200} value={form.question} onChange={(event) => update("question", event.target.value)} />
              <p className="mt-1 text-right text-xs text-muted-foreground">{form.question.length} / 200</p>
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
              {loading ? localText(lang, "计算中…", "計算中…", "Calculating…") : localText(lang, "生成命卦参考", "生成命卦參考", "Generate life-gua reference")}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="space-y-4">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">{localText(lang, "公历年命卦", "公曆年命卦", "Gregorian-year life gua")}</p>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-heading text-5xl">{meta.mingguaName}</span>
                <span className="text-sm text-muted-foreground">{meta.minggua} · {meta.group === "east" ? localText(lang, "东四命", "東四命", "East group") : localText(lang, "西四命", "西四命", "West group")}</span>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3 md:grid-cols-2">
            <Card>
              <CardContent className="pt-5">
                <p className="mb-3 text-xs text-muted-foreground">{localText(lang, "同组宅名", "同組宅名", "Same-group residence names")}</p>
                <div className="flex flex-wrap gap-2">{meta.sameGroupHouses.map((item) => <span key={item} className="border border-jade/30 bg-jade/10 px-3 py-1 text-xs text-jade">{item}</span>)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="mb-3 text-xs text-muted-foreground">{localText(lang, "另一组宅名", "另一組宅名", "Other-group residence names")}</p>
                <div className="flex flex-wrap gap-2">{meta.otherGroupHouses.map((item) => <span key={item} className="border border-border px-3 py-1 text-xs text-muted-foreground">{item}</span>)}</div>
              </CardContent>
            </Card>
          </div>

          {meta.selectedHouse && (
            <Card>
              <CardContent className="pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
                  <div>
                    <p className="text-xs text-muted-foreground">{localText(lang, "所选住宅", "所選住宅", "Selected residence")}</p>
                    <p className="mt-1 font-heading text-xl">{meta.selectedHouse.zhaiGua} · {localText(lang, "坐", "坐", "sitting ")}{meta.selectedHouse.sittingMountain}{localText(lang, "朝", "朝", ", facing ")}{meta.selectedHouse.facing}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{meta.selectedHouse.sameGroup ? localText(lang, "同组", "同組", "Same group") : localText(lang, "不同组", "不同組", "Different group")}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Object.entries(meta.selectedHouse.categoryDirections).map(([name, direction]) => (
                    <div key={name} className="border border-border/60 p-3 text-center">
                      <div className="text-xs text-muted-foreground">{name}</div>
                      <div className="mt-1 font-heading text-lg">{direction}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{localText(lang, "以上为传统分类名目，不代表结果，也不指定房间用途。", "以上為傳統分類名目，不代表結果，也不指定房間用途。", "These are traditional category labels, not outcome claims or room prescriptions.")}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {(interpretation || loading) && (
        <Card>
          <CardContent className="pt-6">
            <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
              <span>{localText(lang, "AI 文化参考", "AI 文化參考", "AI cultural reference")}</span>
              {loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />}
            </div>
            <div className="whitespace-pre-wrap font-serif text-sm leading-7">{interpretation || localText(lang, "准备中…", "準備中…", "Preparing…")}</div>
          </CardContent>
        </Card>
      )}
      {meta && error && <p className="text-sm text-destructive">{error}</p>}
      {meta && !loading && <div className="text-center"><Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setError(null); }}>{localText(lang, "重新计算", "重新計算", "Start over")}</Button></div>}
    </div>
  );
}
