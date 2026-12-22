import { QianClient } from "./qian-client";
import { ToolIntro } from "@/components/tool-intro";
import { ContentLinkStrip } from "@/components/content/content-ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("qian");

export default function QianPage() {
  return (
    <>
      <ToolIntro outputZh="灵签：50 支文化签诗抽签与 AI 解签" outputEn="Fortune sticks: draw from 50 cultural verses with AI reading" noteZh="抽签免费 · AI 解签扣 1 次（Pro 不扣）" noteEn="Drawing is free · AI reading 1 credit (Pro unlimited)" />
      <ContentLinkStrip href="/lingqian" labelZh="查 50 支签诗详解 →" labelEn="Browse all 50 verses →" />
      <QianClient />
    </>
  );
}
