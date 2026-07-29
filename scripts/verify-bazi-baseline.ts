import { calcBazi, equationOfTimeMinutes } from '../src/lib/bazi/bazi';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';
import type { BaziContext } from '../src/lib/interpret/prompts';
import { buildMockBaziText } from '../src/lib/interpret/mock';
import { getBaziSections, parseInterpretSections } from '../src/lib/interpret/format';
import { getCurrentDateContext } from '../src/lib/current-time';
import {
  DIZHI,
  TIANGAN,
  ZHI_CANG_GAN,
  getChangSheng as getFormulaChangSheng,
  getShiShen,
  type Dizhi,
  type ShiShen,
  type Tiangan,
} from '../src/lib/ziwei-skill/calculator/bazi-enrich/tables';
import { SHISHEN_MAP } from '../src/lib/ziwei-skill/calculator/yiqi-core/ganzhi';
import { getZhiCangGanFull } from '../src/lib/ziwei-skill/calculator/yiqi-core/bazi';
import { getChangSheng as getMappedChangSheng } from '../src/lib/ziwei-skill/calculator/yiqi-core/zhangsheng';
import { getNaYin } from '../src/lib/ziwei-skill/calculator/yiqi-core/nayin';
import { detectZhiRelations, type ZhiRelation } from '../src/lib/ziwei-skill/calculator/bazi-enrich/zhi-relations';
import { DIZHI_HANCANG as TIME_FACTOR_CANG_GAN } from '../src/lib/zhouyi/time-factor';

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assert(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error(label);
}

function pillarsOf(bazi: ReturnType<typeof calcBazi>) {
  return {
    year: bazi.fourPillars.year.ganzhi,
    month: bazi.fourPillars.month.ganzhi,
    day: bazi.fourPillars.day.ganzhi,
    hour: bazi.fourPillars.hour.ganzhi,
  };
}

const EXPECTED_SHISHEN: Record<Tiangan, ShiShen[]> = {
  甲: ['比肩','劫财','食神','伤官','偏财','正财','七杀','正官','偏印','正印'],
  乙: ['劫财','比肩','伤官','食神','正财','偏财','正官','七杀','正印','偏印'],
  丙: ['偏印','正印','比肩','劫财','食神','伤官','偏财','正财','七杀','正官'],
  丁: ['正印','偏印','劫财','比肩','伤官','食神','正财','偏财','正官','七杀'],
  戊: ['七杀','正官','偏印','正印','比肩','劫财','食神','伤官','偏财','正财'],
  己: ['正官','七杀','正印','偏印','劫财','比肩','伤官','食神','正财','偏财'],
  庚: ['偏财','正财','七杀','正官','偏印','正印','比肩','劫财','食神','伤官'],
  辛: ['正财','偏财','正官','七杀','正印','偏印','劫财','比肩','伤官','食神'],
  壬: ['食神','伤官','偏财','正财','七杀','正官','偏印','正印','比肩','劫财'],
  癸: ['伤官','食神','正财','偏财','正官','七杀','正印','偏印','劫财','比肩'],
};

for (const dayMaster of TIANGAN) {
  for (const [targetIndex, target] of TIANGAN.entries()) {
    const expected = EXPECTED_SHISHEN[dayMaster][targetIndex];
    assertEqual(`formula shishen ${dayMaster}->${target}`, getShiShen(dayMaster, target), expected);
    assertEqual(`map shishen ${dayMaster}->${target}`, SHISHEN_MAP[dayMaster][target], expected);
  }
}

const EXPECTED_CANG_GAN: Record<Dizhi, Tiangan[]> = {
  子: ['癸'],
  丑: ['己','辛','癸'],
  寅: ['甲','丙','戊'],
  卯: ['乙'],
  辰: ['戊','乙','癸'],
  巳: ['丙','庚','戊'],
  午: ['丁','己'],
  未: ['己','丁','乙'],
  申: ['庚','壬','戊'],
  酉: ['辛'],
  戌: ['戊','辛','丁'],
  亥: ['壬','甲'],
};

