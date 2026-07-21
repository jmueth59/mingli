import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import { getNamingSections, parseInterpretSections } from '../src/lib/interpret/format';
import { NAMING_METHOD_VERSION, suggestNames, type NameCandidate } from '../src/lib/naming/suggest';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertCandidate(candidate: NameCandidate, useGodElement: string, label: string) {
  assert(candidate.name.length === 2, `${label} should contain two given-name characters`);
  assert(candidate.characters.length === 2, `${label} should expose two character facts`);
  assert(candidate.characters.every((character) => character.meaningEn.length > 0), `${label} should expose English character meanings`);
  assert(candidate.meaningEn.length > 0, `${label} should expose an English combined meaning`);
  assert(candidate.elements.length === 2, `${label} should expose two editorial tags`);
  assert(candidate.characters.map((entry) => entry.char).join('') === candidate.name, `${label} character facts should match name`);
  assert(candidate.characters.every((entry) => entry.pinyin && entry.meaning && entry.element), `${label} facts should be complete`);
  assert(candidate.matchedUseGodCount >= 1 && candidate.matchedUseGodCount <= 2, `${label} should match the useful-element tag`);
  assert(candidate.elements.filter((element) => element === useGodElement).length === candidate.matchedUseGodCount, `${label} match count should be reproducible`);
  assert(!('wuge' in candidate), `${label} must not expose unsupported Five Grids`);
  assert(!('score' in candidate), `${label} must not expose an unsupported fortune score`);
}

const male = suggestNames('王', 2024, 1, 1, 23, 'male', 3, { minute: 0 });
assertEqual('method version', male.method.id, NAMING_METHOD_VERSION);
assertEqual('method evidence grade', male.method.evidenceGrade, 'product-convention');
assertEqual('five grid disabled', male.method.fiveGridUsed, false);
assertEqual('male candidate count', male.candidates.length, 3);
assertEqual('male names unique', new Set(male.candidates.map((candidate) => candidate.name)).size, 3);
assertEqual('male first characters diverse', new Set(male.candidates.map((candidate) => candidate.name[0])).size, 3);
assertEqual('male second characters diverse', new Set(male.candidates.map((candidate) => candidate.name[1])).size, 3);
male.candidates.forEach((candidate, index) => assertCandidate(candidate, male.bazi.useGodElement, `male candidate ${index + 1}`));

const female = suggestNames('李', 2024, 6, 1, 11, 'female', 3, { minute: 0 });
assertEqual('female candidate count', female.candidates.length, 3);
assertEqual('female first characters diverse', new Set(female.candidates.map((candidate) => candidate.name[0])).size, 3);
assertEqual('female second characters diverse', new Set(female.candidates.map((candidate) => candidate.name[1])).size, 3);
assert(female.candidates.some((candidate) => !male.candidates.some((maleCandidate) => maleCandidate.name === candidate.name)), 'gender preference pools should not collapse to identical results');
female.candidates.forEach((candidate, index) => assertCandidate(candidate, female.bazi.useGodElement, `female candidate ${index + 1}`));

const compoundSurname = suggestNames('欧阳', 2024, 6, 1, 11, 'female', 3, { minute: 0 });
assertEqual('compound surname retained', compoundSurname.surname, '欧阳');
assertEqual('compound surname candidate count', compoundSurname.candidates.length, 3);

const elementCases = new Map<string, ReturnType<typeof suggestNames>>();
for (let year = 2019; year <= 2026 && elementCases.size < 5; year += 1) {
  for (let month = 1; month <= 12 && elementCases.size < 5; month += 1) {
    const result = suggestNames('王', year, month, 15, 12, 'male', 3);
    if (!elementCases.has(result.bazi.useGodElement)) elementCases.set(result.bazi.useGodElement, result);
  }
}
assertEqual('all useful-element libraries reachable', elementCases.size, 5);
for (const [element, maleResult] of elementCases) {
  maleResult.candidates.forEach((candidate, index) => assertCandidate(candidate, element, `${element} male candidate ${index + 1}`));
  const femaleResult = suggestNames('李', maleResult.inputSolar.year, maleResult.inputSolar.month, maleResult.inputSolar.day, maleResult.inputSolar.hour, 'female', 3);
  assertEqual(`${element} female useful element`, femaleResult.bazi.useGodElement, element);
  femaleResult.candidates.forEach((candidate, index) => assertCandidate(candidate, element, `${element} female candidate ${index + 1}`));
}

