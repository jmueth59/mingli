import { DREAM_LIBRARY_VERSION, DREAM_LIST, matchDreamEntries } from '../src/lib/dream/dream-list';
import { restoreDreamReadingSnapshot } from '../src/lib/dream/reading';
import { getDreamSections, parseInterpretSections } from '../src/lib/interpret/format';
import { mockDreamStream } from '../src/lib/interpret/mock';
import { buildInterpretPrompt, type DreamContext } from '../src/lib/interpret/prompts';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

async function collect(stream: AsyncGenerator<string, void, void>): Promise<string> {
  let output = '';
  for await (const chunk of stream) output += chunk;
  return output;
}

function toContext(dreamText: string, question: string): DreamContext {
  return {
    mode: 'dream',
    dreamText,
    question,
    matchedEntries: matchDreamEntries(dreamText).map(({ entry, matchedKeywords }) => ({
      id: entry.id,
      label: entry.label,
      labelEn: entry.labelEn,
      matchedKeywords,
      culturalNote: entry.culturalNote,
      reflectionPrompts: entry.reflectionPrompts,
    })),
  };
}

async function main() {
  assertEqual('dream library version', DREAM_LIBRARY_VERSION, 'mingli-cultural-dream-v2');
  assert(DREAM_LIST.length >= 24, 'dream motif library should have enough baseline entries');
  assert(DREAM_LIST.every((entry) => entry.id && entry.label && entry.labelEn), 'every motif should have stable localized identity');
  assert(DREAM_LIST.every((entry) => entry.keywords.length > 0), 'every motif should have keywords');
  assert(DREAM_LIST.every((entry) => entry.keywordsEn.length > 0), 'every motif should have English keywords');
  assert(DREAM_LIST.every((entry) => entry.reflectionPrompts.length >= 2), 'every motif should include reflection prompts');
  assertEqual('dream IDs should be unique', new Set(DREAM_LIST.map((entry) => entry.id)).size, DREAM_LIST.length);
  const allKeywords = DREAM_LIST.flatMap((entry) => entry.keywords);
  assertEqual('dream keywords should be unique', new Set(allKeywords).size, allKeywords.length);
  const allEnglishKeywords = DREAM_LIST.flatMap((entry) => entry.keywordsEn);
  assertEqual('English dream keywords should be unique', new Set(allEnglishKeywords).size, allEnglishKeywords.length);

  const snakeBite = matchDreamEntries('昨晚梦见自己被蛇咬，后来遇到洪水。');
  assert(snakeBite.some((match) => match.entry.id === 'snake-bite'), 'specific snake-bite motif should match');
  assert(snakeBite.some((match) => match.entry.id === 'water'), 'distinct water motif should also match');
  assert(!snakeBite.some((match) => match.entry.id === 'snake'), 'specific snake-bite motif should suppress generic snake');

  const houseFire = matchDreamEntries('梦到家中失火，我跑到楼下。');
  assertEqual('specific home-fire motif count', houseFire.length, 1);
  assertEqual('specific home-fire motif ID', houseFire[0]?.entry.id, 'house-fire');

  const unknown = matchDreamEntries('梦到一串没有意义的符号在墙上移动。');
  assertEqual('unknown dream should return no motifs', unknown.length, 0);

  const traditional = matchDreamEntries('夢見一條巨龍飛過，接著房子著火。');
  assert(traditional.some((match) => match.entry.id === 'dragon'), 'traditional dragon motif should match');
  assert(traditional.some((match) => match.entry.id === 'house-fire'), 'traditional house-fire motif should match');

  const english = matchDreamEntries('A snake bit me and then I escaped a flood.');
  assert(english.some((match) => match.entry.id === 'snake-bite'), 'English snake-bite motif should match');
  assert(english.some((match) => match.entry.id === 'water'), 'English flood motif should match');
  assert(!english.some((match) => match.entry.id === 'snake'), 'specific English snake-bite motif should suppress generic snake');

  const falsePositive = matchDreamEntries('梦到坐火车去买水果和龙虾。');
  assertEqual('common compound words should not trigger single-character motifs', falsePositive.length, 0);

  const ctx = toContext('梦见自己被蛇咬，但后来从洪水里游出来。', '这个梦和最近的事业选择有什么可核对的线索？');
  const simplifiedPrompt = buildInterpretPrompt(ctx, 'zh');
  const traditionalPrompt = buildInterpretPrompt(ctx, 'zh-TW');
  const englishPrompt = buildInterpretPrompt(ctx, 'en');
  assert(simplifiedPrompt.user.includes('被蛇咬'), 'prompt should include the submitted dream');
  assert(simplifiedPrompt.user.includes('编辑性文化注释'), 'prompt should disclose editorial motif provenance');
  assert(simplifiedPrompt.system.includes('不是古籍原文、心理学诊断或未来事实'), 'system should define evidence limits');
  assert(simplifiedPrompt.system.includes('把梦境解释成疾病、灾祸、生死'), 'system should reject high-risk prophecy');
  assert(!simplifiedPrompt.system.includes('基于传统周公解梦'), 'system should not claim Zhou Gong provenance');
  assert(traditionalPrompt.user.includes('【夢境事實】'), 'traditional prompt should require traditional section headings');
  assert(englishPrompt.user.includes('【Dream Details】'), 'English prompt should require English section headings');
  assert(!simplifiedPrompt.user.includes('[object Object]'), 'prompt must not serialize objects incorrectly');
  assert(!simplifiedPrompt.user.includes('undefined'), 'prompt must not leak undefined');
  const longDreamTail = `前半段${'场景'.repeat(260)}结尾仍然在下雨`;
  const longPrompt = buildInterpretPrompt(toContext(longDreamTail, '请梳理完整梦境。'), 'zh');
  assert(longPrompt.user.includes('结尾仍然在下雨'), 'prompt must retain the full accepted dream description');

  const restored = restoreDreamReadingSnapshot(JSON.stringify({
    libraryVersion: DREAM_LIBRARY_VERSION,
    dreamText: '服务端保存的梦：被蛇咬后遇到洪水。',
    motifIds: ['tampered-id'],
  }), '服务端保存的问题');
  assertEqual('stored dream text should restore', restored.dreamText, '服务端保存的梦：被蛇咬后遇到洪水。');
  assert(restored.matches.some((match) => match.entry.id === 'snake-bite'), 'stored snapshot should rebuild motifs from server library');
  assert(!restored.matches.some((match) => match.entry.id === 'tampered-id'), 'stored motif IDs should not override canonical matching');

  const outputs = {
    'zh-CN': await collect(mockDreamStream(ctx, 'zh-CN')),
    'zh-TW': await collect(mockDreamStream(ctx, 'zh-TW')),
    en: await collect(mockDreamStream(ctx, 'en')),
  };
  for (const [language, output] of Object.entries(outputs)) {
    const parsed = parseInterpretSections(output, 'dream', language);
    assert(parsed.sections.overview.length > 0, `${language} mock should parse overview`);
    assert(parsed.sections.master.length > 0, `${language} mock should parse motif section`);
    assert(parsed.sections.targeted.length > 0, `${language} mock should parse question section`);
    assert(parsed.sections.action.length > 0, `${language} mock should parse action section`);
    for (const section of getDreamSections(language)) {
      assert(output.includes(section.title), `${language} mock should include ${section.title}`);
    }
  }
  assert(!/[\u3400-\u9fff]/u.test(outputs.en), 'English mock should not contain Chinese characters');
  assert(!/[这实据为后发从请梦]/u.test(outputs['zh-TW']), 'traditional mock should avoid common simplified characters');
  for (const output of Object.values(outputs)) {
    assert(!output.includes('周公解梦'), 'mock should not claim Zhou Gong provenance');
    assert(!output.includes('现代心理学'), 'mock should not claim modern psychology provenance');
    assert(!/进财|贵人相助|马上有好事|主有喜事|飞黄腾达/u.test(output), 'mock should avoid deterministic fortune claims');
  }

  console.log(JSON.stringify({
    ok: true,
    checks: {
      libraryCount: DREAM_LIST.length,
      stableUniqueIds: true,
      uniqueKeywords: true,
      multilingualMatching: true,
      compoundFalsePositiveSuppression: true,
      fullDreamPrompt: true,
      specificMatchSuppression: true,
      multipleDistinctMotifs: true,
      canonicalStoredRestore: true,
      honestProvenance: true,
      languageSections: Object.keys(outputs),
      languagePurity: true,
      antiDeterministicClaims: true,
    },
  }, null, 2));
}

main();