for (const zhi of DIZHI) {
  const expected = EXPECTED_CANG_GAN[zhi].join('');
  assertEqual(`enrich cang gan ${zhi}`, ZHI_CANG_GAN[zhi].map(({ gan }) => gan).join(''), expected);
  assertEqual(`yiqi cang gan ${zhi}`, getZhiCangGanFull(zhi, '甲').map(({ gan }) => gan).join(''), expected);
}
assertEqual('zhouyi time factor chou cang gan', TIME_FACTOR_CANG_GAN.丑.join(''), '己辛癸');

for (const gan of TIANGAN) {
  for (const zhi of DIZHI) {
    assertEqual(`changsheng ${gan}->${zhi}`, getFormulaChangSheng(gan, zhi), getMappedChangSheng(gan, zhi));
  }
}

const NAYIN_PAIR_ORDER = [
  '海中金','炉中火','大林木','路旁土','剑锋金','山头火',
  '涧下水','城头土','白蜡金','杨柳木','泉中水','屋上土',
  '霹雳火','松柏木','长流水','沙中金','山下火','平地木',
  '壁上土','金箔金','覆灯火','天河水','大驿土','钗钏金',
  '桑柘木','大溪水','沙中土','天上火','石榴木','大海水',
] as const;

for (let index = 0; index < 60; index++) {
  const gan = TIANGAN[index % TIANGAN.length];
  const zhi = DIZHI[index % DIZHI.length];
  assertEqual(`nayin ${gan}${zhi}`, getNaYin(gan, zhi), NAYIN_PAIR_ORDER[Math.floor(index / 2)]);
}

type FourBranches = Record<'年'|'月'|'日'|'时', Dizhi>;

function hasRelation(type: ZhiRelation['type'], expectedZhi: Dizhi[], input: FourBranches): boolean {
  const expected = new Set(expectedZhi);
  return detectZhiRelations(input).some((relation) => {
    if (relation.type !== type) return false;
    const actual = new Set(relation.zhi);
    return actual.size === expected.size && [...expected].every((zhi) => actual.has(zhi));
  });
}

const pairRelations: Array<{type: ZhiRelation['type']; pairs: Array<[Dizhi, Dizhi]>}> = [
  { type: '六合', pairs: [['子','丑'],['寅','亥'],['卯','戌'],['辰','酉'],['巳','申'],['午','未']] },
  { type: '六冲', pairs: [['子','午'],['丑','未'],['寅','申'],['卯','酉'],['辰','戌'],['巳','亥']] },
  { type: '六害', pairs: [['子','未'],['丑','午'],['寅','巳'],['卯','辰'],['申','亥'],['酉','戌']] },
];

for (const { type, pairs } of pairRelations) {
  for (const [a, b] of pairs) {
    assert(hasRelation(type, [a, b], { 年: a, 月: b, 日: a, 时: b }), `${type} must include ${a}${b}`);
  }
}

const tripleRelations: Array<{type: '三合'|'三会'|'相刑'; groups: Array<[Dizhi, Dizhi, Dizhi]>}> = [
  { type: '三合', groups: [['申','子','辰'],['亥','卯','未'],['寅','午','戌'],['巳','酉','丑']] },
  { type: '三会', groups: [['寅','卯','辰'],['巳','午','未'],['申','酉','戌'],['亥','子','丑']] },
  { type: '相刑', groups: [['寅','巳','申'],['丑','戌','未']] },
];

