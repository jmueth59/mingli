import type { CorpusModule } from './types';

export interface CorpusEvidenceMetadata {
  sourceId: string;
  evidenceGrade: 'S1' | 'S2';
  allowedUse: 'short_quote_only' | 'cross_verification_only';
}

const BLOCKED_SKILLS = new Set([
  'zengshiqiang-jiangyi-corpus',
]);

const STRICT_MODULE_SKILLS: Record<string, ReadonlySet<string>> = {
  bazi: new Set(['shaoweihua-zhouyi-corpus']),
  ziwei: new Set(['ziwei-doushu-corpus']),
  'ziwei-deep': new Set(['ziwei-doushu-corpus']),
};

const LIUYAO_SOURCE_IDS: Readonly<Record<string, string>> = {
  '阐奥歌章.txt': 'SRC-001',
  '天玄赋.txt': 'SRC-002',
  '黄金策.txt': 'SRC-003',
  '通元妙论.txt': 'SRC-004',
  '启蒙节要.txt': 'SRC-005',
  '附录诸篇.txt': 'SRC-006',
};

const YUNQI_SOURCE_IDS: Readonly<Record<string, string>> = {
  '云笈七签-1.txt': 'SRC-020',
  '云笈七签 2.txt': 'SRC-021',
  '云笈七签 3.txt': 'SRC-022',
  '云笈七签 4.txt': 'SRC-023',
};

export function isCorpusSkillAllowedForModule(module: CorpusModule, skillId: string): boolean {
  if (BLOCKED_SKILLS.has(skillId)) return false;
  const allowlist = STRICT_MODULE_SKILLS[module];
  return allowlist ? allowlist.has(skillId) : true;
}

export function isCorpusSkillGloballyBlocked(skillId: string): boolean {
  return BLOCKED_SKILLS.has(skillId);
}

export function getCorpusEvidenceMetadata(skillId: string, file: string): CorpusEvidenceMetadata | null {
  const filename = file.split('/').pop() || file;

  if (skillId === 'liuyao-quanshu-corpus') {
    const sourceId = LIUYAO_SOURCE_IDS[filename];
    return sourceId
      ? { sourceId, evidenceGrade: 'S1', allowedUse: 'short_quote_only' }
      : null;
  }

  if (skillId === 'yunqi-qiqian-daozang-corpus') {
    const sourceId = YUNQI_SOURCE_IDS[filename];
    return sourceId
      ? { sourceId, evidenceGrade: 'S1', allowedUse: 'short_quote_only' }
      : null;
  }

  if (skillId === 'shaoweihua-zhouyi-corpus' && filename === '邵伟华四柱预测学入门 (陈园).txt') {
    return { sourceId: 'SRC-030', evidenceGrade: 'S2', allowedUse: 'cross_verification_only' };
  }

  if (skillId === 'ziwei-doushu-corpus') {
    if (filename.includes('飛星策天紫微斗數全集')) {
      if (filename.includes('（3）')) {
        return { sourceId: 'SRC-081', evidenceGrade: 'S1', allowedUse: 'short_quote_only' };
      }
      return null;
    }
    if (filename === '飞星紫微斗数原旨.txt') {
      return { sourceId: 'SRC-080', evidenceGrade: 'S2', allowedUse: 'cross_verification_only' };
    }
  }

  return null;
}

export function isCorpusCitationAllowedForModule(module: CorpusModule, skillId: string, file: string): boolean {
  if (!isCorpusSkillAllowedForModule(module, skillId)) return false;
  return getCorpusEvidenceMetadata(skillId, file) !== null;
}
