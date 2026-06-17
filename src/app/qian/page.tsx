import { QianClient } from "./qian-client";

export const metadata = {
  title: "灵签 — 问卦 mingli",
  description: "传统灵签 + AI 智能解签 · 心诚则灵",
};

export default function QianPage() {
  return <QianClient />;
}
