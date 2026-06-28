// 把 AI 输出按 4 段标题切成结构化数据
// 试读 30% 靠这个实现:返回前 1.5 段
// 多 mode 通用: 灵签 / 紫微 / 八字 / 起名

import { FENGSHUI_BAZHAI_SECTIONS, FENGSHUI_HOUSE_SECTIONS, FENGSHUI_DATE_SECTIONS, FENGSHUI_SHA_SECTIONS, FENGSHUI_BAZI_SECTIONS } from '@/lib/fengshui/prompts';

export const SECTIONS = [
  { key: 'overview', title: '【卦象直读】', label: '卦象直读' },
  { key: 'master', title: '【倪师注解】', label: '倪师注解' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动建议】', label: '行动建议' },
] as const;

export const QIAN_SECTIONS = [
  { key: 'overview', title: '【签诗直读】', label: '签诗直读' },
  { key: 'master', title: '【签意解读】', label: '签意解读' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动建议】', label: '行动建议' },
] as const;

export const BAZI_SECTIONS = [
  { key: 'overview', title: '【命盘直读】', label: '命盘直读' },
  { key: 'master', title: '【格局分析】', label: '格局分析' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动建议】', label: '行动建议' },
] as const;

export const NAMING_SECTIONS = [
  { key: 'overview', title: '【喜用神分析】', label: '喜用神分析' },
  { key: 'master', title: '【起名思路】', label: '起名思路' },
  { key: 'targeted', title: '【候选名字点评】', label: '候选名字点评' },
  { key: 'action', title: '【起名建议】', label: '起名建议' },
] as const;

export const DREAM_SECTIONS = [
  { key: 'overview', title: '【梦境直读】', label: '梦境直读' },
  { key: 'master', title: '【传统解梦】', label: '传统解梦' },
  { key: 'targeted', title: '【针对你的疑问】', label: '针对你的疑问' },
  { key: 'action', title: '【行动建议】', label: '行动建议' },
] as const;

export const YINYUAN_RED_SECTIONS = [
  { key: 'overview', title: '【姻缘画像】', label: '姻缘画像' },
  { key: 'master', title: '【正缘特征】', label: '正缘特征' },
  { key: 'targeted', title: '【时间窗口】', label: '时间窗口' },
  { key: 'action', title: '【月老寄语】', label: '月老寄语' },
] as const;

export type SectionKey = 'overview' | 'master' | 'targeted' | 'action';

export type Mode = 'hexagram' | 'qian' | 'bazi' | 'naming' | 'dream' | 'yinyuan-red' | 'fengshui-bazhai' | 'fengshui-house' | 'fengshui-date' | 'fengshui-sha' | 'fengshui-bazi';

export interface SectionDef {
  key: SectionKey;
  title: string;
  label: string;
}

export function getSectionsForMode(mode: Mode): readonly SectionDef[] {
  if (mode === 'qian') return QIAN_SECTIONS;
  if (mode === 'bazi') return BAZI_SECTIONS;
  if (mode === 'naming') return NAMING_SECTIONS;
  if (mode === 'dream') return DREAM_SECTIONS;
  if (mode === 'yinyuan-red') return YINYUAN_RED_SECTIONS;
  if (mode === 'fengshui-bazhai') return FENGSHUI_BAZHAI_SECTIONS;
  if (mode === 'fengshui-house') return FENGSHUI_HOUSE_SECTIONS;
  if (mode === 'fengshui-date') return FENGSHUI_DATE_SECTIONS;
  if (mode === 'fengshui-sha') return FENGSHUI_SHA_SECTIONS;
  if (mode === 'fengshui-bazi') return FENGSHUI_BAZI_SECTIONS;
  return SECTIONS;
}

export interface ParsedInterpretation {
  sections: Record<SectionKey, string>;
  preview: Record<SectionKey, string>;
  previewCutAt: SectionKey;
  mode: Mode;
}

const EMPTY: Record<SectionKey, string> = { overview: '', master: '', targeted: '', action: '' };

/**
 * 把流式累计文本切成 4 段
 * 输入: 完整 AI 文本(含 4 个 【..】 标题)
 * 输出: sections = 完整 4 段, preview = 前 1.5 段
 */
export function parseInterpretSections(text: string, mode: Mode = 'hexagram'): ParsedInterpretation {
  const sections = { ...EMPTY };
  const sectionsDef = getSectionsForMode(mode);
  const titles = sectionsDef.map((s) => s.title);

  const boundaries: { idx: number; key: SectionKey }[] = [];
  for (let i = 0; i < titles.length; i++) {
    const idx = text.indexOf(titles[i]);
    if (idx >= 0) {
      boundaries.push({ idx, key: sectionsDef[i].key });
    }
  }
  boundaries.sort((a, b) => a.idx - b.idx);

  for (let i = 0; i < boundaries.length; i++) {
    const cur = boundaries[i];
    const next = boundaries[i + 1];
    const titleIdx = sectionsDef.findIndex((s) => s.key === cur.key);
    const start = cur.idx + titles[titleIdx].length;
    const end = next ? next.idx : text.length;
    const chunk = text.slice(start, end).trim();
    sections[cur.key] = chunk;
  }

  // 试读:第 1 段全 + 第 2 段前 120 字
  const masterTrim = (sections.master || '').slice(0, 120) + ((sections.master || '').length > 120 ? '...' : '');
  const preview: Record<SectionKey, string> = {
    overview: sections.overview,
    master: masterTrim,
    targeted: '',
    action: '',
  };

  return {
    sections,
    preview,
    previewCutAt: 'master',
    mode,
  };
}

/**
 * 给定已流式累计的文本,判断当前可"试读"到第几段末尾
 * 返回 0-4,数字越大解锁越多
 */
export function getPreviewProgress(text: string, mode: Mode = 'hexagram'): number {
  const sectionsDef = getSectionsForMode(mode);
  const titles = sectionsDef.map((s) => s.title);
  let count = 0;
  for (const title of titles) {
    if (text.includes(title)) count++;
  }
  return count;
}
