import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { getCorpusRoot, getCorpusSkill, getCorpusSkillsForModule } from './registry';
import { findStaticCorpusCitations } from './static-index';
import type { CorpusCitation, CorpusRegistrySkill, CorpusSearchOptions } from './types';

interface LoadedVolume {
  file: string;
  volume: string;
  lines: string[];
}

const DEFAULT_MAX_RESULTS = 5;
const DEFAULT_MAX_PER_SKILL = 2;
const DEFAULT_SNIPPET_CHARS = 200;
const loadedVolumes = new Map<string, LoadedVolume[]>();

function normalizeQueries(queries: string[]) {
  const seen = new Set<string>();
  return queries
    .map((query) => query.trim())
    .filter((query) => query.length >= 1)
    .filter((query) => {
      if (seen.has(query)) return false;
      seen.add(query);
      return true;
    })
    .slice(0, 16);
}

function truncateSnippet(line: string, query: string, maxChars: number) {
  const compact = line.replace(/\s+/g, ' ').trim();
  if (compact.length <= maxChars) return compact;

  const index = compact.indexOf(query);
  const start = index >= 0 ? Math.max(0, index - Math.floor(maxChars / 2)) : 0;
  const end = Math.min(compact.length, start + maxChars);
  const snippet = compact.slice(start, end);
  return `${start > 0 ? '...' : ''}${snippet}${end < compact.length ? '...' : ''}`;
}

function inferVolumeName(file: string) {
  return path.basename(file, path.extname(file)).replace(/^\d+[-_]/, '');
}

function readReferenceFile(file: string): LoadedVolume | null {
  try {
    return {
      file,
      volume: inferVolumeName(file),
      lines: fs.readFileSync(file, 'utf8').split(/\r?\n/),
    };
  } catch (error) {
    console.warn('[corpus] reference unavailable:', file, error instanceof Error ? error.message : error);
    return null;
  }
}

function listTextFiles(dir: string): string[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listTextFiles(full);
      return entry.isFile() && entry.name.endsWith('.txt') ? [full] : [];
    });
  } catch {
    return [];
  }
}

function loadVolumesForSkill(skill: CorpusRegistrySkill) {
  const root = getCorpusRoot();
  if (!root) return [];

  const cacheKey = `${root}:${skill.id}`;
  const cached = loadedVolumes.get(cacheKey);
  if (cached) return cached;

  const skillRoot = path.join(root, skill.id);
  const referencesRoot = skill.referencesPath
    ? path.join(root, skill.referencesPath)
    : path.join(skillRoot, 'references');
  const referenceFiles = skill.references?.length
    ? skill.references
      .map((reference) => path.join(skillRoot, reference))
      .filter((file) => file.endsWith('.txt'))
    : listTextFiles(referencesRoot);

  const volumes = referenceFiles
    .map(readReferenceFile)
    .filter((volume): volume is LoadedVolume => Boolean(volume));

  loadedVolumes.set(cacheKey, volumes);
  return volumes;
}

function searchSkill(
  skill: CorpusRegistrySkill,
  queries: string[],
  options: { maxPerSkill: number; snippetChars: number }
) {
  const hits: CorpusCitation[] = [];
  const seen = new Set<string>();

  for (const volume of loadVolumesForSkill(skill)) {
    for (let index = 0; index < volume.lines.length; index += 1) {
      const line = volume.lines[index];
      const query = queries.find((item) => line.includes(item));
      if (!query) continue;

      const snippet = truncateSnippet(line, query, options.snippetChars);
      const key = `${skill.id}:${volume.file}:${index}:${snippet}`;
      if (seen.has(key)) continue;
      seen.add(key);

      hits.push({
        skillId: skill.id,
        sourceName: skill.displayName || skill.name || skill.id,
        usageClass: skill.usageClass || skill.usage_class || 'mixed',
        priority: skill.priority || 0,
        volume: volume.volume,
        file: path.relative(getCorpusRoot() || '', volume.file),
        line: index + 1,
        query,
        snippet,
      });

      if (hits.length >= options.maxPerSkill) return hits;
    }
  }

  return hits;
}

export async function findCorpusCitations(options: CorpusSearchOptions): Promise<CorpusCitation[]> {
  const queries = normalizeQueries(options.queries);
  if (!queries.length) return [];

  const maxResults = options.maxResults ?? DEFAULT_MAX_RESULTS;
  const maxPerSkill = options.maxPerSkill ?? DEFAULT_MAX_PER_SKILL;
  const snippetChars = options.snippetChars ?? DEFAULT_SNIPPET_CHARS;
  const skills = getCorpusSkillsForModule(options.module);
  if (!skills.length) return findStaticCorpusCitations({ ...options, queries });

  const hits: CorpusCitation[] = [];
  for (const skill of skills) {
    hits.push(...searchSkill(skill, queries, { maxPerSkill, snippetChars }));
    if (hits.length >= maxResults) break;
  }

  const externalHits = hits
    .sort((a, b) => b.priority - a.priority || a.line - b.line)
    .slice(0, maxResults);
  return externalHits.length ? externalHits : findStaticCorpusCitations({ ...options, queries });
}

export async function findCorpusCitationsInSkill(
  skillId: string,
  queries: string[],
  options: { maxResults?: number; snippetChars?: number } = {}
): Promise<CorpusCitation[]> {
  const skill = getCorpusSkill(skillId);
  const normalized = normalizeQueries(queries);
  if (!skill || !normalized.length) return [];

  return searchSkill(skill, normalized, {
    maxPerSkill: options.maxResults ?? DEFAULT_MAX_RESULTS,
    snippetChars: options.snippetChars ?? DEFAULT_SNIPPET_CHARS,
  });
}
