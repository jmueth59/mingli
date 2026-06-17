import { NamingClient } from "./naming-client";

export const metadata = {
  title: "智能起名 — 问卦 mingli",
  description: "基于生辰八字喜用神 + 三才五格 · 给新生儿起名",
};

export default function NamingPage() {
  return <NamingClient />;
}
