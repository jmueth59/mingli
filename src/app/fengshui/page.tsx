import { FengshuiClient } from './fengshui-client';

export const metadata = {
  title: '八宅命卦 · 问卦 mingli',
  description: '你的命卦 + 宜居方位 + 四吉四凶方。基于传统八宅明镜 + AI 堪舆解读',
};

export default function FengshuiPage() {
  return <FengshuiClient />;
}
