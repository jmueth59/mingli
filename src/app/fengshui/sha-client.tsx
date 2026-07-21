"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ReviewPriority, ShaHit, ShaResult } from "@/lib/fengshui/sha";
import { toTraditional, useLang } from "@/lib/i18n";
import { localText, postFengshuiStream } from "./fengshui-stream";

interface FormState { description: string; question: string }
const EMPTY: FormState = { description: "", question: "" };

const PRIORITY_STYLE: Record<ReviewPriority | "none", string> = {
  high: "border-amber-500/40 bg-amber-500/10",
  medium: "border-jade/30 bg-jade/5",
  low: "border-border/70 bg-muted/20",
  none: "border-border/70 bg-muted/20",
};

const EN_HITS: Record<string, { label: string; observation: string; check: string }> = {
  路冲: { label: "Road alignment", observation: "A road axis may align directly with an entrance or window.", check: "Check traffic speed, flow, night lighting, noise, distance, and pedestrian safety." },
  楼间窄缝: { label: "Narrow building gap", observation: "A narrow gap between buildings may face a main opening.", check: "Record wind, glare, daylight, and noise at different times." },
  建筑尖角: { label: "Visible building edge", observation: "A building edge or projection may enter the main sightline.", check: "Check actual effects on daylight, glare, privacy, and visibility." },
  弯道或高架外侧: { label: "Outer bend or overpass", observation: "The space may sit near the outside of a road bend or elevated road.", check: "Review barriers, vehicle risk, vibration, exhaust, glare, and night noise." },
  车库出入口: { label: "Garage entrance", observation: "A garage entrance may face a living area.", check: "Observe headlights, exhaust, noise, pedestrian routes, and ventilation during peak periods." },
  枯树: { label: "Dead or unstable tree", observation: "A dead or structurally unstable tree may be nearby.", check: "Ask the property manager or a qualified arborist to assess failure risk." },
  门窗直通: { label: "Direct door-window line", observation: "The entrance and another opening may form a direct path.", check: "Check drafts, privacy, comfort, and cooling or heating loss." },
  卫生间邻近主要空间: { label: "Bathroom beside a main space", observation: "A bathroom may adjoin an entrance, bedroom, or main activity area.", check: "Inspect waterproofing, ventilation, odors, drains, leaks, mold, and pipe noise." },
  厨卫相邻: { label: "Kitchen beside bathroom", observation: "Kitchen and bathroom spaces may adjoin or face each other.", check: "Check separate ventilation, waterproofing, hygiene, and maintenance access." },
  梁位邻近睡眠区: { label: "Beam near sleeping area", observation: "A beam may be close to a bed or activity area.", check: "Measure clearance and check collision, maintenance, and visual-comfort concerns." },
  镜面正对睡眠区: { label: "Mirror facing sleeping area", observation: "A mirror may reflect the bed or a night light source.", check: "Check actual glare, reflection, and privacy effects at night." },
};

function display(value: string, lang: string) {
  return lang === "zh-TW" ? toTraditional(value) : value;
}

