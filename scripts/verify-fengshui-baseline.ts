import { calcBazhai, calcMinggua, getYounianForZhai, isZhaiSuitable } from '../src/lib/fengshui/bazhai';
import { calcBaziFengshui } from '../src/lib/fengshui/bazi';
import { calcDate } from '../src/lib/fengshui/date';
import { annualCenterStar, calcFlyingStar } from '../src/lib/fengshui/flying-star';
import { calcHouse } from '../src/lib/fengshui/house';
import {
  buildBazhaiPrompt,
  buildBaziFengshuiPrompt,
  buildDatePrompt,
  buildFlyingStarPrompt,
  buildHousePrompt,
  buildShaPrompt,
  getFengshuiSections,
} from '../src/lib/fengshui/prompts';
import { calcSha } from '../src/lib/fengshui/sha';
import {
  mockFengshuiBazhaiStream,
  mockFengshuiBaziStream,
  mockFengshuiDateStream,
  mockFengshuiFlyingStarStream,
  mockFengshuiHouseStream,
  mockFengshuiShaStream,
} from '../src/lib/interpret/mock';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertThrows(label: string, action: () => unknown) {
  let threw = false;
  try {
    action();
  } catch {
    threw = true;
  }
  assert(threw, `${label}: expected an error`);
}

function assertPrompt(label: string, prompt: { system: string; user: string }, requiredTitle: string) {
  assert(prompt.system.includes(requiredTitle), `${label}: system must require localized section titles`);
  assert(prompt.system.includes('Do not') || prompt.system.includes('不预测') || prompt.system.includes('不預測'), `${label}: system must state evidence boundaries`);
  assert(!prompt.user.includes('[object Object]'), `${label}: user prompt must serialize structured data`);
  assert(!prompt.user.includes('undefined'), `${label}: user prompt must not leak undefined`);
  assert(prompt.user.length > 50, `${label}: user prompt must include facts`);
}

assertEqual('1979 male minggua', calcMinggua(1979, 'male'), 3);
assertEqual('1999 male minggua', calcMinggua(1999, 'male'), 1);
assertEqual('2005 male minggua', calcMinggua(2005, 'male'), 4);
assertEqual('2005 female minggua', calcMinggua(2005, 'female'), 2);
assertThrows('minggua year range', () => calcMinggua(1899, 'male'));

const bazhaiWithoutHouse = calcBazhai({ year: 2005, gender: 'male' });
assertEqual('bazhai method id', bazhaiWithoutHouse.method.id, 'bazhai-gregorian-year-v1');
assertEqual('bazhai outcome claims', bazhaiWithoutHouse.method.outcomeClaims, false);
assertEqual('bazhai does not invent a residence', bazhaiWithoutHouse.selectedHouse, null);
assert(bazhaiWithoutHouse.sameGroupHouses.includes('坎宅'), 'east-group result should list named east-group residences');
assert(!('suitableHouseFacings' in bazhaiWithoutHouse), 'legacy suitable-house output must be removed');

const bazhaiWithHouse = calcBazhai({ year: 2005, gender: 'male', sittingMountain: '北' });
assertEqual('selected residence name', bazhaiWithHouse.selectedHouse?.zhaiGua, '坎宅');
assertEqual('selected residence facing', bazhaiWithHouse.selectedHouse?.facing, '南');
assertEqual('selected same group', bazhaiWithHouse.selectedHouse?.sameGroup, true);
assertEqual('坎宅 生气 named category', getYounianForZhai('坎宅').生气, '东南');
assertEqual('巽命/坎宅 group match', isZhaiSuitable(4, '坎宅'), true);

const house = calcHouse({
  sittingMountain: '北',
  residentBirthYear: 2005,
  residentGender: 'male',
  layoutDescription: '大门朝南，客厅在南侧。',
});
assertEqual('house method id', house.method.id, 'house-orientation-checklist-v1');
assertEqual('house flying star disabled', house.method.flyingStarComputed, false);
assertEqual('house expected facing', house.expectedFacing, '南');
assertEqual('house zhai gua', house.zhaiGua, '坎宅');
assertEqual('house resident minggua', house.residentMinggua?.minggua, 4);
assertEqual('house checklist length', house.checklist.length, 4);
assert(!('board' in house), 'unverified flying-star board must be removed');
const inconsistentHouse = calcHouse({ sittingMountain: '北', facing: '东' });
assertEqual('house inconsistent direction review', inconsistentHouse.orientationConsistency, 'needs-measurement-review');
assertThrows('resident fields must be paired', () => calcHouse({ sittingMountain: '北', residentBirthYear: 2000 }));

