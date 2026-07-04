import { calcBazhai, calcMinggua, getYounianForZhai, isZhaiSuitable } from '../src/lib/fengshui/bazhai';
import { calcBaziFengshui } from '../src/lib/fengshui/bazi';
import { calcDate } from '../src/lib/fengshui/date';
import { calcHouse } from '../src/lib/fengshui/house';
import { calcSha } from '../src/lib/fengshui/sha';
import {
  buildBazhaiPrompt,
  buildBaziFengshuiPrompt,
  buildDatePrompt,
  buildHousePrompt,
  buildShaPrompt,
} from '../src/lib/fengshui/prompts';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertPromptReadable(label: string, prompt: { system: string; user: string }) {
  assert(!prompt.user.includes('[object Object]'), `${label} prompt must not serialize objects`);
  assert(!prompt.user.includes('undefined'), `${label} prompt must not leak undefined`);
  assert(prompt.system.length > 0, `${label} prompt should include system text`);
  assert(prompt.user.length > 0, `${label} prompt should include user text`);
}

assertEqual('1979 male minggua', calcMinggua(1979, 'male'), 3);
assertEqual('1979 female minggua', calcMinggua(1979, 'female'), 3);
assertEqual('1999 male digit reduction', calcMinggua(1999, 'male'), 1);
assertEqual('1999 female digit reduction', calcMinggua(1999, 'female'), 8);
assertEqual('2000 male post-2000 formula', calcMinggua(2000, 'male'), 9);
assertEqual('2000 female post-2000 formula', calcMinggua(2000, 'female'), 6);
assertEqual('2005 male post-2000 formula', calcMinggua(2005, 'male'), 4);
assertEqual('2005 female post-2000 formula', calcMinggua(2005, 'female'), 2);
assertEqual('2009 male zero maps to 9', calcMinggua(2009, 'male'), 9);

let invalidYearRejected = false;
try {
  calcMinggua(1899, 'male');
} catch {
  invalidYearRejected = true;
}
assert(invalidYearRejected, 'calcMinggua should reject years outside supported range');

const bazhai2005Male = calcBazhai({ year: 2005, gender: 'male' });
assertEqual('2005 male minggua name', bazhai2005Male.mingguaName, '巽');
assertEqual('2005 male group', bazhai2005Male.group, 'east');
assert(bazhai2005Male.suitableHouseFacings.includes('坎宅'), 'east minggua should include east-four houses');

const bazhai2005Female = calcBazhai({ year: 2005, gender: 'female' });
assertEqual('2005 female minggua name', bazhai2005Female.mingguaName, '坤');
assertEqual('2005 female group', bazhai2005Female.group, 'west');
assert(bazhai2005Female.suitableHouseFacings.includes('乾宅'), 'west minggua should include west-four houses');

const kanYounian = getYounianForZhai('坎宅');
assertEqual('坎宅 生气', kanYounian['生气'], '东南');
assertEqual('坎宅 绝命', kanYounian['绝命'], '西北');
assertEqual('巽命 suitable for 坎宅', isZhaiSuitable(4, '坎宅'), true);
assertEqual('巽命 unsuitable for 乾宅', isZhaiSuitable(4, '乾宅'), false);

const house = calcHouse({
  sittingMountain: '北',
  moveInYear: 2026,
  residentBirthYear: 2005,
  residentGender: 'male',
  layoutDescription: '大门朝南, 客厅在南侧。',
});
assertEqual('house facing', house.facing, '南');
assertEqual('house zhai gua', house.zhaiGua, '坎宅');
assertEqual('house current yun', house.yun, 9);
assertEqual('house resident minggua uses corrected formula', house.residentMinggua?.minggua, 4);

const dateResult = calcDate({
  eventType: 'moveIn',
  startDate: '2026-07-01',
  endDate: '2026-07-31',
  birthYear: 1990,
});
assertEqual('date range days', dateResult.range.days, 31);
assertEqual('date top picks count', dateResult.topPicks.length, 3);
assertEqual('date avoid days count', dateResult.avoidDays.length, 2);
assert(dateResult.days.every((day) => day.date.startsWith('2026-07-')), 'date result should stay inside requested month');

