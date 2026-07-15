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

  if (skillId === 'shaoweihua-zhouyi-corpus' && filename === '邵伟华四柱预测学入门 (陈园).txt') {
    return { sourceId: 'SRC-030', evidenceGrade: 'S2', allowedUse: 'cross_verification_only' };
  }

  if (skillId === 'ziwei-doushu-corpus') {
    if (filename.includes('飛星策天紫微斗數全集')) {
      const sourceId = filename.includes('（3）') ? 'SRC-081' : 'SRC-082-SRC-086';
      return { sourceId, evidenceGrade: 'S1', allowedUse: 'short_quote_only' };
    }
    if (filename === '飞星紫微斗数原旨.txt') {
      return { sourceId: 'SRC-080', evidenceGrade: 'S2', allowedUse: 'cross_verification_only' };
    }
  }

  return null;
}

export function isCorpusCitationAllowedForModule(module: CorpusModule, skillId: string, file: string): boolean {
  if (!isCorpusSkillAllowedForModule(module, skillId)) return false;
  if (!(module in STRICT_MODULE_SKILLS)) return true;
  return getCorpusEvidenceMetadata(skillId, file) !== null;
}
