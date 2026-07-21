import { YinyuanClient } from './yinyuan-client';

export const metadata = {
  title: { absolute: '姻缘关系参考 · 四柱咸池查法 — 问卦 mingli' },
  description: '按年支、日支对照四柱咸池符号与未来五年地支,不预测对象外貌、相遇时间或婚期。',
};

export default function YinyuanPage() {
  return <YinyuanClient />;
}
