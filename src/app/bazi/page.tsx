import { BaziClient } from "./bazi-client";

export const metadata = {
  title: "八字命盘 — 问卦 mingli",
  description: "四柱八字排盘 · 大运流年 · AI 智能解盘",
};

export default function BaziPage() {
  return <BaziClient />;
}
