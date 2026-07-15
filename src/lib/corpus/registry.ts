import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import type { CorpusRegistry, CorpusRegistrySkill, CorpusModule } from './types';
import { isCorpusSkillAllowedForModule } from './policy';

const REGISTRY_FILE = 'corpus-registry.json';

let registryCache: CorpusRegistry | null | undefined;

export function isCorpusEnabled() {
  const flag = (process.env.MINGLI_CORPUS_ENABLED || '').trim().toLowerCase();
  if (flag === '0' || flag === 'false' || flag === 'off') return false;
  return Boolean(getCorpusRoot());
}

export function getCorpusRoot() {
  const root = process.env.MINGLI_CORPUS_ROOT?.trim();
  return root || null;
}

export function resetCorpusRegistryCacheForTests() {
  registryCache = undefined;
}

export function loadCorpusRegistry(): CorpusRegistry | null {
  if (!isCorpusEnabled()) return null;
  if (registryCache !== undefined) return registryCache;

  const root = getCorpusRoot();
  if (!root) {
    registryCache = null;
    return registryCache;
  }

  try {
    const registryPath = path.join(root, REGISTRY_FILE);
    const parsed = JSON.parse(fs.readFileSync(registryPath, 'utf8')) as CorpusRegistry;
    if (!Array.isArray(parsed.skills)) {
      registryCache = null;
      return registryCache;
    }
    registryCache = parsed;
    return registryCache;
  } catch (error) {
    console.warn('[corpus] registry unavailable:', error instanceof Error ? error.message : error);
    registryCache = null;
    return registryCache;
  }
}

export function getCorpusSkill(skillId: string): CorpusRegistrySkill | null {
  const registry = loadCorpusRegistry();
  return registry?.skills.find((skill) => skill.id === skillId) || null;
}

export function getCorpusSkillsForModule(module: CorpusModule): CorpusRegistrySkill[] {
  const registry = loadCorpusRegistry();
  if (!registry) return [];

  return registry.skills
    .filter((skill) => skill.status !== 'missing')
    .filter((skill) => (skill.allowedMingliModules || skill.allowed_mingli_modules || []).includes(module))
    .filter((skill) => isCorpusSkillAllowedForModule(module, skill.id))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));
}
