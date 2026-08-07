"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { BaziFengshuiClient } from "./bazi-client";
import { DateClient } from "./date-client";
import { FengshuiClient } from "./fengshui-client";
import { FlyingStarClient } from "./flying-star-client";
import { localText } from "./fengshui-stream";
import { HouseClient } from "./house-client";
import { ShaClient } from "./sha-client";

type Mode = "bazhai" | "house" | "flying-star" | "date" | "sha" | "bazi";

export function FengshuiShellClient() {
  const lang = useLang();
  const [mode, setMode] = useState<Mode>("bazhai");
  const tabs: Array<{ key: Mode; label: string }> = [
    { key: "bazhai", label: localText(lang, "命卦参考", "命卦參考", "Life Gua") },
    { key: "house", label: localText(lang, "阳宅核对", "陽宅核對", "Residence Check") },
    { key: "flying-star", label: localText(lang, "流年飞星", "流年飛星", "Annual Stars") },
    { key: "date", label: localText(lang, "日期结构", "日期結構", "Calendar Structure") },
    { key: "sha", label: localText(lang, "空间观察", "空間觀察", "Space Observation") },
    { key: "bazi", label: localText(lang, "五行主题", "五行主題", "Element Theme") },
  ];

  return (
    <main className="container mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6 text-center">
        <h1 className="font-heading text-3xl font-semibold md:text-4xl">
          {localText(lang, "家居风水", "家居風水", "Feng Shui")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {localText(lang, "传统分类与现实空间核对", "傳統分類與現實空間核對", "Traditional references with real-world space checks")}
        </p>
      </header>

      <div className="mb-6 flex overflow-x-auto border-b border-border/50" role="tablist" data-guest-allow>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={mode === tab.key}
            onClick={() => setMode(tab.key)}
            className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm transition-colors ${
              mode === tab.key ? "border-brand text-brand" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {mode === "bazhai" && <FengshuiClient />}
      {mode === "house" && <HouseClient />}
      {mode === "flying-star" && <FlyingStarClient />}
      {mode === "date" && <DateClient />}
      {mode === "sha" && <ShaClient />}
      {mode === "bazi" && <BaziFengshuiClient />}

      <p className="py-7 text-center text-xs text-muted-foreground">
        {localText(
          lang,
          "仅作传统文化与空间观察参考，不替代建筑、安全、医疗、财务或其他专业意见。",
          "僅作傳統文化與空間觀察參考，不替代建築、安全、醫療、財務或其他專業意見。",
          "For cultural and spatial-reference use only; not a substitute for professional advice."
        )}
      </p>
    </main>
  );
}
