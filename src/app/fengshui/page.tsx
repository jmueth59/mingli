// 风水板块入口 — Server Component (导出 metadata + 渲染 client shell)
// client 逻辑在 ./fengshui-shell-client.tsx (6 tab 切换)

import { pageMetadata } from '@/lib/seo';
import { FengshuiShellClient } from './fengshui-shell-client';

export const metadata = pageMetadata('fengshui');

export default function FengshuiPage() {
  return <FengshuiShellClient />;
}
