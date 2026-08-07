// 把 AI 输出按 4 段标题切成结构化数据
// 试读 30% 靠这个实现:返回前 1.5 段
// 多 mode 通用: 灵签 / 紫微 / 八字 / 起名

import { getFengshuiSections } from '@/lib/fengshui/prompts';

export const SECTIONS = [
  { key: 'overview', title: '【卦象直读】', label: '卦象直读' },
  { key: 'master', title: '【动变关系】', label: '动变关系' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动参考】', label: '行动参考' },
] as const;

const HEXAGRAM_SECTIONS_TRADITIONAL = [
  { key: 'overview', title: '【卦象直讀】', label: '卦象直讀' },
  { key: 'master', title: '【動變關係】', label: '動變關係' },
  { key: 'targeted', title: '【針對你的問題】', label: '針對你的問題' },
  { key: 'action', title: '【行動參考】', label: '行動參考' },
] as const;

const HEXAGRAM_SECTIONS_ENGLISH = [
  { key: 'overview', title: '【Hexagram Overview】', label: 'Hexagram Overview' },
  { key: 'master', title: '【Changing Lines】', label: 'Changing Lines' },
  { key: 'targeted', title: '【Question Analysis】', label: 'Question Analysis' },
  { key: 'action', title: '【Practical Guidance】', label: 'Practical Guidance' },
] as const;

export const QIAN_SECTIONS = [
  { key: 'overview', title: '【签诗直读】', label: '签诗直读' },
  { key: 'master', title: '【签意解读】', label: '签意解读' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动参考】', label: '行动参考' },
] as const;

const QIAN_SECTIONS_TRADITIONAL = [
  { key: 'overview', title: '【籤詩直讀】', label: '籤詩直讀' },
  { key: 'master', title: '【籤意解讀】', label: '籤意解讀' },
  { key: 'targeted', title: '【針對你的問題】', label: '針對你的問題' },
  { key: 'action', title: '【行動參考】', label: '行動參考' },
] as const;

const QIAN_SECTIONS_ENGLISH = [
  { key: 'overview', title: '【Verse Overview】', label: 'Verse Overview' },
  { key: 'master', title: '【Meaning and Limits】', label: 'Meaning and Limits' },
  { key: 'targeted', title: '【Question Analysis】', label: 'Question Analysis' },
  { key: 'action', title: '【Practical Guidance】', label: 'Practical Guidance' },
] as const;

export const BAZI_SECTIONS = [
  { key: 'overview', title: '【命盘直读】', label: '命盘直读' },
  { key: 'master', title: '【格局分析】', label: '格局分析' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动建议】', label: '行动建议' },
] as const;

const BAZI_SECTIONS_TRADITIONAL = [
  { key: 'overview', title: '【命盤直讀】', label: '命盤直讀' },
  { key: 'master', title: '【格局分析】', label: '格局分析' },
  { key: 'targeted', title: '【針對你的問題】', label: '針對你的問題' },
  { key: 'action', title: '【行動建議】', label: '行動建議' },
] as const;

const BAZI_SECTIONS_ENGLISH = [
  { key: 'overview', title: '【Chart Overview】', label: 'Chart Overview' },
  { key: 'master', title: '【Pattern Analysis】', label: 'Pattern Analysis' },
  { key: 'targeted', title: '【Your Question】', label: 'Your Question' },
  { key: 'action', title: '【Practical Guidance】', label: 'Practical Guidance' },
] as const;

export const NAMING_SECTIONS = [
  { key: 'overview', title: '【八字事实】', label: '八字事实' },
  { key: 'master', title: '【候选方法】', label: '候选方法' },
  { key: 'targeted', title: '【候选名字点评】', label: '候选名字点评' },
  { key: 'action', title: '【家庭核对清单】', label: '家庭核对清单' },
] as const;

const NAMING_SECTIONS_TRADITIONAL = [
  { key: 'overview', title: '【八字事實】', label: '八字事實' },
  { key: 'master', title: '【候選方法】', label: '候選方法' },
  { key: 'targeted', title: '【候選名字點評】', label: '候選名字點評' },
  { key: 'action', title: '【家庭核對清單】', label: '家庭核對清單' },
] as const;

const NAMING_SECTIONS_ENGLISH = [
  { key: 'overview', title: '【Ba Zi Facts】', label: 'Ba Zi Facts' },
  { key: 'master', title: '【Selection Method】', label: 'Selection Method' },
  { key: 'targeted', title: '【Candidate Reviews】', label: 'Candidate Reviews' },
  { key: 'action', title: '【Family Checklist】', label: 'Family Checklist' },
] as const;

export const DREAM_SECTIONS = [
  { key: 'overview', title: '【梦境事实】', label: '梦境事实' },
  { key: 'master', title: '【文化意象】', label: '文化意象' },
  { key: 'targeted', title: '【回到你的问题】', label: '回到你的问题' },
  { key: 'action', title: '【现实行动】', label: '现实行动' },
] as const;

const DREAM_SECTIONS_TRADITIONAL = [
  { key: 'overview', title: '【夢境事實】', label: '夢境事實' },
  { key: 'master', title: '【文化意象】', label: '文化意象' },
  { key: 'targeted', title: '【回到你的問題】', label: '回到你的問題' },
  { key: 'action', title: '【現實行動】', label: '現實行動' },
] as const;

const DREAM_SECTIONS_ENGLISH = [
  { key: 'overview', title: '【Dream Details】', label: 'Dream Details' },
  { key: 'master', title: '【Cultural Motifs】', label: 'Cultural Motifs' },
  { key: 'targeted', title: '【Your Question】', label: 'Your Question' },
  { key: 'action', title: '【Practical Reflection】', label: 'Practical Reflection' },
] as const;

export const YINYUAN_RED_SECTIONS = [
  { key: 'overview', title: '【命盘事实】', label: '命盘事实' },
  { key: 'master', title: '【咸池查法】', label: '咸池查法' },
  { key: 'targeted', title: '【未来五年对照】', label: '未来五年对照' },
  { key: 'action', title: '【现实建议】', label: '现实建议' },
] as const;

const YINYUAN_RED_SECTIONS_TRADITIONAL = [
  { key: 'overview', title: '【命盤事實】', label: '命盤事實' },
  { key: 'master', title: '【咸池查法】', label: '咸池查法' },
  { key: 'targeted', title: '【未來五年對照】', label: '未來五年對照' },
  { key: 'action', title: '【現實建議】', label: '現實建議' },
] as const;

const YINYUAN_RED_SECTIONS_ENGLISH = [
  { key: 'overview', title: '【Chart Facts】', label: 'Chart Facts' },
  { key: 'master', title: '【Xianchi Convention】', label: 'Xianchi Convention' },
  { key: 'targeted', title: '【Five-Year Comparison】', label: 'Five-Year Comparison' },
  { key: 'action', title: '【Practical Guidance】', label: 'Practical Guidance' },
] as const;

export type SectionKey = 'overview' | 'master' | 'targeted' | 'action';

export type Mode = 'hexagram' | 'qian' | 'bazi' | 'naming' | 'dream' | 'yinyuan-red' | 'fengshui-bazhai' | 'fengshui-house' | 'fengshui-date' | 'fengshui-sha' | 'fengshui-bazi' | 'fengshui-flying-star';

export interface SectionDef {
  key: SectionKey;
  title: string;
  label: string;
}

export function getHexagramSections(language?: string): readonly SectionDef[] {
  if (language === 'en') return HEXAGRAM_SECTIONS_ENGLISH;
  if (language === 'zh-TW') return HEXAGRAM_SECTIONS_TRADITIONAL;
  return SECTIONS;
}

export function getQianSections(language?: string): readonly SectionDef[] {
  if (language === 'en') return QIAN_SECTIONS_ENGLISH;
  if (language === 'zh-TW') return QIAN_SECTIONS_TRADITIONAL;
  return QIAN_SECTIONS;
}

export function getBaziSections(language?: string): readonly SectionDef[] {
  if (language === 'en') return BAZI_SECTIONS_ENGLISH;
  if (language === 'zh-TW') return BAZI_SECTIONS_TRADITIONAL;
  return BAZI_SECTIONS;
}

export function getDreamSections(language?: string): readonly SectionDef[] {
  if (language === 'en') return DREAM_SECTIONS_ENGLISH;
  if (language === 'zh-TW') return DREAM_SECTIONS_TRADITIONAL;
  return DREAM_SECTIONS;
}

export function getNamingSections(language?: string): readonly SectionDef[] {
  if (language === 'en') return NAMING_SECTIONS_ENGLISH;
  if (language === 'zh-TW') return NAMING_SECTIONS_TRADITIONAL;
  return NAMING_SECTIONS;
}

export function getYinyuanSections(language?: string): readonly SectionDef[] {
  if (language === 'en') return YINYUAN_RED_SECTIONS_ENGLISH;
  if (language === 'zh-TW') return YINYUAN_RED_SECTIONS_TRADITIONAL;
  return YINYUAN_RED_SECTIONS;
}

export function getSectionsForMode(mode: Mode, language?: string): readonly SectionDef[] {
  if (mode === 'qian') return getQianSections(language);
  if (mode === 'bazi') return getBaziSections(language);
  if (mode === 'naming') return getNamingSections(language);
  if (mode === 'dream') return getDreamSections(language);
  if (mode === 'yinyuan-red') return getYinyuanSections(language);
  if (mode === 'fengshui-bazhai') return getFengshuiSections('bazhai', language);
  if (mode === 'fengshui-house') return getFengshuiSections('house', language);
  if (mode === 'fengshui-date') return getFengshuiSections('date', language);
  if (mode === 'fengshui-sha') return getFengshuiSections('sha', language);
  if (mode === 'fengshui-bazi') return getFengshuiSections('bazi', language);
  if (mode === 'fengshui-flying-star') return getFengshuiSections('flying-star', language);
  return getHexagramSections(language);
}

export interface ParsedInterpretation {
  sections: Record<SectionKey, string>;
  preview: Record<SectionKey, string>;
  previewCutAt: SectionKey;
  mode: Mode;
}

const EMPTY: Record<SectionKey, string> = { overview: '', master: '', targeted: '', action: '' };

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findSectionBoundary(text: string, section: SectionDef) {
  const exactIndex = text.indexOf(section.title);
  if (exactIndex >= 0) {
    return { idx: exactIndex, contentStart: exactIndex + section.title.length };
  }

  const heading = new RegExp(
    `(?:^|\\n)\\s*(?:#{1,6}\\s*)?(?:\\*\\*)?${escapeRegExp(section.label)}(?:\\*\\*)?\\s*[:：]?\\s*`,
    'm'
  );
  const match = heading.exec(text);
  if (!match || match.index === undefined) return null;
  return { idx: match.index, contentStart: match.index + match[0].length };
}

/**
 * 把流式累计文本切成 4 段
 * 输入: 完整 AI 文本(含 4 个 【..】 标题)
 * 输出: sections = 完整 4 段, preview = 前 1.5 段
 */
export function parseInterpretSections(text: string, mode: Mode = 'hexagram', language?: string): ParsedInterpretation {
  const sections = { ...EMPTY };
  const sectionsDef = getSectionsForMode(mode, language);
  const boundaries: { idx: number; contentStart: number; key: SectionKey }[] = [];
  for (const section of sectionsDef) {
    const boundary = findSectionBoundary(text, section);
    if (boundary) {
      boundaries.push({ ...boundary, key: section.key });
    }
  }
  boundaries.sort((a, b) => a.idx - b.idx);

  for (let i = 0; i < boundaries.length; i++) {
    const cur = boundaries[i];
    const next = boundaries[i + 1];
    const end = next ? next.idx : text.length;
    const chunk = text.slice(cur.contentStart, end).trim();
    sections[cur.key] = chunk;
  }

  if (boundaries.length === 0 && text.trim()) {
    sections.overview = text.trim();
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
export function getPreviewProgress(text: string, mode: Mode = 'hexagram', language?: string): number {
  const sectionsDef = getSectionsForMode(mode, language);
  let count = 0;
  for (const section of sectionsDef) {
    if (findSectionBoundary(text, section)) count++;
  }
  return count;
}