const sha = calcSha({
  description: '大门对着路, 像直路正冲。卧室有横梁压床, 还有镜子对床。',
});
assertEqual('sha hit count', sha.hitCount, 3);
assertEqual('sha overall severity', sha.overallSeverity, 'severe');
assert(sha.hits[0]?.name.includes('路冲煞'), 'severe external sha should be sorted first');
assert(sha.hits.some((hit) => hit.name === '横梁压床'), 'sha should detect beam over bed');
assert(sha.hits.some((hit) => hit.name === '镜对床'), 'sha should detect mirror facing bed');

const baziFengshui = calcBaziFengshui({
  gender: 'male',
  year: 1979,
  month: 5,
  day: 4,
  hour: 0,
});
assert(['木', '火', '土', '金', '水'].includes(baziFengshui.primaryElement), 'bazi fengshui should resolve primary element');
assert(baziFengshui.directions.primary.length > 0, 'bazi fengshui should resolve primary direction');
assert(baziFengshui.colors.lucky.length > 0, 'bazi fengshui should resolve lucky colors');

const bazhaiPrompt = buildBazhaiPrompt({
  mode: 'fengshui-bazhai',
  input: { year: 2005, gender: 'male', question: '适合住什么朝向?' },
  result: bazhai2005Male,
  question: '适合住什么朝向?',
});
assertPromptReadable('bazhai', bazhaiPrompt);
assert(bazhaiPrompt.user.includes('命卦: 巽(4)'), 'bazhai prompt should include corrected minggua');

const housePrompt = buildHousePrompt({
  mode: 'fengshui-house',
  input: {
    sittingMountain: '北',
    moveInYear: 2026,
    residentBirthYear: 2005,
    residentGender: 'male',
    layoutDescription: '大门朝南, 客厅在南侧。',
  },
  result: house,
});
assertPromptReadable('house', housePrompt);
assert(housePrompt.user.includes('宅卦: 坎宅'), 'house prompt should include zhai gua');

const datePrompt = buildDatePrompt({
  mode: 'fengshui-date',
  input: {
    eventType: 'moveIn',
    startDate: '2026-07-01',
    endDate: '2026-07-31',
    birthYear: 1990,
  },
  result: dateResult,
});
assertPromptReadable('date', datePrompt);
assert(datePrompt.user.includes('3 个最吉日'), 'date prompt should include top picks block');

const shaPrompt = buildShaPrompt({
  mode: 'fengshui-sha',
  input: { description: sha.description },
  result: sha,
});
assertPromptReadable('sha', shaPrompt);
assert(shaPrompt.user.includes('路冲煞'), 'sha prompt should include detected sha');

const baziPrompt = buildBaziFengshuiPrompt({
  mode: 'fengshui-bazi',
  input: {
    gender: 'male',
    year: 1979,
    month: 5,
    day: 4,
    hour: 0,
  },
  result: baziFengshui,
});
assertPromptReadable('bazi fengshui', baziPrompt);
assert(baziPrompt.user.includes(`用神对应五行: ${baziFengshui.primaryElement}`), 'bazi prompt should include primary element');

console.log(JSON.stringify({
  ok: true,
  checks: {
    minggua: {
      male1979: calcMinggua(1979, 'male'),
      male1999: calcMinggua(1999, 'male'),
      male2005: calcMinggua(2005, 'male'),
      female2005: calcMinggua(2005, 'female'),
    },
    bazhai: {
      male2005: `${bazhai2005Male.mingguaName}/${bazhai2005Male.group}`,
      female2005: `${bazhai2005Female.mingguaName}/${bazhai2005Female.group}`,
    },
    house: {
      zhaiGua: house.zhaiGua,
      facing: house.facing,
      residentMinggua: house.residentMinggua,
    },
    date: {
      days: dateResult.range.days,
      topPicks: dateResult.topPicks.map((day) => `${day.date}:${day.jianXing}`),
      avoidDays: dateResult.avoidDays.map((day) => `${day.date}:${day.jianXing}`),
    },
    sha: {
      hitCount: sha.hitCount,
      names: sha.hits.map((hit) => hit.name),
    },
    baziFengshui: {
      primaryElement: baziFengshui.primaryElement,
      primaryDirection: baziFengshui.directions.primary,
    },
    promptsReadable: true,
    invalidYearRejected,
  },
}, null, 2));