export function ShaClient() {
  const lang = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<ShaResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const description = form.description.trim();
    if (description.length < 10) {
      setError(localText(lang, "请至少输入 10 个字的现场描述。", "請至少輸入 10 個字的現場描述。", "Enter at least 10 characters of site description."));
      return;
    }
    setLoading(true);
    setError(null);
    setMeta(null);
    setInterpretation("");
    try {
      await postFengshuiStream<ShaResult>({
        url: "/api/fengshui/sha",
        lang,
        body: { description, question: form.question.trim() || undefined },
        onMeta: setMeta,
        onText: setInterpretation,
      });
    } catch (caught) {
      setError(String(caught instanceof Error ? caught.message : caught));
    } finally {
      setLoading(false);
    }
  }

  function hitContent(hit: ShaHit) {
    if (lang === "en") return EN_HITS[hit.traditionalLabel] || { label: "Observation", observation: "The submitted text matched a review label.", check: "Verify the condition on site." };
    return {
      label: display(hit.traditionalLabel, lang),
      observation: display(hit.observation, lang),
      check: display(hit.practicalChecks.join("；"), lang),
    };
  }

  return (
    <div className="space-y-6">
      {!meta && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            <div>
              <Label htmlFor="space-description" className="mb-2 block">{localText(lang, "户型与周边描述", "戶型與周邊描述", "Layout and surroundings")}</Label>
              <textarea
                id="space-description"
                className="min-h-40 w-full border border-input bg-background px-3 py-2 text-sm"
                maxLength={1000}
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder={localText(lang, "例：大门正对一条直路，卧室墙后是卫生间，客厅有横梁。", "例：大門正對一條直路，臥室牆後是衛生間，客廳有橫樑。", "Example: A straight road faces the entrance; a bathroom adjoins the bedroom wall; a beam crosses the living room.")}
              />
              <p className="mt-1 text-right text-xs text-muted-foreground">{form.description.length} / 1000</p>
            </div>
            <div>
              <Label htmlFor="space-question" className="mb-2 block">{localText(lang, "关注点（可选）", "關注點（可選）", "Focus (optional)")}</Label>
              <Input id="space-question" maxLength={200} value={form.question} onChange={(event) => setForm((current) => ({ ...current, question: event.target.value }))} />
              <p className="mt-1 text-right text-xs text-muted-foreground">{form.question.length} / 200</p>
            </div>
            <Button onClick={submit} disabled={loading} className="w-full bg-brand text-brand-foreground" size="lg">
              {loading ? localText(lang, "匹配中…", "匹配中…", "Matching…") : localText(lang, "生成空间观察清单", "生成空間觀察清單", "Generate observation checklist")}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {meta && (
        <div className="space-y-4">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="pt-5">
              <div className="flex items-end justify-between gap-4">
                <div><p className="text-xs text-muted-foreground">{localText(lang, "文本命中数", "文字命中數", "Text matches")}</p><p className="mt-1 font-heading text-3xl">{meta.hitCount}</p></div>
                <p className="max-w-md text-right text-xs text-muted-foreground">{localText(lang, "关键词命中不等于现场诊断，也不证明因果或结果。", "關鍵詞命中不等於現場診斷，也不證明因果或結果。", "A keyword match is not a site diagnosis and does not prove causation or outcomes.")}</p>
              </div>
            </CardContent>
          </Card>

          {meta.hits.length ? meta.hits.map((hit) => {
            const content = hitContent(hit);
            return (
              <section key={hit.traditionalLabel} className={`border p-4 ${PRIORITY_STYLE[hit.reviewPriority]}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-lg">{content.label}</h2>
                  <span className="text-xs text-muted-foreground">{localText(lang, "核对优先级", "核對優先級", "Review priority")}: {hit.reviewPriority}</span>
                </div>
                <p className="mt-2 text-sm leading-6">{content.observation}</p>
                <p className="mt-3 border-t border-border/50 pt-3 text-xs leading-5 text-muted-foreground">{content.check}</p>
              </section>
            );
          }) : (
            <div className="border border-border/60 p-5 text-sm text-muted-foreground">{localText(lang, "当前文本没有命中已登记关键词；这不代表现场不存在需要检查的问题。", "目前文字沒有命中已登記關鍵詞；這不代表現場不存在需要檢查的問題。", "The text did not match a registered keyword; this does not mean the site has nothing to inspect.")}</div>
          )}
        </div>
      )}

      {(interpretation || loading) && <Card><CardContent className="pt-6"><div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><span>{localText(lang, "AI 观察摘要", "AI 觀察摘要", "AI observation summary")}</span>{loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />}</div><div className="whitespace-pre-wrap font-serif text-sm leading-7">{interpretation || localText(lang, "准备中…", "準備中…", "Preparing…")}</div></CardContent></Card>}
      {meta && error && <p className="text-sm text-destructive">{error}</p>}
      {meta && !loading && <div className="text-center"><Button variant="outline" onClick={() => { setMeta(null); setInterpretation(""); setError(null); }}>{localText(lang, "重新观察", "重新觀察", "Start over")}</Button></div>}
    </div>
  );
}