for (const { type, groups } of tripleRelations) {
  for (const [a, b, c] of groups) {
    assert(hasRelation(type, [a, b, c], { 年: a, 月: b, 日: c, 时: a }), `${type} must include ${a}${b}${c}`);
  }
}
assert(hasRelation('相刑', ['子','卯'], { 年: '子', 月: '卯', 日: '子', 时: '卯' }), '相刑 must include 子卯');
for (const zhi of ['辰','午','酉','亥'] as Dizhi[]) {
  assert(hasRelation('自刑', [zhi], { 年: zhi, 月: zhi, 日: '子', 时: '丑' }), `自刑 must include ${zhi}`);
}

const male1979 = calcBazi(1979, 5, 4, 6, 0, 'male', 'clock');
assertEqual('1979 male year pillar', pillarsOf(male1979).year, '己未');
assertEqual('1979 male month pillar', pillarsOf(male1979).month, '戊辰');
assertEqual('1979 male day pillar', pillarsOf(male1979).day, '辛未');
assertEqual('1979 male hour pillar', pillarsOf(male1979).hour, '辛卯');
assertEqual('1979 yin-year male first dayun reverses', male1979.dayun[0]?.ganzhi, '丁卯');
assertEqual('1979 male first dayun start age uses library Yun', male1979.dayun[0]?.age, 10);
assertEqual('1979 male day master is yin metal', male1979.dayMaster, '辛');
assertEqual('yin day master self stem is peer', male1979.fourPillars.day.mainStar, '比肩');
assertEqual('yin day master year stem distinguishes indirect resource', male1979.fourPillars.year.mainStar, '偏印');

const female1979 = calcBazi(1979, 5, 4, 6, 0, 'female', 'clock');
assertEqual('1979 yin-year female first dayun goes forward', female1979.dayun[0]?.ganzhi, '己巳');
assertEqual('1979 female first dayun differs from male', female1979.dayun[0]?.age, 2);

const beforeLichun = calcBazi(2024, 2, 4, 15, 0, 'male', 'clock');
const afterLichun = calcBazi(2024, 2, 4, 17, 0, 'male', 'clock');
assertEqual('before precise lichun keeps previous year pillar', pillarsOf(beforeLichun).year, '癸卯');
assertEqual('before precise lichun keeps previous month pillar', pillarsOf(beforeLichun).month, '乙丑');
assertEqual('after precise lichun switches year pillar', pillarsOf(afterLichun).year, '甲辰');
assertEqual('after precise lichun switches month pillar', pillarsOf(afterLichun).month, '丙寅');

const lateZi = calcBazi(2024, 1, 1, 23, 0, 'male', 'clock');
assertEqual('late zi uses next day pillar', pillarsOf(lateZi).day, '乙丑');
assertEqual('late zi keeps zi hour pillar', pillarsOf(lateZi).hour, '丙子');
assertEqual('chou hidden stems preserve main-middle-residual order', lateZi.fourPillars.day.hiddenStars.map(({ gan }) => gan).join(''), '己辛癸');

const siDay = calcBazi(1980, 10, 23, 1, 23, 'male', 'clock');
assertEqual('1980 reference day pillar', pillarsOf(siDay).day, '己巳');
assertEqual('si hidden stems preserve main-middle-residual order', siDay.fourPillars.day.hiddenStars.map(({ gan }) => gan).join(''), '丙庚戊');

const minutePrecision = calcBazi(2024, 1, 1, 1, 10, 'male', 'clock');
assertEqual('minute precision keeps input minute', minutePrecision.solar.minute, 10);
assertEqual('clock 01:10 uses chou hour pillar', pillarsOf(minutePrecision).hour, '乙丑');