const trueSolar = suggestNames('赵', 2024, 1, 1, 1, 'male', 3, {
  minute: 10,
  trueSolarTime: true,
  longitude: 104.07,
});
assertEqual('true solar effective hour', trueSolar.solar.hour, 0);
assertEqual('true solar effective minute', trueSolar.solar.minute, 3);
assertEqual('true solar longitude correction', trueSolar.timeAdjustment?.longitudeCorrectionMinutes, -63.72);

let invalidDateRejected = false;
try {
  suggestNames('陈', 2023, 2, 29, 12, 'male', 3);
} catch {
  invalidDateRejected = true;
}
assert(invalidDateRejected, 'invalid Gregorian dates must be rejected through calcBazi');

function namingContext(result: typeof trueSolar) {
  return {
    mode: 'naming' as const,
    question: '希望读音稳重，并核对家庭方言谐音',
    method: result.method,
    surname: result.surname,
    birthInfo: {
      year: result.inputSolar.year,
      month: result.inputSolar.month,
      day: result.inputSolar.day,
      hour: result.inputSolar.hour,
      minute: result.inputSolar.minute,
      trueSolarTime: true,
      longitude: 104.07,
      standardMeridian: 120,
    },
    inputSolar: result.inputSolar,
    solar: result.solar,
    timeAdjustment: result.timeAdjustment,
    dayMaster: result.bazi.dayMaster,
    dayMasterElement: result.bazi.dayMasterElement,
    useGod: result.bazi.useGod,
    useGodElement: result.bazi.useGodElement,
    candidates: result.candidates,
  };
}

for (const language of ['zh-CN', 'zh-TW', 'en'] as const) {
  const prompt = buildInterpretPrompt(namingContext(trueSolar), language);
  const titles = getNamingSections(language).map((section) => section.title);
  titles.forEach((title) => assert(prompt.user.includes(title), `${language} prompt should require ${title}`));
  assert(prompt.user.includes(`赵${trueSolar.candidates[0].name}`), `${language} prompt should include canonical candidate`);
  if (language === 'en') {
    assert(prompt.user.includes(trueSolar.candidates[0].meaningEn), 'English prompt should include English candidate meanings');
  }
  assert(prompt.user.includes('curated-character-tags-v1'), `${language} prompt should include method version`);
  assert(prompt.user.includes('未使用康熙笔画、三才五格或吉凶分数'), `${language} prompt should state unsupported methods are absent`);
  assert(!prompt.user.includes('[object Object]') && !prompt.user.includes('undefined'), `${language} prompt should be serializable`);

  const sample = titles.map((title, index) => `${title}\nsection-${index + 1}`).join('\n\n');
  const parsed = parseInterpretSections(sample, 'naming', language);
  assert(Object.values(parsed.sections).every(Boolean), `${language} section parser should recognize all headings`);
}

console.log(JSON.stringify({
  ok: true,
  checks: {
    methodVersion: NAMING_METHOD_VERSION,
    evidenceGrade: male.method.evidenceGrade,
    fiveGridUsed: male.method.fiveGridUsed,
    maleCandidates: male.candidates.map((candidate) => ({ name: `王${candidate.name}`, elements: candidate.elements })),
    femaleCandidates: female.candidates.map((candidate) => ({ name: `李${candidate.name}`, elements: candidate.elements })),
    compoundSurname: compoundSurname.surname,
    trueSolarMode: {
      input: trueSolar.inputSolar,
      effective: trueSolar.solar,
      longitudeCorrectionMinutes: trueSolar.timeAdjustment?.longitudeCorrectionMinutes,
    },
    invalidDateRejected,
    coveredElements: [...elementCases.keys()].sort(),
    languages: ['zh-CN', 'zh-TW', 'en'],
  },
}, null, 2));
