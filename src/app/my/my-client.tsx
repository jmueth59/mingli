"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toTraditional, useLang, t, type Lang } from "@/lib/i18n";

interface ReadingItem {
  id: string;
  kind: string;
  question: string;
  unlocked: boolean;
  hasInterpretation: boolean;
  createdAt: string;
  summary: string;
}

interface Props {
  user: { nickname: string | null; email: string | null };
  readings: ReadingItem[];
}

export function MyClient({ user, readings: initial }: Props) {
  const lang = useLang();
  const [readings] = useState(initial);
  const [selected, setSelected] = useState<ReadingItem | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const c = (zh: string, en: string) => lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;

  async function openDetail(item: ReadingItem) {
    setSelected(item);
    setDetail(null);
    setDetailError(null);
    setLoading(true);
    try {
      const r = await fetch(`/api/readings/${item.id}`);
      const data = await r.json();
      if (r.ok) setDetail(data);
      else setDetailError(data.error || c("无法读取这条记录", "Unable to load this reading"));
    } catch {
      setDetailError(c("无法读取这条记录", "Unable to load this reading"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-3xl">{t(lang, "page.my.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {user.nickname || user.email} · {c(`共 ${readings.length} 条`, `${readings.length} readings`)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/hexagram"><Button variant="outline" size="sm">{kindLabel("hexagram", lang)}</Button></Link>
          <Link href="/qian"><Button variant="outline" size="sm">{kindLabel("qian", lang)}</Button></Link>
          <Link href="/ziwei"><Button variant="outline" size="sm">{kindLabel("ziwei", lang)}</Button></Link>
          <Link href="/bazi"><Button variant="outline" size="sm">{kindLabel("bazi", lang)}</Button></Link>
          <Link href="/naming"><Button variant="outline" size="sm">{kindLabel("naming", lang)}</Button></Link>
          <Link href="/yinyuan"><Button variant="outline" size="sm">{kindLabel("yinyuan", lang)}</Button></Link>
          <Link href="/fengshui"><Button variant="outline" size="sm">{kindLabel("fengshui", lang)}</Button></Link>
          <Link href="/dream"><Button variant="outline" size="sm">{kindLabel("dream", lang)}</Button></Link>
        </div>
      </div>

      {readings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">{t(lang, "page.my.empty")}</p>
            <Link href="/hexagram"><Button>{t(lang, "page.my.firstCast")}</Button></Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {readings.map((r) => (
            <button key={r.id} type="button" className="w-full text-left" onClick={() => openDetail(r)}>
              <Card className="transition-colors hover:border-brand/50">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-brand/15 text-brand">
                          {kindLabel(r.kind, lang)}
                        </span>
                        {r.hasInterpretation ? (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/15 text-green-500">{t(lang, "page.my.hasReading")}</span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-500">{t(lang, "page.my.locked")}</span>
                        )}
                      </div>
                      <CardTitle className="text-base truncate">{recordText(r.summary || r.question, lang)}</CardTitle>
                      <CardDescription className="line-clamp-1 mt-1">{recordText(r.question, lang)}</CardDescription>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(r.createdAt).toLocaleDateString(lang === "en" ? "en-US" : lang === "zh-TW" ? "zh-TW" : "zh-CN")}
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setSelected(null)}>
          <div className="bg-card border border-border/60 rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-border/40 flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand/15 text-brand mb-2 inline-block">
                  {kindLabel(selected.kind, lang)}
                </span>
                <h3 className="font-heading text-lg font-semibold truncate">{recordText(selected.question, lang)}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(selected.createdAt).toLocaleString(lang === "en" ? "en-US" : lang === "zh-TW" ? "zh-TW" : "zh-CN")}
                </p>
              </div>
              <button
                type="button"
                aria-label={c("关闭", "Close")}
                onClick={() => setSelected(null)}
                className="text-muted-foreground hover:text-foreground text-2xl leading-none"
              >×</button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">{t(lang, "common.loading")}</div>
              ) : detail ? (
                <div className="space-y-4 text-sm leading-relaxed">
                  {selected.kind === 'hexagram' && (
                    <>
                      {detail.payload?.guaci && (
                        <div>
                          <div className="text-xs text-muted-foreground mb-1">{c("卦辞", "Hexagram text")}</div>
                          <div className="font-serif">{recordText(detail.payload.guaci, lang)}</div>
                        </div>
                      )}
                      {detail.payload?.yaoci && detail.payload.yaoci.length > 0 && (
                        <div>
                          <div className="text-xs text-muted-foreground mb-2">{c("爻辞", "Line texts")}</div>
                          <div className="space-y-1">
                            {detail.payload.yaoci.map((y: any, i: number) => (
                              <div key={i} className="text-xs">
                                <span className="text-muted-foreground mr-2">{c(`第 ${y.position + 1} 爻：`, `Line ${y.position + 1}:`)}</span>
                                {recordText(y.text, lang)}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {detail.interpretation && (
                    <div>
                      <div className="text-xs text-muted-foreground mb-2">{c("AI 解读", "AI reading")}</div>
                      <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif">
                        {recordText(detail.interpretation, lang)}
                      </div>
                    </div>
                  )}
                </div>
              ) : detailError ? (
                <div className="text-center py-8 text-destructive">{detailError}</div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">{t(lang, "common.error")}</div>
              )}
            </div>

            {detail && !detail.interpretation && (
              <div className="p-4 border-t border-border/40 bg-muted/30">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs text-muted-foreground">{c("这条记录还没有 AI 解读。", "This record does not have an AI reading yet.")}</p>
                  <Link href="/pricing">
                    <Button size="sm" variant="outline">{c("查看订阅", "View subscription")}</Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function kindLabel(kind: string, lang: Lang) {
  const labels: Record<string, { zh: string; en: string }> = {
    hexagram: { zh: "周易", en: "I Ching" },
    qian: { zh: "灵签", en: "Fortune Stick" },
    ziwei: { zh: "紫微", en: "Zi Wei" },
    bazi: { zh: "八字", en: "Ba Zi" },
    naming: { zh: "起名", en: "Naming" },
    yinyuan: { zh: "姻缘", en: "Relationship" },
    fengshui: { zh: "风水", en: "Feng Shui" },
    dream: { zh: "解梦", en: "Dream" },
  };
  const label = labels[kind] || { zh: "解读", en: "Reading" };
  return lang === "en" ? label.en : lang === "zh-TW" ? toTraditional(label.zh) : label.zh;
}

function recordText(value: unknown, lang: Lang) {
  const text = typeof value === "string" ? value : String(value || "");
  return lang === "zh-TW" ? toTraditional(text) : text;
}
