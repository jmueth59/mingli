// 风水板块入口 — Server Component (导出 metadata + 渲染 client shell)
// client 逻辑在 ./fengshui-shell-client.tsx (6 tab 切换)

import { pageMetadata } from '@/lib/seo';
import { FengshuiShellClient } from './fengshui-shell-client';
import { ToolIntro } from "@/components/tool-intro";

export const metadata = pageMetadata('fengshui');

export default function FengshuiPage() {
  return (
    <>
      <ToolIntro outputZh="风水：八宅命卦、住宅坐向与空间核对" outputEn="Feng shui: Bazhai, home orientation and space checklist" noteZh="浏览免费 · 每个 tab 的 AI 解读独立扣 1 次（Pro 不扣）" noteEn="Browsing free · each tab's AI reading uses 1 credit (Pro unlimited)" />
      <FengshuiShellClient />
    </>
  );
}
