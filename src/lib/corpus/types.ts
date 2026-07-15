export type CorpusModule =
  | 'hexagram'
  | 'qian'
  | 'bazi'
  | 'ziwei'
  | 'ziwei-deep'
  | 'naming'
  | 'fengshui'
  | 'dream'
  | 'yinyuan'
  | string;

export interface CorpusRegistrySkill {
  id: string;
  name?: string;
  displayName?: string;
  path?: string;
  referencesPath?: string;
  usage_class?: 'primary' | 'modern_reference' | 'mixed' | string;
  usageClass?: 'primary' | 'modern_reference' | 'mixed' | string;
  priority: number;
  allowed_mingli_modules?: string[];
  allowedMingliModules?: string[];
  references?: string[];
  status?: string;
}

export interface CorpusRegistry {
  root?: string;
  skills: CorpusRegistrySkill[];
}

export interface CorpusCitation {
  skillId: string;
  sourceName: string;
  usageClass: string;
  priority: number;
  volume: string;
  file: string;
  line: number;
  query: string;
  snippet: string;
  sourceId?: string;
  evidenceGrade?: 'S0' | 'S1' | 'S2' | 'S3' | 'S4';
  allowedUse?: 'short_quote_only' | 'cross_verification_only' | 'reference_only';
}

export interface CorpusSearchOptions {
  module: CorpusModule;
  queries: string[];
  maxResults?: number;
  maxPerSkill?: number;
  snippetChars?: number;
}
