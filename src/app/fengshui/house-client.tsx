"use client";

// 阳宅分析 — 客户端
// 输入: 坐山 + 入住年份 + (可选) 立向 + (可选) 居住人 + (可选) 户型描述
// 输出: 飞星盘 + 当旺/凶位 + AI 流式 4 段堪舆子解读

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import type { HouseResult } from "@/lib/fengshui/house";
import type { Direction } from "@/lib/fengshui/types";

interface FormState {
  sittingMountain: Direction | "";
  moveInYear: string;
  facing: Direction | "";
  residentBirthYear: string;
  residentGender: "" | "male" | "female";
  layoutDescription: string;
  question: string;
}

const EMPTY: FormState = {
  sittingMountain: "",
  moveInYear: "",
  facing: "",
  residentBirthYear: "",
  residentGender: "",
  layoutDescription: "",
  question: "",
};

const DIRECTIONS: Direction[] = ['北', '南', '东', '西', '东南', '西南', '东北', '西北'];

// 九宫 1-9 顺序 (简化 3x3 渲染)
const GONG_POSITIONS: { gong: number; row: number; col: number }[] = [
  { gong: 7, row: 0, col: 0 }, // 西
  { gong: 8, row: 0, col: 1 }, // 东北
  { gong: 9, row: 0, col: 2 }, // 南
  { gong: 6, row: 1, col: 0 }, // 西北
  { gong: 5, row: 1, col: 1 }, // 中
  { gong: 1, row: 1, col: 2 }, // 北
  { gong: 4, row: 2, col: 0 }, // 东南
  { gong: 3, row: 2, col: 1 }, // 东
  { gong: 2, row: 2, col: 2 }, // 西南
];
const GONG_NAMES: Record<number, string> = {
  1: '北', 2: '西南', 3: '东', 4: '东南', 5: '中',
  6: '西北', 7: '西', 8: '东北', 9: '南',
};

function genderLabel(value: FormState["residentGender"], lang: ReturnType<typeof useLang>) {
  if (!value) return lang === "en" ? "Skip" : "跳过";
  if (lang === "en") return value === "male" ? "Male" : "Female";
  return value === "male" ? "男" : "女";
}

