// 把 AI 输出按 4 段标题切成结构化数据
// 试读 30% 靠这个实现:返回前 1.5 段

export const SECTIONS = [
  { key: 'overview', title: '【卦象直读】', label: '卦象直读' },
  { key: 'master', title: '【倪师注解】', label: '倪师注解' },
  { key: 'targeted', title: '【针对你的问题】', label: '针对你的问题' },
  { key: 'action', title: '【行动建议】', label: '行动建议' },
] as const;

export type SectionKey = (typeof SECTIONS)[number]['key'];

export interface ParsedInterpretation {
  sections: Record<SectionKey, string>;
  /** 试读版:只返回前 N 段,适合付费墙前的预览 */
  preview: Record<SectionKey, string>;
  /** 试读结束位置(光标切在第几段末尾) */
  previewCutAt: SectionKey;
}

const SECTION_KEYS = SECTIONS.map((s) => s.key);
const SECTION_TITLES = SECTIONS.map((s) => s.title);

/**
 * 把流式累计文本切成 4 段
 * 输入: 完整 AI 文本(含 4 个 【..】 标题)
 * 输出: sections = 完整 4 段, preview = 前 1.5 段
 */
export function parseInterpretSections(text: string): ParsedInterpretation {
  const sections: Record<string, string> = {};
  for (const k of SECTION_KEYS) sections[k] = '';

  // 找每个【】标题的索引
  const boundaries: { idx: number; key: SectionKey }[] = [];
  for (let i = 0; i < SECTION_TITLES.length; i++) {
    const idx = text.indexOf(SECTION_TITLES[i]);
    if (idx >= 0) {
      boundaries.push({ idx, key: SECTIONS[i].key });
    }
  }
  boundaries.sort((a, b) => a.idx - b.idx);

  // 按 boundary 切分
  for (let i = 0; i < boundaries.length; i++) {
    const cur = boundaries[i];
    const next = boundaries[i + 1];
    const start = cur.idx + SECTION_TITLES[i].length;
    const end = next ? next.idx : text.length;
    const chunk = text.slice(start, end).trim();
    sections[cur.key] = chunk;
  }

  // 试读:前 1.5 段 = 整个第 1 段 + 第 2 段前半
  // 简化:返回第 1 段 + 第 2 段前 60 字
  const preview: Record<SectionKey, string> = {
    overview: sections.overview,
    master: (sections.master || '').slice(0, 120) + ((sections.master || '').length > 120 ? '...' : ''),
    targeted: '',
    action: '',
  };
  const previewCutAt: SectionKey = 'master';

  return {
    sections: sections as Record<SectionKey, string>,
    preview: preview as Record<SectionKey, string>,
    previewCutAt,
  };
}

/**
 * 给定已流式累计的文本,判断当前可"试读"到第几段末尾
 * 返回 0-4,数字越大解锁越多
 */
export function getPreviewProgress(text: string): number {
  let count = 0;
  for (const title of SECTION_TITLES) {
    if (text.includes(title)) count++;
  }
  return count;
}