const dateResult = calcDate({ eventType: 'moveIn', startDate: '2026-07-01', endDate: '2026-07-31', birthYear: 1990 });
assertEqual('date method id', dateResult.method.id, 'twelve-day-officer-reference-v1');
assertEqual('date ranking disabled', dateResult.method.rankingUsed, false);
assertEqual('date range days', dateResult.range.days, 31);
assertEqual('date facts count', dateResult.days.length, 31);
assert(dateResult.days.every((day) => day.date.startsWith('2026-07-')), 'date facts must stay inside requested month');
assert(!('topPicks' in dateResult) && !('avoidDays' in dateResult), 'date rankings must be removed');
assert(dateResult.days.every((day) => !('score' in day) && !('yi' in day) && !('ji' in day)), 'day facts must not contain scores or recommendations');
assertThrows('invalid Gregorian date', () => calcDate({ eventType: 'open', startDate: '2026-02-30', endDate: '2026-03-02' }));
assertThrows('date range cap', () => calcDate({ eventType: 'open', startDate: '2026-01-01', endDate: '2026-04-01' }));

const sha = calcSha({ description: '大门对着直路，卧室有横梁，晚上镜子对床会反光。' });
assertEqual('sha method id', sha.method.id, 'space-observation-keywords-v1');
assertEqual('sha visual confirmation', sha.method.visualConfirmation, false);
assertEqual('sha outcome claims', sha.method.outcomeClaims, false);
assertEqual('sha hit count', sha.hitCount, 3);
assert(sha.hits.some((hit) => hit.traditionalLabel === '路冲'), 'road-alignment label should be detected');
assert(sha.hits.every((hit) => !('remedy' in hit) && !('severity' in hit)), 'sha hits must not contain remedies or severity diagnoses');
assert(!/(铜葫芦|凸镜|符咒|化煞)/.test(JSON.stringify(sha)), 'sha result must not prescribe magical cures');

const baziTheme = calcBaziFengshui({
  gender: 'male', year: 1979, month: 5, day: 4, hour: 13, minute: 27,
  trueSolarTime: true, longitude: 109, standardMeridian: 120,
});
assertEqual('bazi space method id', baziTheme.method.id, 'wuxing-space-theme-v1');
assertEqual('bazi spatial prescription disabled', baziTheme.method.spatialPrescription, false);
assertEqual('bazi input hour uses clock hour', baziTheme.inputSolar.hour, 13);
assertEqual('bazi input minute preserved', baziTheme.inputSolar.minute, 27);
assert(['木', '火', '土', '金', '水'].includes(baziTheme.primaryElement), 'bazi theme must resolve a primary element');
assert(baziTheme.theme.primary.colors.length > 0 && baziTheme.theme.primary.materials.length > 0, 'bazi theme must expose editorial theme values');
assert(!('directions' in baziTheme) && !('colors' in baziTheme), 'legacy lucky/avoid prescriptions must be removed');

