import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const serverOnlyPath = require.resolve('server-only');
require.cache[serverOnlyPath] = {
  id: serverOnlyPath,
  filename: serverOnlyPath,
  loaded: true,
  exports: {},
  children: [],
  paths: [],
} as unknown as NodeJS.Module;

const DEFAULT_CORPUS_ROOT = path.join(os.homedir(), '.hermes/profiles/gui/skills');
const SMOKE_FILE = 'corpus-smoke-cases.json';

interface SmokeCase {
  module: string;
  skill: string;
  query: string;
  mustFind: boolean;
  expectedAnyVolumeContains?: string[];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function withCorpusEnv(root: string | undefined, reset: () => void) {
  if (root) {
    process.env.MINGLI_CORPUS_ROOT = root;
    process.env.MINGLI_CORPUS_ENABLED = '1';
  } else {
    delete process.env.MINGLI_CORPUS_ROOT;
    delete process.env.MINGLI_CORPUS_ENABLED;
  }
  reset();
}

async function verifyDisabledAndStaticPaths() {
  const { findCorpusCitations } = await import('../src/lib/corpus/search');
  const { resetCorpusRegistryCacheForTests } = await import('../src/lib/corpus/registry');
  const originalRoot = process.env.MINGLI_CORPUS_ROOT;
  const originalEnabled = process.env.MINGLI_CORPUS_ENABLED;

  withCorpusEnv(undefined, resetCorpusRegistryCacheForTests);
  process.env.MINGLI_CORPUS_ENABLED = '0';
  resetCorpusRegistryCacheForTests();
  const citations = await findCorpusCitations({
    module: 'hexagram',
    queries: ['绝处逢生'],
  });
  assert(citations.length === 0, 'corpus adapter should return empty citations when explicitly disabled');

  delete process.env.MINGLI_CORPUS_ENABLED;
  resetCorpusRegistryCacheForTests();
  const staticCitations = await findCorpusCitations({
    module: 'hexagram',
    queries: ['绝处逢生'],
  });
  assert(staticCitations.length > 0, 'corpus adapter should use static citation fallback when external env is unset');
  const staticBaziCitations = await findCorpusCitations({
    module: 'bazi',
    queries: ['调候'],
    maxResults: 10,
  });
  assert(staticBaziCitations.length > 0, 'corpus adapter should use static bazi citations when external env is unset');
  assert(
    staticBaziCitations.every((citation) => citation.skillId === 'shaoweihua-zhouyi-corpus'),
    'static bazi fallback must obey the production source allowlist'
  );
  const staticZiweiCitations = await findCorpusCitations({
    module: 'ziwei',
    queries: ['命宫'],
    maxResults: 10,
  });
  assert(staticZiweiCitations.length > 0, 'corpus adapter should use static ziwei citations when external env is unset');
  assert(
    staticZiweiCitations.every((citation) => citation.skillId === 'ziwei-doushu-corpus'),
    'static ziwei fallback must obey the production source allowlist'
  );

  if (originalRoot) process.env.MINGLI_CORPUS_ROOT = originalRoot;
  else delete process.env.MINGLI_CORPUS_ROOT;
  if (originalEnabled) process.env.MINGLI_CORPUS_ENABLED = originalEnabled;
  else delete process.env.MINGLI_CORPUS_ENABLED;
  resetCorpusRegistryCacheForTests();
}

async function main() {
  const { findCorpusCitations, findCorpusCitationsInSkill } = await import('../src/lib/corpus/search');
  const { formatCitationsForPrompt } = await import('../src/lib/corpus/format');
  const { getCorpusSkillsForModule, loadCorpusRegistry, resetCorpusRegistryCacheForTests } = await import('../src/lib/corpus/registry');
  const {
    getCorpusEvidenceMetadata,
    isCorpusSkillAllowedForModule,
    isCorpusSkillGloballyBlocked,
  } = await import('../src/lib/corpus/policy');

  await verifyDisabledAndStaticPaths();

  const corpusRoot = process.env.MINGLI_CORPUS_ROOT || DEFAULT_CORPUS_ROOT;
  const registryPath = path.join(corpusRoot, 'corpus-registry.json');
  if (!fs.existsSync(registryPath)) {
    assert(
      !process.env.MINGLI_CORPUS_ROOT,
      `configured corpus registry does not exist: ${registryPath}`
    );
    console.log(JSON.stringify({
      ok: true,
      mode: 'static-only',
      reason: 'external corpus registry is not installed in this environment',
    }, null, 2));
    return;
  }
  withCorpusEnv(corpusRoot, resetCorpusRegistryCacheForTests);

  const registry = loadCorpusRegistry();
  assert(registry, `corpus registry should load from ${corpusRoot}`);
  assert(registry.skills.length >= 13, 'corpus registry should include all prepared skills');

  const baziSkills = getCorpusSkillsForModule('bazi').map((skill) => skill.id);
  const ziweiSkills = getCorpusSkillsForModule('ziwei').map((skill) => skill.id);
  assert(
    JSON.stringify(baziSkills) === JSON.stringify(['shaoweihua-zhouyi-corpus']),
    `bazi production route should only use shaoweihua corpus, got ${baziSkills.join(', ')}`
  );
  assert(
    JSON.stringify(ziweiSkills) === JSON.stringify(['ziwei-doushu-corpus']),
    `ziwei production route should only use ziwei corpus, got ${ziweiSkills.join(', ')}`
  );

  const smokePath = path.join(corpusRoot, SMOKE_FILE);
  const smoke = JSON.parse(fs.readFileSync(smokePath, 'utf8')) as { cases: SmokeCase[] };
  assert(Array.isArray(smoke.cases) && smoke.cases.length > 0, 'smoke cases should be present');

  const results: Record<string, number> = {};
  const skipped: string[] = [];
  for (const smokeCase of smoke.cases) {
    if (smokeCase.skill === 'any') {
      let total = 0;
      for (const skill of registry.skills) {
        total += (await findCorpusCitationsInSkill(skill.id, [smokeCase.query], { maxResults: 1 })).length;
      }
      assert(!smokeCase.mustFind && total === 0, `universal negative query should not hit: ${smokeCase.query}`);
      results[`${smokeCase.skill}:${smokeCase.query}`] = total;
      continue;
    }

    const registeredSkill = registry.skills.find((skill) => skill.id === smokeCase.skill);
    const registeredModules = registeredSkill?.allowedMingliModules || registeredSkill?.allowed_mingli_modules || [];
    const productionRouted = registeredModules.some((module) =>
      isCorpusSkillAllowedForModule(module, smokeCase.skill)
    );
    if (!productionRouted || isCorpusSkillGloballyBlocked(smokeCase.skill)) {
      skipped.push(`${smokeCase.skill}:${smokeCase.query}`);
      continue;
    }

    const citations = await findCorpusCitationsInSkill(smokeCase.skill, [smokeCase.query], { maxResults: 3 });
    results[`${smokeCase.skill}:${smokeCase.query}`] = citations.length;

    if (smokeCase.mustFind) {
      assert(citations.length > 0, `expected hit for ${smokeCase.skill} / ${smokeCase.query}`);
      if (smokeCase.expectedAnyVolumeContains?.length) {
        const matched = citations.some((citation) =>
          smokeCase.expectedAnyVolumeContains?.some((expected) => citation.volume.includes(expected))
        );
        assert(matched, `expected volume match for ${smokeCase.skill} / ${smokeCase.query}`);
      }
    } else {
      assert(citations.length === 0, `expected no hit for ${smokeCase.skill} / ${smokeCase.query}`);
    }
  }

  const hexagramCitations = await findCorpusCitations({
    module: 'hexagram',
    queries: ['绝处逢生', '回头克'],
    maxResults: 5,
  });
  assert(hexagramCitations.length > 0, 'hexagram module should return corpus citations');
  assert(
    hexagramCitations.every((citation) => citation.sourceId && citation.evidenceGrade && citation.allowedUse),
    'all production corpus citations must carry registered evidence metadata'
  );
  assert(
    hexagramCitations.every((citation) => !citation.sourceId?.includes('-SRC-')),
    'production corpus citations must use singular source IDs'
  );
  const promptBlock = formatCitationsForPrompt(hexagramCitations);
  assert(promptBlock.includes('【可核验资料短引】'), 'formatted prompt block should include title');
  assert(!promptBlock.includes('未登记来源'), 'formatted prompt block must not expose unregistered sources');
  assert(promptBlock.length < 2400, 'formatted prompt block should stay short');

  const registeredLiuyao = getCorpusEvidenceMetadata('liuyao-quanshu-corpus', 'references/附录诸篇.txt');
  assert(
    registeredLiuyao?.sourceId === 'SRC-006'
      && registeredLiuyao.evidenceGrade === 'S1'
      && registeredLiuyao.allowedUse === 'short_quote_only',
    'registered Liuyao volumes must retain their file-level S1 metadata'
  );
  assert(
    getCorpusEvidenceMetadata('liuyao-quanshu-corpus', 'references/黄金策.txt') === null,
    'nonexistent standalone Liuyao files must not retain production metadata'
  );
  const registeredYunqi = getCorpusEvidenceMetadata('yunqi-qiqian-daozang-corpus', 'references/云笈七签 4.txt');
  assert(
    registeredYunqi?.sourceId === 'SRC-023'
      && registeredYunqi.evidenceGrade === 'S1'
      && registeredYunqi.allowedUse === 'short_quote_only',
    'registered Yunqi volumes must retain their file-level S1 metadata'
  );
  assert(
    getCorpusEvidenceMetadata('fanguo-zonghe-corpus', 'references/周易.txt') === null,
    'mixed corpora must stay blocked until file-level source registration is complete'
  );

  const fengshuiCitations = await findCorpusCitations({ module: 'fengshui', queries: ['阴阳'], maxResults: 5 });
  assert(
    fengshuiCitations.every((citation) => citation.sourceId && citation.evidenceGrade && citation.allowedUse),
    'fengshui production citations must also obey the registered-source gate'
  );

  const baziCitations = await findCorpusCitations({ module: 'bazi', queries: ['调候'], maxResults: 5 });
  assert(baziCitations.length > 0, 'bazi module should return approved corpus citations');
  assert(
    baziCitations.every((citation) => citation.skillId === 'shaoweihua-zhouyi-corpus'),
    'bazi citations must not include medicine, Daoist, or cross-system corpora'
  );
  assert(
    baziCitations.every((citation) => citation.sourceId === 'SRC-030' && citation.evidenceGrade === 'S2' && citation.allowedUse === 'cross_verification_only'),
    'bazi citations must carry the registered SRC-030 / S2 cross-verification boundary'
  );
  const ziweiCitations = await findCorpusCitations({ module: 'ziwei', queries: ['命宫'], maxResults: 5 });
  assert(ziweiCitations.length > 0, 'ziwei module should return approved corpus citations');
  assert(
    ziweiCitations.every((citation) => citation.skillId === 'ziwei-doushu-corpus'),
    'ziwei citations must not include commercial mixed corpora'
  );
  assert(
    ziweiCitations.every((citation) => citation.sourceId && citation.evidenceGrade && citation.allowedUse),
    'ziwei citations must carry registered source evidence metadata'
  );
  assert(
    ziweiCitations.every((citation) => ['SRC-080', 'SRC-081'].includes(citation.sourceId || '')),
    'ziwei citations must use a singular registered source ID'
  );
  const registeredZiweiVolume = getCorpusEvidenceMetadata(
    'ziwei-doushu-corpus',
    '【飛星策天紫微斗數全集】一簑古523.5-J562b-v.1-6 陳博(宋) 著 羊城[同治9年(1870)]明經閣 木版本（3）.txt'
  );
  assert(
    registeredZiweiVolume?.sourceId === 'SRC-081' && registeredZiweiVolume.evidenceGrade === 'S1',
    'the independently registered Ziwei volume must retain SRC-081 / S1 metadata'
  );
  assert(
    getCorpusEvidenceMetadata(
      'ziwei-doushu-corpus',
      '【飛星策天紫微斗數全集】一簑古523.5-J562b-v.1-6 陳博(宋) 著 羊城[同治9年(1870)]明經閣 木版本（4）.txt'
    ) === null,
    'grouped Ziwei volumes must stay blocked until each source ID is registered separately'
  );
  const evidencePrompt = formatCitationsForPrompt([...baziCitations, ...ziweiCitations]);
  assert(evidencePrompt.includes('SRC-030 · S2 · cross_verification_only'), 'formatted citations must expose source grade and allowed use');
  assert(evidencePrompt.includes('不得覆盖机械排盘事实'), 'formatted citations must forbid source excerpts from overriding chart facts');

  console.log(JSON.stringify({
    ok: true,
    corpusRoot,
    skills: registry.skills.length,
    smokeCases: smoke.cases.length,
    skippedSmokeCases: skipped,
    hexagramCitationCount: hexagramCitations.length,
    productionRoutes: { bazi: baziSkills, ziwei: ziweiSkills },
    results,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