const trueSolarChengdu = calcBazi(2024, 1, 1, 1, 10, 'male', 'clock', {
  trueSolarTime: true,
  longitude: 104.07,
});
assertEqual('true solar keeps original input hour', trueSolarChengdu.inputSolar.hour, 1);
assertEqual('true solar keeps original input minute', trueSolarChengdu.inputSolar.minute, 10);
assertEqual('true solar chengdu adjusts hour to zi', trueSolarChengdu.solar.hour, 0);
assertEqual('true solar chengdu adjusts minute', trueSolarChengdu.solar.minute, 3);
assertEqual('true solar chengdu hour pillar changes to zi', pillarsOf(trueSolarChengdu).hour, '甲子');
assertEqual('true solar chengdu day offset stays same day', trueSolarChengdu.timeAdjustment?.dayOffset, 0);
assertEqual('true solar chengdu longitude correction', trueSolarChengdu.timeAdjustment?.longitudeCorrectionMinutes, -63.72);

const trueSolarCrossDay = calcBazi(2024, 1, 1, 0, 20, 'male', 'clock', {
  trueSolarTime: true,
  longitude: 104.07,
});
assertEqual('true solar can cross to previous civil day', trueSolarCrossDay.solar.day, 31);
assertEqual('true solar cross day records offset', trueSolarCrossDay.timeAdjustment?.dayOffset, -1);
assertEqual('true solar cross day keeps late zi day pivot', pillarsOf(trueSolarCrossDay).day, '甲子');

const branchZi = calcBazi(2024, 1, 1, 0, 0, 'male', 'branchIndex');
assertEqual('branch index 0 maps to late zi clock hour', branchZi.solar.hour, 23);
assertEqual('branch index 0 matches late zi day pillar', pillarsOf(branchZi).day, pillarsOf(lateZi).day);

let invalidDateRejected = false;
try {
  calcBazi(2023, 2, 29, 12, 0, 'male', 'clock');
} catch {
  invalidDateRejected = true;
}
assert(invalidDateRejected, 'invalid Gregorian date should be rejected');

const baziContext = {
  mode: 'bazi',
  question: '事业如何?',
  year: trueSolarChengdu.solar.year,
  month: trueSolarChengdu.solar.month,
  day: trueSolarChengdu.solar.day,
  hour: trueSolarChengdu.solar.hour,
  minute: trueSolarChengdu.solar.minute,
  gender: 'male',
  fourPillars: trueSolarChengdu.fourPillars,
  dayMaster: trueSolarChengdu.dayMaster,
  dayMasterElement: trueSolarChengdu.dayMasterElement,
  strongWeak: trueSolarChengdu.strongWeak,
  useGod: trueSolarChengdu.useGod,
  likeGod: trueSolarChengdu.likeGod,
  avoidGod: trueSolarChengdu.avoidGod,
  currentYear: trueSolarChengdu.currentYear,
  sourceCitations: [{
    skillId: 'shaoweihua-zhouyi-corpus',
    sourceName: '邵伟华周易体系',
    usageClass: 'modern_reference',
    priority: 90,
    volume: '四柱预测学入门',
    file: 'shaoweihua-zhouyi-corpus/references/邵伟华四柱预测学入门 (陈园).txt',
    line: 8,
    query: '用神',
    snippet: '命局取用神，须察日主旺衰。',
    sourceId: 'SRC-030',
    evidenceGrade: 'S2',
    allowedUse: 'cross_verification_only',
  }],
  inputSolar: trueSolarChengdu.inputSolar,
  timeAdjustment: trueSolarChengdu.timeAdjustment,
} satisfies BaziContext;
const prompt = buildInterpretPrompt(baziContext);
const currentDate = getCurrentDateContext();
assertEqual('bazi current year uses app current date', trueSolarChengdu.currentYear.year, currentDate.year);
assert(!prompt.user.includes('[object Object]'), 'bazi prompt must not serialize pillars as objects');
assert(prompt.user.includes(`当前公历年份：${currentDate.year}`), 'bazi prompt should include current Gregorian year');
assert(prompt.user.includes(`当前系统日期：${currentDate.date}`), 'bazi prompt should include current system date');
assert(prompt.user.includes('年柱: 癸卯'), 'bazi prompt should include readable year pillar');
assert(prompt.user.includes('真太阳时校正'), 'bazi prompt should include true solar time adjustment');
assert(prompt.user.includes('原始输入: 2024 年 1 月 1 日 1:10'), 'bazi prompt should include original input time');
assert(prompt.user.includes('排盘采用: 2024 年 1 月 1 日 0:03'), 'bazi prompt should include adjusted chart time');
assert(prompt.user.includes('【可核验资料短引】'), 'bazi prompt should include corpus citation block when provided');
assert(prompt.user.includes('命局取用神'), 'bazi prompt should include short corpus citation snippet');

