"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLang, t } from "@/lib/i18n";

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
  const [readings, setReadings] = useState(initial);
  const [selected, setSelected] = useState<ReadingItem | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function openDetail(item: ReadingItem) {
    setSelected(item);
    setDetail(null);
    setLoading(true);
    try {
      const r = await fetch(`/api/readings/${item.id}`);
      const data = await r.json();
      if (r.ok) setDetail(data);
    } finally {
      setLoading(false);
    }
  }

  async function unlock() {
    if (!selected) return;
    setLoading(true);
    try {
      // 走真 checkout 流程 (Day 9d): 创本地订单 → 跳 /pay/[orderId] → 模拟支付 → 解锁
      const r = await fetch('/api/payment/local-checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ readingId: selected.id }),
      });
      const data = await r.json();
      if (!r.ok) {
        alert(data.error || '创建订单失败');
        return;
      }
      window.location.href = data.url;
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
            {user.nickname || user.email} · 共 {readings.length} 条
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/hexagram"><Button variant="outline" size="sm">周易</Button></Link>
          <Link href="/qian"><Button variant="outline" size="sm">灵签</Button></Link>
          <Link href="/ziwei"><Button variant="outline" size="sm">紫微</Button></Link>
          <Link href="/bazi"><Button variant="outline" size="sm">八字</Button></Link>
          <Link href="/naming"><Button variant="outline" size="sm">起名</Button></Link>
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
            <Card key={r.id} className="hover:border-brand/50 transition-colors cursor-pointer" onClick={() => openDetail(r)}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-brand/15 text-brand">
                        {r.kind === 'hexagram' ? '周易' : '紫微'}
                      </span>
                      {r.unlocked ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/15 text-green-500">{t(lang, "page.my.unlocked")}</span>
                      ) : r.hasInterpretation ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-500">{t(lang, "page.my.locked")}</span>
                      ) : null}
                    </div>
                    <CardTitle className="text-base truncate">{r.summary || r.question}</CardTitle>
                    <CardDescription className="line-clamp-1 mt-1">{r.question}</CardDescription>
                  </div>
                  <div className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(r.createdAt).toLocaleDateString('zh-CN')}
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setSelected(null)}>
          <div className="bg-card border border-border/60 rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-border/40 flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand/15 text-brand mb-2 inline-block">
                  {selected.kind === 'hexagram' ? '周易' : '紫微'}
                </span>
                <h3 className="font-heading text-lg font-semibold truncate">{selected.question}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(selected.createdAt).toLocaleString('zh-CN')}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-2xl leading-none">×</button>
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
                          <div className="text-xs text-muted-foreground mb-1">卦辞</div>
                          <div className="font-serif">{detail.payload.guaci}</div>
                        </div>
                      )}
                      {detail.payload?.yaoci && detail.payload.yaoci.length > 0 && (
                        <div>
                          <div className="text-xs text-muted-foreground mb-2">爻辞</div>
                          <div className="space-y-1">
                            {detail.payload.yaoci.map((y: any, i: number) => (
                              <div key={i} className="text-xs">
                                <span className="text-muted-foreground mr-2">第{y.position + 1}爻:</span>
                                {y.text}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {detail.interpretation && (
                    <div>
                      <div className="text-xs text-muted-foreground mb-2">AI 解读</div>
                      <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-serif">
                        {detail.interpretation}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">{t(lang, "common.error")}</div>
              )}
            </div>

            {detail && !selected.unlocked && detail.interpretation && (
              <div className="p-4 border-t border-border/40 bg-muted/30">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs text-muted-foreground">
                    {t(lang, "page.my.previewHint")}
                  </p>
                  <Button onClick={unlock} size="sm" className="bg-brand text-brand-foreground">
                    {t(lang, "page.my.unlockBtn")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
