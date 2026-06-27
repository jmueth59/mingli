"use client";

// 风水板块入口 — 八宅命卦 + 阳宅飞星 + 择日 + 煞气识别 4 模式
// 复用 fengshui-client.tsx (八宅) + house-client.tsx (阳宅) + date-client.tsx (择日) + sha-client.tsx (煞气)

import { useState } from "react";
import { FengshuiClient } from "./fengshui-client";
import { HouseClient } from "./house-client";
import { DateClient } from "./date-client";
import { ShaClient } from "./sha-client";
import { useLang } from "@/lib/i18n";

type Mode = "bazhai" | "house" | "date" | "sha";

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
            ? "Bazhai · Flying Star · Date Selection · Sha Qi. Based on Bazhai Mirror + Flying Star + Date Selection + traditional form theory."
            : "八宅命卦 + 玄空飞星 + 择日 + 煞气识别。基于《八宅明镜》+《沈氏玄空学》+《协纪辨方书》+ 峦头形势 + AI 堪舆解读。"}
        </p>
        <p className="text-xs text-brand mt-2">
          📍 {lang === "en" ? "Current: 九运 (2024-2043) · 当旺 9(离火)" : "当前: 九运 (2024-2043) · 当旺 9(离火)"}
        </p>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-1 mb-6 border-b border-border/40 overflow-x-auto">
        <button
          onClick={() => setMode("bazhai")}
          className={`px-3 py-2 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
            mode === "bazhai"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {lang === "en" ? "① Bazhai" : "① 八宅命卦"}
        </button>
        <button
          onClick={() => setMode("house")}
          className={`px-3 py-2 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
            mode === "house"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {lang === "en" ? "② Flying Star" : "② 阳宅飞星"}
        </button>
        <button
          onClick={() => setMode("date")}
          className={`px-3 py-2 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
            mode === "date"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {lang === "en" ? "③ Date" : "③ 择日"}
        </button>
        <button
          onClick={() => setMode("sha")}
          className={`px-3 py-2 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
            mode === "sha"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {lang === "en" ? "④ Sha Qi" : "④ 煞气识别"}
        </button>
      </div>

      {/* Tab 内容 */}
      {mode === "bazhai" ? <FengshuiClient /> : mode === "house" ? <HouseClient /> : mode === "date" ? <DateClient /> : <ShaClient />}

      <div className="text-center text-xs text-muted-foreground/60 py-6">
        {lang === "en"
          ? "风水为辅, 人为为主. For cultural reference only, not professional advice."
          : "风水为辅, 人为为主。仅供文化参考, 不作专业决策依据。"}
      </div>
    </div>
  );
}