for (const language of ['zh-CN', 'zh-TW', 'en'] as const) {
  const localizedContext = {
    ...baziContext,
    question: language === 'en' ? 'How should I review my career choices?' : language === 'zh-TW' ? '事業選擇應如何評估？' : '事业选择应如何评估？',
  };
  const localizedPrompt = buildInterpretPrompt(localizedContext, language);
  const sectionTitles = getBaziSections(language).map((section) => section.title);
  for (const title of sectionTitles) {
    assert(localizedPrompt.user.includes(title), `bazi ${language} prompt should require ${title}`);
  }

  const mockText = buildMockBaziText(localizedContext, language);
  const parsed = parseInterpretSections(mockText, 'bazi', language);
  assert(Object.values(parsed.sections).every(Boolean), `bazi ${language} mock should parse into four non-empty sections`);
  assert(!/颜色|方位|幸运数字|时段效率|接下来\s*3\s*个月|做什么都顺|肝胆|泌尿|心脏/.test(mockText), `bazi ${language} mock should avoid unsupported prescriptions`);

  if (language === 'en') {
    assert(!/[\u3400-\u9fff]/u.test(mockText), 'bazi English mock should not contain Han characters');
  }
  if (language === 'zh-TW') {
    assert(!/[盘读针对问题议这为与实现场结发术体关财录务据证择医专]/u.test(mockText), 'bazi Traditional Chinese mock should not contain common simplified characters');
  }
}

let missingLongitudeRejected = false;
try {
  calcBazi(2024, 1, 1, 1, 10, 'male', 'clock', { trueSolarTime: true });
} catch {
  missingLongitudeRejected = true;
}
assert(missingLongitudeRejected, 'true solar time should require longitude');

console.log(JSON.stringify({
  ok: true,
  checks: {
    hourMode: {
      branchZiHour: branchZi.solar.hour,
      lateZiDay: pillarsOf(lateZi).day,
    },
    trueSolarTime: {
      equationOfTimeJan1: Math.round(equationOfTimeMinutes(2024, 1, 1) * 100) / 100,
      chengduInput: trueSolarChengdu.inputSolar,
      chengduAdjusted: trueSolarChengdu.solar,
      chengduPillars: pillarsOf(trueSolarChengdu),
      crossDayAdjusted: trueSolarCrossDay.solar,
    },
    preciseJieqi: {
      beforeLichun: pillarsOf(beforeLichun),
      afterLichun: pillarsOf(afterLichun),
    },
    dayun: {
      male1979: male1979.dayun.slice(0, 3).map((d) => `${d.age}:${d.ganzhi}`),
      female1979: female1979.dayun.slice(0, 3).map((d) => `${d.age}:${d.ganzhi}`),
    },
    promptReadable: true,
    trueSolarPromptReadable: true,
    deterministicFacts: {
      shiShenPairs: TIANGAN.length * TIANGAN.length,
      cangGanBranches: DIZHI.length,
      changShengPairs: TIANGAN.length * DIZHI.length,
      nayinPairs: 60,
      relationPairs: pairRelations.reduce((count, item) => count + item.pairs.length, 0),
      relationTriples: tripleRelations.reduce((count, item) => count + item.groups.length, 0),
      selfPunishments: 4,
      yinDayMasterIntegration: true,
    },
    invalidDateRejected,
    missingLongitudeRejected,
  },
}, null, 2));
