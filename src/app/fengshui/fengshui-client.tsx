"use client";

// 八宅命卦 — 客户端
// 输入: 性别 + 出生年份 + (可选) 房屋朝向 + (可选) 问题
// 输出: 命卦 + 4 吉位 + 4 凶位 + AI 流式 4 段解读

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import type { BazhaiResult } from "@/lib/fengshui/types";

interface FormState {
  gender: "male" | "female";
  year: string;
  houseFacing: "" | "北" | "南" | "东" | "西" | "东南" | "西南" | "东北" | "西北";
  question: string;
}

const EMPTY: FormState = {
  gender: "female",
  year: "",
  houseFacing: "",
  question: "",
};

const JI_DESCRIPTIONS: Record<string, string> = {
  生气: "旺财 · 宜主卧/书房/财位",
  延年: "旺婚姻 · 宜夫妻卧室",
  天医: "利健康 · 宜老人房/病人静养",
  伏位: "平稳 · 宜储物/次卧",
};

const XIONG_DESCRIPTIONS: Record<string, string> = {
  祸害: "主小人/破财 · 忌财位/书房",
  六煞: "主烂桃花 · 忌卧室",
  五鬼: "主火灾口舌 · 忌厨房/电器",
  绝命: "最凶 · 忌主卧/门口 · 宜厕所储物",
};