assertEqual('2024 annual center', annualCenterStar(2024), 3);
assertEqual('2025 annual center', annualCenterStar(2025), 2);
assertEqual('2026 annual center', annualCenterStar(2026), 1);
assertEqual('2027 annual center wraps to nine', annualCenterStar(2027), 9);
const flyingStarBeforeLiChun = calcFlyingStar({ date: '2026-02-03' });
const flyingStarAfterLiChun = calcFlyingStar({ date: '2026-02-04' });
const flyingStarLateLiChunDay = calcFlyingStar({ date: '2025-02-03' });
assertEqual('before Li Chun uses prior annual cycle', flyingStarBeforeLiChun.boundary.effectiveYear, 2025);
assertEqual('after Li Chun uses current annual cycle', flyingStarAfterLiChun.boundary.effectiveYear, 2026);
assertEqual('Li Chun date after transition has one in center', flyingStarAfterLiChun.centerStar.number, 1);
assertEqual('Li Chun after-noon transition remains prior year at noon', flyingStarLateLiChunDay.boundary.effectiveYear, 2024);
assertEqual('same-day boundary is surfaced', flyingStarLateLiChunDay.boundary.sameDayBoundary, true);
assertEqual('2026 is period nine', flyingStarAfterLiChun.period.number, 9);
assertEqual('period nine starts in 2024', flyingStarAfterLiChun.period.startYear, 2024);
assertEqual('period nine ends in 2043', flyingStarAfterLiChun.period.endYear, 2043);
assertEqual('flying-star method id', flyingStarAfterLiChun.method.id, 'annual-nine-palace-lichun-v1');
assertEqual('flying-star year boundary time zone', flyingStarAfterLiChun.boundary.timeZone, 'Asia/Shanghai');
assertEqual('flying-star center formula', flyingStarAfterLiChun.method.centerRule, 'eleven-minus-digital-root-wrapped-one-to-nine');
assertEqual('annual board only', flyingStarAfterLiChun.method.annualBoardOnly, true);
assertEqual('annual board has nine palaces', flyingStarAfterLiChun.palaces.length, 9);
assertEqual('forward flight starts at center', flyingStarAfterLiChun.palaces[0].direction, '中');
assertEqual('forward flight second palace', flyingStarAfterLiChun.palaces[1].direction, '西北');
assertEqual('forward flight ends southeast', flyingStarAfterLiChun.palaces[8].direction, '东南');
assertEqual('2026 northwest receives star two', flyingStarAfterLiChun.palaces[1].star.number, 2);
assertThrows('invalid flying-star date', () => calcFlyingStar({ date: '2026-02-30' }));

const bazhaiPrompt = buildBazhaiPrompt({ mode: 'fengshui-bazhai', input: { year: 2005, gender: 'male' }, result: bazhaiWithoutHouse }, 'zh-CN');
const housePrompt = buildHousePrompt({ mode: 'fengshui-house', input: { sittingMountain: '北' }, result: house }, 'zh-TW');
const datePrompt = buildDatePrompt({ mode: 'fengshui-date', input: { eventType: 'moveIn', startDate: '2026-07-01', endDate: '2026-07-31' }, result: dateResult }, 'en');
const shaPrompt = buildShaPrompt({ mode: 'fengshui-sha', input: { description: sha.description }, result: sha }, 'zh-CN');
const baziPrompt = buildBaziFengshuiPrompt({ mode: 'fengshui-bazi', input: { gender: 'male', year: 1979, month: 5, day: 4, hour: 13 }, result: baziTheme }, 'en');
const flyingStarPrompt = buildFlyingStarPrompt({ mode: 'fengshui-flying-star', input: { date: '2026-02-04' }, result: flyingStarAfterLiChun }, 'zh-TW');
const flyingStarEnglishPrompt = buildFlyingStarPrompt({ mode: 'fengshui-flying-star', input: { date: '2026-02-04' }, result: flyingStarAfterLiChun }, 'en');
assertPrompt('bazhai', bazhaiPrompt, '【计算口径】');
assertPrompt('house', housePrompt, '【輸入事實】');
assertPrompt('date', datePrompt, '【Calendar Facts】');
assertPrompt('sha', shaPrompt, '【命中文本】');
assertPrompt('bazi theme', baziPrompt, '【Ba Zi Facts】');
assertPrompt('annual flying star', flyingStarPrompt, '【年界與算法】');
assertPrompt('annual flying star English', flyingStarEnglishPrompt, '【Year Boundary and Method】');
assert(!datePrompt.user.includes('topPicks') && !datePrompt.user.includes('score'), 'date prompt must not contain ranking fields');
assert(!housePrompt.user.includes('prosperousDirection') && !housePrompt.user.includes('wuHuangDirection'), 'house prompt must not contain fabricated flying-star sectors');
assert(!shaPrompt.user.includes('remedy') && !shaPrompt.user.includes('severity'), 'sha prompt must not contain remedies or severity diagnosis');
assert(!baziPrompt.user.includes('bedroom') && !baziPrompt.user.includes('mainDoor'), 'bazi prompt must not contain room placement prescriptions');
assert(flyingStarPrompt.user.includes('annualBoardOnly') && flyingStarPrompt.user.includes('outcomeClaims'), 'flying-star prompt must preserve annual-only and outcome boundaries');
assert(flyingStarPrompt.user.includes('一白貪狼') && flyingStarPrompt.user.includes('東南'), 'Traditional flying-star prompt must localize internal labels');
assert(!/[\u3400-\u9fff]/u.test(flyingStarEnglishPrompt.user), 'English flying-star prompt facts must not contain Han characters');
assert(!/[\u3400-\u9fff]/u.test(flyingStarEnglishPrompt.system), 'English flying-star system prompt must not contain Han characters');

