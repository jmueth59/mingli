import staticCitationIndex from './static-citation-index.json' with { type: 'json' };
import type { CorpusCitation, CorpusModule, CorpusSearchOptions } from './types';
import { getCorpusEvidenceMetadata, isCorpusCitationAllowedForModule } from './policy';

interface StaticCitationIndex {
  version: number;
  generatedAt: string;
  modules: Record<string, CorpusCitation[]>;
}

const index = staticCitationIndex as StaticCitationIndex;

function isCorpusExplicitlyDisabled() {
  const flag = (process.env.MINGLI_CORPUS_ENABLED || '').trim().toLowerCase();
  return flag === '0' || flag === 'false' || flag === 'off';
}

function normalizeQueries(queries: string[]) {
  const seen = new Set<string>();
  return queries
    .map((query) => query.trim())
    .filter(Boolean)
    .filter((query) => {
      if (seen.has(query)) return false;
      seen.add(query);
      return true;
    });
}

export function findStaticCorpusCitations(options: CorpusSearchOptions): CorpusCitation[] {
  if (isCorpusExplicitlyDisabled()) return [];

  const queries = normalizeQueries(options.queries);
  if (!queries.length) return [];

  const maxResults = options.maxResults ?? 5;
  const maxPerSkill = options.maxPerSkill ?? 2;
  const hits = (index.modules[options.module as CorpusModule] || [])
    .filter((citation) => isCorpusCitationAllowedForModule(options.module, citation.skillId, citation.file))
    .map((citation) => ({
      ...citation,
      ...getCorpusEvidenceMetadata(citation.skillId, citation.file),
    }));
  const perSkillCounts = new Map<string, number>();
  const seen = new Set<string>();
  const matched: CorpusCitation[] = [];

  for (const query of queries) {
    for (const citation of hits) {
      if (citation.query !== query && !citation.snippet.includes(query)) continue;

      const skillCount = perSkillCounts.get(citation.skillId) || 0;
      if (skillCount >= maxPerSkill) continue;

      const key = `${citation.skillId}:${citation.file}:${citation.line}:${citation.snippet}`;
      if (seen.has(key)) continue;
      seen.add(key);
      perSkillCounts.set(citation.skillId, skillCount + 1);
      matched.push(citation);

      if (matched.length >= maxResults) return matched;
    }
  }

  return matched
    .sort((a, b) => b.priority - a.priority || a.line - b.line)
    .slice(0, maxResults);
}

export function getStaticCorpusIndexMeta() {
  return {
    version: index.version,
    generatedAt: index.generatedAt,
    modules: Object.fromEntries(Object.entries(index.modules).map(([module, citations]) => [module, citations.length])),
  };
}
