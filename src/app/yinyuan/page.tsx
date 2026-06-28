import { YinyuanClient } from './yinyuan-client';

export const metadata = {
  // 用 absolute 跳过 layout template, 避免 SITE_NAME 重复
  title: { absolute: '红线测算 · 问卦 mingli' },
  description: '你的正缘画像 · 何时相遇 · 月老指引。融合八字命理 + 五行生克 + AI 解读',
};

export default function YinyuanPage() {
  return <YinyuanClient />;
}