assertEqual('traditional section title', getFengshuiSections('date', 'zh-TW')[0].title, '【曆法事實】');
assertEqual('English section title', getFengshuiSections('sha', 'en')[3].title, '【Professional Boundaries】');
assertEqual('flying-star English section title', getFengshuiSections('flying-star', 'en')[0].title, '【Year Boundary and Method】');

async function collect(stream: AsyncGenerator<string, void, void>) {
  let output = '';
  for await (const chunk of stream) output += chunk;
  return output;
}

async function verifyMockOutputs() {
const englishMockOutputs = await Promise.all([
  collect(mockFengshuiBazhaiStream({ mode: 'fengshui-bazhai', input: { year: 2005, gender: 'male' }, result: bazhaiWithoutHouse }, 'en')),
  collect(mockFengshuiHouseStream({ mode: 'fengshui-house', input: { sittingMountain: '北' }, result: house }, 'en')),
  collect(mockFengshuiDateStream({ mode: 'fengshui-date', input: { eventType: 'moveIn', startDate: '2026-07-01', endDate: '2026-07-31' }, result: dateResult }, 'en')),
  collect(mockFengshuiShaStream({ mode: 'fengshui-sha', input: { description: sha.description }, result: sha }, 'en')),
  collect(mockFengshuiBaziStream({ mode: 'fengshui-bazi', input: { gender: 'male', year: 1979, month: 5, day: 4, hour: 13 }, result: baziTheme }, 'en')),
  collect(mockFengshuiFlyingStarStream({ mode: 'fengshui-flying-star', input: { date: '2026-02-04' }, result: flyingStarAfterLiChun }, 'en')),
]);
assert(englishMockOutputs.every((output) => !/[\u3400-\u9fff]/u.test(output)), 'English fengshui mocks must not contain Han characters');
assert(englishMockOutputs.every((output) => !output.includes('reported-opposite')), 'English fengshui mocks must not expose internal enums');

const traditionalHouseMock = await collect(mockFengshuiHouseStream({ mode: 'fengshui-house', input: { sittingMountain: '北' }, result: house }, 'zh-TW'));
assert(!traditionalHouseMock.includes('reported-opposite'), 'Traditional house mock must not expose internal enums');
assert(traditionalHouseMock.includes('【坐向核對】') && traditionalHouseMock.includes('朝向由坐山對向推導'), 'Traditional house mock must use localized status text');
const traditionalFlyingStarMock = await collect(mockFengshuiFlyingStarStream({ mode: 'fengshui-flying-star', input: { date: '2026-02-04' }, result: flyingStarAfterLiChun }, 'zh-TW'));
assert(traditionalFlyingStarMock.includes('【年界與算法】') && traditionalFlyingStarMock.includes('不是住宅本命盤'), 'Traditional flying-star mock must preserve annual-board boundaries');

console.log(JSON.stringify({
  ok: true,
  methods: {
    bazhai: bazhaiWithoutHouse.method.id,
    house: house.method.id,
    date: dateResult.method.id,
    sha: sha.method.id,
    bazi: baziTheme.method.id,
    flyingStar: flyingStarAfterLiChun.method.id,
  },
  boundaries: {
    noInventedResidence: bazhaiWithoutHouse.selectedHouse === null,
    noFlyingStarBoard: house.method.flyingStarComputed === false,
    noDateRanking: dateResult.method.rankingUsed === false,
    noSiteDiagnosis: sha.method.visualConfirmation === false,
    noSpatialPrescription: baziTheme.method.spatialPrescription === false,
    annualBoardOnly: flyingStarAfterLiChun.method.annualBoardOnly === true,
  },
  languages: ['zh-CN', 'zh-TW', 'en'],
}, null, 2));
}

void verifyMockOutputs().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