export function HouseClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<HouseResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [key]: v }));
  }

  async function submit() {
    setError(null);
    if (!form.sittingMountain) {
      setError(lang === "en" ? "Select sitting mountain" : "请选择坐山");
      return;
    }
    const moveInYear = parseInt(form.moveInYear);
    if (!moveInYear || moveInYear < 1864 || moveInYear > 2100) {
      setError(lang === "en" ? "Year 1864-2100" : "入住年份应在 1864-2100 之间");
      return;
    }
    setLoading(true);
    setMeta(null);
    setInterpretation("");
    try {
      const r = await fetch("/api/fengshui/house", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          sittingMountain: form.sittingMountain,
          moveInYear,
          facing: form.facing || undefined,
          residentBirthYear: form.residentBirthYear ? parseInt(form.residentBirthYear) : undefined,
          residentGender: form.residentGender || undefined,
          layoutDescription: form.layoutDescription.trim() || undefined,
          question: form.question.trim() || undefined,
        }),
      });
      if (r.status === 402) {
        window.location.href = "/pricing";
        return;
      }
      if (!r.ok || !r.body) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || (lang === "en" ? "Failed" : "测算失败"));
      }
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n\n")) {
          if (!line.startsWith("event: ")) continue;
          const eventType = line.slice(7, line.indexOf("\n"));
          const dataLine = line.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine.slice(6));
          if (eventType === "meta") setMeta(payload.result);
          else if (eventType === "chunk") { acc += payload.chunk; setInterpretation(acc); }
          else if (eventType === "done") setInterpretation(payload.full || acc);
          else if (eventType === "error") throw new Error(payload.message);
        }
      }
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  const showResults = meta !== null;

  // 飞星盘渲染 (3x3 九宫)
  function renderBoard(title: string, board: Record<number, number>) {
    return (
      <div className="space-y-2">
        <div className="text-xs text-muted-foreground font-mono">{title}</div>
        <div className="grid grid-cols-3 gap-1 max-w-[280px] mx-auto">
          {GONG_POSITIONS.map(({ gong, row, col }) => (
            <div key={gong}
              className={`aspect-square border rounded flex flex-col items-center justify-center text-xs ${
                gong === meta?.prosperousGong ? 'border-emerald-500 bg-emerald-500/10' :
                gong === 5 ? 'border-amber-700/30 bg-amber-900/10' : 'border-border/40'
              }`}
              style={{ gridRow: row + 1, gridColumn: col + 1 }}>
              <div className="text-[10px] text-muted-foreground">{GONG_NAMES[gong]}</div>
              <div className="font-heading text-lg font-bold">{board[gong] ?? "—"}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!showResults && (
        <Card>
          <CardContent className="pt-6 space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{lang === "en" ? "Sitting mountain (house behind faces)" : "坐山 (房屋背后朝向)"}</Label>
                <Select value={String(form.sittingMountain)} onValueChange={(v) => set("sittingMountain", v as FormState["sittingMountain"])}>
                  <SelectTrigger><SelectValue placeholder={lang === "en" ? "Select" : "选方位"} /></SelectTrigger>
                  <SelectContent>
                    {DIRECTIONS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{lang === "en" ? "Move-in / Build year" : "入住/建造年份"}</Label>
                <Input type="number" placeholder="2018" value={form.moveInYear} onChange={(e) => set("moveInYear", e.target.value)} maxLength={4} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{lang === "en" ? "Facing direction (optional, defaults to opposite of sitting)" : "立向 (可选, 默认坐山对面)"}</Label>
              <Select value={String(form.facing)} onValueChange={(v) => set("facing", v as FormState["facing"])}>
                <SelectTrigger><SelectValue placeholder={lang === "en" ? "Auto" : "自动 (坐山对面)"} /></SelectTrigger>
                <SelectContent>
                  {DIRECTIONS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{lang === "en" ? "Resident birth year (optional)" : "居住人出生年 (可选, 命卦配合)"}</Label>
                <Input type="number" placeholder="1990" value={form.residentBirthYear} onChange={(e) => set("residentBirthYear", e.target.value)} maxLength={4} />
              </div>
              <div className="space-y-2">
                <Label>{lang === "en" ? "Resident gender" : "居住人性别"}</Label>
                <Select value={String(form.residentGender)} onValueChange={(v) => set("residentGender", v as FormState["residentGender"])}>
                  <SelectTrigger><SelectValue>{(value) => genderLabel(value as FormState["residentGender"], lang)}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{lang === "en" ? "Male" : "男"}</SelectItem>
                    <SelectItem value="female">{lang === "en" ? "Female" : "女"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="layout">{lang === "en" ? "Layout description (optional, e.g. south-facing door, master bedroom southeast)" : "户型描述 (可选, 例: 大门朝南, 主卧在东南)"}</Label>
              <Input id="layout" type="text" placeholder={lang === "en" ? "e.g. Door south, master bedroom east" : "例: 大门朝南, 主卧在东南"} value={form.layoutDescription} onChange={(e) => set("layoutDescription", e.target.value)} maxLength={200} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="q">{lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}</Label>
              <Input id="q" type="text" placeholder={lang === "en" ? "e.g. Should I renovate this year?" : "例:这套房子今年能装修吗?"} value={form.question} onChange={(e) => set("question", e.target.value)} maxLength={200} />
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading ? (lang === "en" ? "Reading..." : "排盘中...") : (lang === "en" ? "Analyze My House" : "排盘我的家")}
            </Button>

            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {/* 结果: 飞星盘 + 关键方位 */}
      {meta && (
        <div className="space-y-4">
          {/* 元运 + 山向 */}
          <Card className="bg-brand/5 border-brand/30">
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-2">{lang === "en" ? "House snapshot" : "宅基速览"}</div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Zhai Gua" : "宅卦"}</div>
                  <div className="font-heading text-lg">{meta.zhaiGua}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Yun" : "元运"}</div>
                  <div className="font-heading text-lg">{meta.yunPeriod}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">{lang === "en" ? "Relation" : "山向关系"}</div>
                  <div className="font-heading text-sm">{meta.board.shanXiangRelation === "same" ? "同飞" : "不同飞"}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 飞星盘 3 个 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Flying Star Boards" : "玄空飞星盘"}</div>
              <div className="grid md:grid-cols-3 gap-4">
                {renderBoard(lang === "en" ? "Yun Pan (运盘)" : "运盘", meta.board.yunPan)}
                {renderBoard(lang === "en" ? "Mountain Pan (山星)" : "山星盘", meta.board.mountainPan)}
                {renderBoard(lang === "en" ? "Facing Pan (向星)" : "向星盘", meta.board.facingPan)}
              </div>
            </CardContent>
          </Card>

          {/* 关键方位 */}
          <div className="grid md:grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "Prosperous (当旺)" : "当旺位"}</div>
                <div className="font-heading text-4xl text-emerald-600 dark:text-emerald-400">{meta.prosperousDirection}</div>
                <p className="text-xs text-muted-foreground mt-1">{lang === "en" ? `Gong ${meta.prosperousGong} — most prosperous in ${meta.yunPeriod}` : `宫位 ${meta.prosperousGong} · ${meta.yunPeriod} 最旺方向`}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">{lang === "en" ? "3 Inauspicious" : "三大凶位"}</div>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-red-600 dark:text-red-400">五黄 (灾病)</span>
                    <span className="font-heading text-lg">{meta.wuHuangDirection}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-red-600 dark:text-red-400">二黑 (病符)</span>
                    <span className="font-heading text-lg">{meta.erHeiDirection}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-red-600 dark:text-red-400">七赤 (失令)</span>
                    <span className="font-heading text-lg">{meta.decliningDirection}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* AI 流式报告 */}
      {(interpretation || loading) && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
              <span>{lang === "en" ? "AI Reading by 堪舆子" : "AI 解读 · 堪舆子"}</span>
              {loading && <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />}
            </div>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
              {interpretation || (loading ? (lang === "en" ? "Reading..." : "排盘中...") : "")}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 重置 */}
      {showResults && !loading && (
        <div className="text-center">
          <Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setForm(EMPTY); }}>
            {lang === "en" ? "↻ Analyze again" : "↻ 再排一次"}
          </Button>
        </div>
      )}
    </div>
  );
}
