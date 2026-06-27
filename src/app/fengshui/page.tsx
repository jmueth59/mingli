"use client";

// 风水板块入口 — 八宅命卦 (主推) + 阳宅分析 (进阶) 双模式
// 复用 fengshui-client.tsx (八宅) + house-client.tsx (阳宅)

import { useState } from "react";
import { FengshuiClient } from "./fengshui-client";
import { HouseClient } from "./house-client";
import { useLang } from "@/lib/i18n";

type Mode = "bazhai" | "house";

export default function FengshuiPage() {
  const lang = useLang();
  const [mode, setMode] = useState<Mode>("bazhai");

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* Hero */}
      <div className="text-center mb-6">
        <div className="text-5xl mb-3">🏠</div>
        <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-2">
          {lang === "en" ? "Feng Shui" : "家居风水"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {lang === "en"
            ? "Ming gua + house layout analysis. Based on Bazhai Mirror + Flying Star."
            : "八宅命卦 + 阳宅飞星。基于《八宅明镜》+《沈氏玄空学》+ AI 堪舆解读。"}
        </p>
        <p className="text-xs text-brand mt-2">
          📍 {lang === "en" ? "Current: 九运 (2024-2043) · 当旺 9(离火)" : "当前: 九运 (2024-2043) · 当旺 9(离火)"}
        </p>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-2 mb-6 border-b border-border/40">
        <button
          onClick={() => setMode("bazhai")}
          className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
            mode === "bazhai"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {lang === "en" ? "① Bazhai Ming Gua (Personal)" : "① 八宅命卦 (个人)"}
        </button>
        <button
          onClick={() => setMode("house")}
          className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
            mode === "house"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {lang === "en" ? "② House Flying Star" : "② 阳宅飞星 (进阶)"}
        </button>
      </div>

      {/* Tab 内容 */}
      {mode === "bazhai" ? <FengshuiClient /> : <HouseClient />}

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === "en"
          ? "风水为辅, 人为为主. For cultural reference only, not professional advice."
          : "风水为辅, 人为为主。仅供文化参考, 不作专业决策依据。"}
      </div>
    </div>
  );
}
