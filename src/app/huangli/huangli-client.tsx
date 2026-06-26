"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLang } from "@/lib/i18n";
import type { HuangliResult } from "@/lib/huangli/huangli";

interface Props {
  initial: HuangliResult;
  initialDate: string;
}

export function HuangliClient({ initial, initialDate }: Props) {
  const lang = useLang();
  const [result, setResult] = useState(initial);
  const [dateStr, setDateStr] = useState(initialDate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchDate(date: string) {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/huangli?date=${date}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || '查询失败');
      setResult(data);
      const d = new Date(date);
      setDateStr(d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }));
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  function today() {
    const d = new Date();
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    fetchDate(ymd);
  }

  function shiftDay(delta: number) {
    const d = new Date();
    d.setDate(d.getDate() + delta);
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    fetchDate(ymd);
  }

  const luckColor = (luck: string) =>
    luck === '吉' ? 'text-emerald-400' : luck === '凶' ? 'text-red-400' : 'text-zinc-400';

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* 标题 + 日期切换 */}
      <div className="text-center mb-6">
        <div className="text-xs text-muted-foreground tracking-widest mb-1">{dateStr}</div>
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === 'en' ? "Today's Almanac" : '今日黄历'}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === 'en' ? '宜忌 · 时辰 · 冲煞 · 彭祖百忌' : '宜忌 · 时辰 · 冲煞 · 彭祖百忌'}
        </p>
        <div className="mt-3 flex items-center justify-center gap-2">
          <Button onClick={() => shiftDay(-1)} disabled={loading} variant="ghost" size="sm">← 昨天</Button>
          <Button onClick={today} disabled={loading} variant="outline" size="sm">{lang === 'en' ? 'Today' : '今日'}</Button>
          <Button onClick={() => shiftDay(1)} disabled={loading} variant="ghost" size="sm">明天 →</Button>
        </div>
      </div>

      {error && <div className="mb-4 text-sm text-destructive">{error}</div>}

      {/* 农历 + 干支 */}
      <Card className="mb-4 bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/30">
        <CardContent className="py-4">
          <div className="text-center">
            <div className="text-lg font-heading font-semibold text-amber-100">
              {result.lunar.yearInChinese}年 {result.lunar.monthInChinese}月 {result.lunar.dayInChinese}
            </div>
            <div className="text-xs text-amber-200/60 mt-1 font-mono">
              {result.lunar.ganzhi} · 五行 {result.wuxing}
            </div>
            <div className="text-xs text-amber-200/60 mt-1">
              {result.lunar.yearShengXiao}年 · 生肖 {result.lunar.dayShengXiao}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 宜忌 */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">宜</div>
              <div className="text-[10px] text-muted-foreground">Suitable</div>
            </div>
            <div className="text-sm leading-relaxed text-emerald-100/90">
              {result.yi.length > 0 ? result.yi.join(' · ') : '无'}
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold">忌</div>
              <div className="text-[10px] text-muted-foreground">Avoid</div>
            </div>
            <div className="text-sm leading-relaxed text-red-100/90">
              {result.ji.length > 0 ? result.ji.join(' · ') : '无'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 冲煞 + 28 宿 + 彭祖百忌 + 胎神 */}
      <Card className="mb-4">
        <CardContent className="py-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs text-muted-foreground mb-1">冲煞</div>
            <div className="font-semibold">{result.chong}</div>
            <div className="text-xs text-muted-foreground mt-0.5">煞{result.sha}方</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">28 宿</div>
            <div className="font-semibold">{result.xiu.name}宿</div>
            <div className={`text-xs mt-0.5 ${result.xiu.luck === '吉' ? 'text-emerald-400' : result.xiu.luck === '凶' ? 'text-red-400' : 'text-zinc-400'}`}>
              {result.xiu.luck}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-muted-foreground mb-1">彭祖百忌</div>
            <div className="text-xs leading-relaxed">{result.pengzu.gan}</div>
            <div className="text-xs leading-relaxed">{result.pengzu.zhi}</div>
          </div>
          {result.position.tai && (
            <div className="col-span-2">
              <div className="text-xs text-muted-foreground mb-1">胎神</div>
              <div className="text-xs">{result.position.tai} · 房母{result.position.fu}</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 12 时辰吉凶 */}
      <Card>
        <CardContent className="py-4">
          <div className="text-xs text-muted-foreground mb-3">12 时辰吉凶</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {result.hours.map((h) => (
              <div key={h.index} className="border border-border/40 rounded-md p-2 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-semibold">{h.zhi}时</div>
                  <div className={`font-mono ${luckColor(h.luck)}`}>{h.luck}</div>
                </div>
                <div className="text-[10px] text-muted-foreground mb-1">{h.range}</div>
                {h.yi.length > 0 && (
                  <div className="text-emerald-300/80 text-[10px] leading-relaxed">
                    宜 {h.yi.slice(0, 2).join('、')}
                  </div>
                )}
                {h.ji.length > 0 && (
                  <div className="text-red-300/80 text-[10px] leading-relaxed">
                    忌 {h.ji.slice(0, 2).join('、')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === 'en' ? 'Based on traditional Chinese almanac' : '基于传统老黄历，仅供文化参考'}
      </div>
    </div>
  );
}