export function FengshuiClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<BazhaiResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [key]: v }));
  }

  async function submit() {
    setError(null);
    const year = parseInt(form.year);
    if (!year) {
      setError(lang === "en" ? "Please enter your birth year" : "请输入出生年份");
      return;
    }
    if (year < 1900 || year > 2100) {
      setError(lang === "en" ? "Year should be 1900-2100" : "年份应在 1900-2100 之间");
      return;
    }
    setLoading(true);
    setMeta(null);
    setInterpretation("");
    try {
      const r = await fetch("/api/fengshui/bazhai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          year,
          gender: form.gender,
          houseFacing: form.houseFacing || undefined,
          question: form.question.trim() || undefined,
        }),
      });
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

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* Hero */}
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">🏠</div>
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === "en" ? "Bazhai Ming Gua" : "八宅命卦"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === "en"
            ? "Your destiny gua + ideal home orientation + 4 auspicious + 4 inauspicious directions."
            : "你的命卦 · 宜居方位 · 四吉四凶。基于传统八宅明镜 + 江南三元世家堪舆子解读。"}
        </p>
        <p className="text-xs text-brand mt-2">
          📍 {lang === "en" ? "Current: 九运 (2024-2043)" : "当前: 九运 (2024-2043) · 当旺 9(离火)"}
        </p>
      </div>

      {/* Form */}
      {!showResults && (
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-5">
            <div className="space-y-2">
              <Label>{lang === "en" ? "Your gender" : "你的性别"}</Label>
              <div className="flex gap-2">
                <Button type="button" variant={form.gender === "female" ? "default" : "outline"} className={form.gender === "female" ? "flex-1 bg-brand text-brand-foreground" : "flex-1"} onClick={() => set("gender", "female")} size="sm">
                  ♀ {lang === "en" ? "Female" : "女"}
                </Button>
                <Button type="button" variant={form.gender === "male" ? "default" : "outline"} className={form.gender === "male" ? "flex-1 bg-brand text-brand-foreground" : "flex-1"} onClick={() => set("gender", "male")} size="sm">
                  ♂ {lang === "en" ? "Male" : "男"}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="y">{lang === "en" ? "Birth year (公历)" : "出生年份 (公历)"}</Label>
              <Input id="y" type="number" placeholder="1990" value={form.year} onChange={(e) => set("year", e.target.value)} maxLength={4} />
            </div>

            <div className="space-y-2">
              <Label>{lang === "en" ? "House facing direction (optional)" : "房屋朝向 (可选)"}</Label>
              <Select value={String(form.houseFacing)} onValueChange={(v) => set("houseFacing", v as FormState["houseFacing"])}>
                <SelectTrigger><SelectValue placeholder={lang === "en" ? "Select if known" : "知道就选"} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="北">{lang === "en" ? "North" : "北 (坐北朝南 = 坎宅)"}</SelectItem>
                  <SelectItem value="南">{lang === "en" ? "South" : "南 (坐南朝北 = 离宅)"}</SelectItem>
                  <SelectItem value="东">{lang === "en" ? "East" : "东 (坐东朝西 = 震宅)"}</SelectItem>
                  <SelectItem value="西">{lang === "en" ? "West" : "西 (坐西朝东 = 兑宅)"}</SelectItem>
                  <SelectItem value="东南">{lang === "en" ? "Southeast" : "东南 (坐东南 = 巽宅)"}</SelectItem>
                  <SelectItem value="西南">{lang === "en" ? "Southwest" : "西南 (坐西南 = 坤宅)"}</SelectItem>
                  <SelectItem value="东北">{lang === "en" ? "Northeast" : "东北 (坐东北 = 艮宅)"}</SelectItem>
                  <SelectItem value="西北">{lang === "en" ? "Northwest" : "西北 (坐西北 = 乾宅)"}</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {lang === "en" ? "Don't know? Leave blank — we'll recommend based on your minggua." : "不知道就空着 — 我们会根据命卦推荐。"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="q">{lang === "en" ? "Your question (optional)" : "想问的事 (可选)"}</Label>
              <Input id="q" type="text" placeholder={lang === "en" ? "e.g. Should I buy this apartment?" : "例:这套房子我能买吗?"} value={form.question} onChange={(e) => set("question", e.target.value)} maxLength={200} />
            </div>

            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" size="lg">
              {loading ? (lang === "en" ? "Reading..." : "解读中...") : `🏠 ${lang === "en" ? "Read My Ming Gua" : "测算我的命卦"}`}
            </Button>

            {error && <div className="text-sm text-destructive">{error}</div>}
          </CardContent>
        </Card>
      )}

      {/* 结构化数据卡 */}
      {meta && (
        <div className="space-y-4 mb-6">
          {/* 命卦速览 */}
          <Card className="bg-brand/5 border-brand/30">
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-2">{lang === "en" ? "Your Ming Gua snapshot" : "命卦速览"}</div>
              <div className="flex items-baseline gap-3 mb-3">
                <div className="font-heading text-5xl">{meta.mingguaName}</div>
                <div className="text-sm text-muted-foreground">({meta.minggua}) · {meta.group === "east" ? "东四命" : "西四命"}</div>
              </div>
              <div className="text-xs text-muted-foreground">
                📍 {meta.currentYun.period} · {lang === "en" ? "most prosperous star: 9 (Fire)" : "当旺星: 9(离火)"}
              </div>
            </CardContent>
          </Card>

          {/* 宜居方位 */}
          <Card>
            <CardContent className="pt-5">
              <div className="text-xs text-muted-foreground mb-3">🎯 {lang === "en" ? "Suitable house orientations" : "适合的住宅坐向"}</div>
              <div className="flex flex-wrap gap-2 mb-3">
                {meta.suitableHouseFacings.map((g) => (
                  <span key={g} className="text-xs px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-500/30">{g}</span>
                ))}
              </div>
              <div className="text-xs text-muted-foreground mb-2">{lang === "en" ? "Avoid:" : "避开:"}</div>
              <div className="flex flex-wrap gap-2">
                {meta.unsuitableHouseFacings.map((g) => (
                  <span key={g} className="text-xs px-3 py-1 rounded-full bg-red-500/10 text-red-700 dark:text-red-300 font-medium border border-red-500/20">{g}</span>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 4 吉 4 凶 */}
          <div className="grid md:grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">✨ {lang === "en" ? "4 Auspicious" : "四吉位"}</div>
                <div className="space-y-2">
                  {(["生气", "延年", "天医", "伏位"] as const).map((k) => (
                    <div key={k} className="flex items-center justify-between text-sm">
                      <div>
                        <div className="font-medium">{k}位</div>
                        <div className="text-xs text-muted-foreground">{JI_DESCRIPTIONS[k]}</div>
                      </div>
                      <div className="font-heading text-xl">{meta.fourJiFang[k]}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground mb-3">⚠️ {lang === "en" ? "4 Inauspicious" : "四凶位"}</div>
                <div className="space-y-2">
                  {(["祸害", "六煞", "五鬼", "绝命"] as const).map((k) => (
                    <div key={k} className="flex items-center justify-between text-sm">
                      <div>
                        <div className="font-medium">{k}位</div>
                        <div className="text-xs text-muted-foreground">{XIONG_DESCRIPTIONS[k]}</div>
                      </div>
                      <div className="font-heading text-xl">{meta.fourXiongFang[k]}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* AI 流式报告 */}
      {(interpretation || loading) && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
              <span>{lang === "en" ? "AI Reading by 堪舆子" : "AI 解读 · 堪舆子"}</span>
              {loading && <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />}
            </div>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif leading-relaxed">
              {interpretation || (loading ? (lang === "en" ? "Reading..." : "解读中...") : "")}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 重置 */}
      {showResults && !loading && (
        <div className="text-center">
          <Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setForm(EMPTY); }}>
            {lang === "en" ? "↻ Read again" : "↻ 再测一次"}
          </Button>
        </div>
      )}

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === "en"
          ? "风水为辅, 人为为主. For cultural reference only, not professional advice."
          : "风水为辅, 人为为主。仅供文化参考, 不作专业决策依据。"}
      </div>
    </div>
  );
}
