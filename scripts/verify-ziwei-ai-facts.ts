import { createChart } from '../src/lib/ziwei-skill/calculator/yiqi-core';
import { enrichBazi } from '../src/lib/ziwei-skill/calculator/bazi-enrich/enrich';
import { buildAnalysisFacts, formatAnalysisFactsForPrompt, formatVerifiedFactsForReport, stripGeneratedFactRestatements } from '../src/lib/ziwei-skill/analysis-facts';
import { extractStableFacts, stripUnsupportedInterpretiveClaims, stripUnsupportedRelationClaims, validateCriticalFacts, validateStability, validateZiweiCriticalFacts } from '../src/lib/interpret/stability';
import { sanitizeRequestedLanguage } from '../src/lib/interpret/sanitize';
import { detectZhiRelations } from '../src/lib/ziwei-skill/calculator/bazi-enrich/zhi-relations';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
}

const chart: any = createChart({
  year: 1980,
  month: 10,
  day: 23,
  hour: 1,
  minute: 23,
  gender: 'male',
  isLunar: false,
  timeZone: 8,
  trueSolarTime: true,
  longitude: 109,
  standardMeridian: 120,
});

chart.bazi.enrichment = enrichBazi({
  年: chart.bazi.siZhu.year,
  月: chart.bazi.siZhu.month,
  日: chart.bazi.siZhu.day,
  时: chart.bazi.siZhu.hour,
});

const facts = buildAnalysisFacts(chart, 2026);
assertEqual('effective true solar time', facts.effectiveTime, '1980-10-23 00:55');
assertEqual('year pillar', facts.pillars.year, '庚申');
assertEqual('month pillar', facts.pillars.month, '丙戌');
assertEqual('day pillar', facts.pillars.day, '己巳');
assertEqual('hour pillar', facts.pillars.hour, '甲子');
assertEqual('current dayun ganzhi', facts.currentDayun?.ganZhi, '辛卯');
assertEqual('current dayun years', `${facts.currentDayun?.startYear}-${facts.currentDayun?.endYear}`, '2026-2035');
assertEqual('current liunian', `${facts.currentLiuNian?.year} ${facts.currentLiuNian?.ganZhi}`, '2026 丙午');

const promptFacts = formatAnalysisFactsForPrompt(facts);
assert(promptFacts.includes('年柱庚申，月柱丙戌，日柱己巳，时柱甲子'), 'prompt must contain exact four pillars');
assert(promptFacts.includes('当前大运：2026-2035 辛卯'), 'prompt must contain exact current dayun');
assert(!promptFacts.includes('[object Object]'), 'prompt must not contain object stringification');
assert(promptFacts.includes('BAZI-SHISHEN-VERIFIED-001'), 'prompt must bind ten gods to a verified rule ID');
assert(promptFacts.includes('BAZI-ZHI-RELATIONS-VERIFIED-001'), 'prompt must bind branch relations to a verified rule ID');
assert(promptFacts.includes('algorithm_heuristic'), 'prompt must label heuristic algorithm conclusions');
assert(promptFacts.includes('versioned_convention'), 'prompt must label versioned conventions');
const traditionalPromptFacts = formatAnalysisFactsForPrompt(facts, 'zh-TW');
assert(traditionalPromptFacts.includes('時柱甲子'), 'traditional prompt must use traditional hour-pillar label');
assert(!traditionalPromptFacts.includes('时柱'), 'traditional prompt must not leak simplified hour-pillar label');
const englishPromptFacts = formatAnalysisFactsForPrompt(facts, 'en');
assert(englishPromptFacts.includes('Hour pillar 甲子'), 'English prompt must preserve exact hour pillar');
const verifiedReportFacts = formatVerifiedFactsForReport(facts);
assert(verifiedReportFacts.includes('年柱庚申，月柱丙戌，日柱己巳，时柱甲子'), 'verified report baseline must use exact pillars');
assert(verifiedReportFacts.includes('当前大运：2026-2035 辛卯'), 'verified report baseline must use exact current dayun');
assert(verifiedReportFacts.includes('当前流年：2026 丙午'), 'verified report baseline must use exact current liunian');
const wrongGeneratedBaseline = `# 1. 排盘基准
年柱庚申，月柱辛未，日柱甲午，时柱壬辰。

# 2. 命盘技法解读
日主极旺，喜用方向为木火。
正文只解释算法事实，不重复机械字段。`;
const strippedGeneratedBaseline = stripGeneratedFactRestatements(wrongGeneratedBaseline);
assert(!strippedGeneratedBaseline.includes('月柱辛未'), 'model-generated wrong baseline must be removed');
assert(!strippedGeneratedBaseline.includes('日主极旺'), 'model-generated strength restatement must be removed');
assert(!strippedGeneratedBaseline.includes('喜用方向'), 'prohibited favorable-element ranking must be removed');
assert(strippedGeneratedBaseline.includes('命盘技法解读'), 'interpretive body must remain after baseline removal');
assertEqual(
  'verified baseline plus interpretation must pass critical fact validation',
  validateCriticalFacts(`${verifiedReportFacts}\n\n${strippedGeneratedBaseline}`, facts).length,
  0
);

const badReport = `
排盘基准：年柱庚申，月柱丙戌，日柱己巳，时柱乙丑。
当前大运（2025-2034 辛卯）。
当前流年为2025 乙巳。
格局为劫财格，日主偏旺，调候喜木水，土最旺。
地支巳戌半合火局，丑戌刑。
`;
const badErrors = validateCriticalFacts(badReport, facts);
assert(badErrors.some((error) => error.includes('时柱应为甲子')), 'must reject wrong hour pillar');
assert(badErrors.some((error) => error.includes('当前大运应为2026-2035')), 'must reject wrong current dayun years');
assert(badErrors.some((error) => error.includes('当前流年应为2026 丙午')), 'must reject wrong current annual cycle');
assert(badErrors.some((error) => error.includes('调候用神应为甲、丙、癸')), 'must reject partial seasonal adjustment gods');
assert(badErrors.some((error) => error.includes('巳戌半合')), 'must reject invented original-chart branch relation');

const goodReport = `
排盘基准：年柱庚申，月柱丙戌，日柱己巳，时柱甲子。
当前大运为2026-2035 辛卯。
当前流年为2026 丙午。
格局为劫财格，日主偏旺。调候用神为甲、丙、癸，最旺五行为土。
原局可见巳申六合。
`;
assertEqual('valid report critical errors', validateCriticalFacts(goodReport, facts).length, 0);
const scopedStrengthFacts = extractStableFacts('今年水旺，木气较强。整体旺衰：中和。最旺五行：火、土。');
assertEqual('local element wording must not override overall strength', scopedStrengthFacts.wangShuai, '中和');
assertEqual('annual element wording must not override strongest natal element', scopedStrengthFacts.strongestWuXing, '火');
const explanatoryTiaoHouReport = `
排盘基准：年柱庚申，月柱丙戌，日柱己巳，时柱甲子。
当前大运为2026-2035 辛卯。当前流年为2026 丙午。
调候用神为甲木、丙火、癸水，分别用于疏土、暖局与润燥。
流年关系可见申辰半合、子辰半合。
`;
assertEqual('explanatory tiao hou and valid dynamic relations', validateCriticalFacts(explanatoryTiaoHouReport, facts).length, 0);
const invalidDynamicRelationReport = `${explanatoryTiaoHouReport}\n另见戌午六合。`;
assert(validateCriticalFacts(invalidDynamicRelationReport, facts).some((error) => error.includes('戌午六合')), 'must reject universally invalid dynamic relation');
const invalidPairAsSanheReport = `${explanatoryTiaoHouReport}\n另见午戌三合。`;
assert(validateCriticalFacts(invalidPairAsSanheReport, facts).some((error) => error.includes('午戌三合')), 'must reject a two-branch pair mislabeled as a complete sanhe');
const cleanedUnsupportedRelations = stripUnsupportedRelationClaims(
  `${goodReport}\n寅午戌三合会强化火势，宜据此判断事业。\n巳申六合只表示合水倾向。\n其余解释应当保留。`,
  facts
);
assert(!cleanedUnsupportedRelations.includes('寅午戌三合'), 'unsupported relation sentence must be removed');
assert(cleanedUnsupportedRelations.includes('巳申六合'), 'supported relation sentence must remain');
assert(cleanedUnsupportedRelations.includes('其余解释应当保留'), 'unrelated interpretation must remain');
assertEqual('cleaned relation claims critical errors', validateCriticalFacts(cleanedUnsupportedRelations, facts).length, 0);
const unverifiedPunishmentReport = `${explanatoryTiaoHouReport}\n另见辰午相刑。`;
assert(validateCriticalFacts(unverifiedPunishmentReport, facts).some((error) => error.includes('辰午相刑')), 'must not accept an unverified punishment relation as universal');

const yinsiShenRelations = detectZhiRelations({ 年: '寅', 月: '巳', 日: '申', 时: '子' });
assert(
  yinsiShenRelations.some((relation) => relation.type === '相刑' && relation.detail === '无恩之刑(全)'),
  '寅巳申 must use 三命通会 name 无恩之刑'
);
const chouXuWeiRelations = detectZhiRelations({ 年: '丑', 月: '戌', 日: '未', 时: '子' });
assert(
  chouXuWeiRelations.some((relation) => relation.type === '相刑' && relation.detail === '恃势之刑(全)'),
  '丑戌未 must use 三命通会 name 恃势之刑'
);
const siShenHe = yinsiShenRelations.find((relation) => relation.type === '六合' && relation.zhi.includes('巳') && relation.zhi.includes('申'));
assert(siShenHe?.detail?.includes('合水倾向'), '巳申六合 must expose the water transformation direction');

const badInterpretationReport = `${goodReport}
申巳既合又刑，以相合金气优先，并称为恃势之刑。
丑戌属于无恩之刑。
伤官与正印透干，构成伤官配印格局。
偏印藏在日支，因此与父亲缘分较弱。
土偏旺，所以脾胃功能较强。
喜用方向为木、火、水。`;
const badInterpretationErrors = validateCriticalFacts(badInterpretationReport, facts);
assert(badInterpretationErrors.some((error) => error.includes('巳申六合是合水倾向')), 'must reject 巳申合金 claim');
assert(badInterpretationErrors.some((error) => error.includes('寅巳申属于无恩之刑')), 'must reject wrong 寅巳申 punishment name');
assert(badInterpretationErrors.some((error) => error.includes('丑戌未属于恃势之刑')), 'must reject wrong 丑戌 punishment name');
assert(badInterpretationErrors.some((error) => error.includes('伤官配印只能作为组合信号')), 'must reject secondary combination promoted to primary structure');
assert(badInterpretationErrors.some((error) => error.includes('不得用印星直接定义或判断父亲')), 'must reject father derived directly from seal star');
assert(badInterpretationErrors.some((error) => error.includes('脾胃或消化功能较强')), 'must reject organ-strength claim from element excess');
assert(badInterpretationErrors.some((error) => error.includes('不得把调候用神改写为喜用方向')), 'must reject seasonal adjustment gods recast as ranked favorable elements');

const carefulInterpretationReport = `${goodReport}
巳申六合仅表示合水倾向，是否成化仍需结合命局条件判断；同组亦见无恩之刑的关系信号。
伤官与印星并见，只作为组合信号，不改变劫财格这一主格局。
土偏旺只提示相关象意可能失衡，不代表脾胃功能更强。
六亲判断需综合宫位与十神，不用印星直接定义父亲。`;
assertEqual('careful interpretive report errors', validateCriticalFacts(carefulInterpretationReport, facts).length, 0);
const strippedInterpretiveClaims = stripUnsupportedInterpretiveClaims(badInterpretationReport, facts);
assert(!strippedInterpretiveClaims.includes('伤官配印格局'), 'invalid secondary structure claim must be removed');
assert(!strippedInterpretiveClaims.includes('恃势之刑'), 'wrong punishment name must be removed');
assert(!strippedInterpretiveClaims.includes('脾胃功能较强'), 'unsupported organ-strength claim must be removed');
assertEqual('stripped interpretive claims errors', validateCriticalFacts(strippedInterpretiveClaims, facts).length, 0);
const sanitizedChinese = sanitizeRequestedLanguage('事业规划可按 Q1 推进，但不宜 All In；AI 分析保持中文。', 'zh-CN');
assertEqual('Chinese language sanitizer', sanitizedChinese, '事业规划可按 第一季度 推进，但不宜 全部投入；AI 分析保持中文。');
const traditionalReport = '排盤基準：年柱庚申，月柱丙戌，日柱己巳，時柱甲子。當前大運為2026-2035 辛卯。當前流年為2026 丙午。原局可見巳申六合。';
assertEqual('traditional report critical errors', validateCriticalFacts(traditionalReport, facts).length, 0);
const englishReport = 'Chart baseline: Year pillar 庚申; Month pillar 丙戌; Day pillar 己巳; Hour pillar 甲子. Current luck cycle: 2026-2035 辛卯. Current annual cycle: 2026 丙午.';
assertEqual('English report critical errors', validateCriticalFacts(englishReport, facts).length, 0);

const correctMingStar = facts.mingGongStars[0];
assert(correctMingStar, 'fixture must have a Zi Wei life-palace main star');
assertEqual('correct ziwei life-palace star', validateZiweiCriticalFacts(`命宫主星为${correctMingStar}。`, facts).length, 0);
const wrongMingStar = correctMingStar === '紫微' ? '太阴' : '紫微';
assert(
  validateZiweiCriticalFacts(`命宫主星为${wrongMingStar}。`, facts).some((error) => error.includes(wrongMingStar)),
  'must reject wrong Zi Wei life-palace main star'
);

const badStability = validateStability(
  extractStableFacts(badReport),
  chart.bazi.enrichment,
  facts.mingGongStars,
  facts,
  'bazi'
);
assert(badStability.confidenceRate < 1, 'unmatched and mismatched checks must prevent 100% consistency');
assertEqual(
  'partial tiao hou must mismatch',
  badStability.checks.find((check) => check.field === 'tiaoHouYongShen')?.status,
  'mismatched'
);

console.log(JSON.stringify({
  ok: true,
  facts: {
    effectiveTime: facts.effectiveTime,
    pillars: facts.pillars,
    currentDayun: facts.currentDayun,
    currentLiuNian: facts.currentLiuNian,
  },
  rejectedErrors: badErrors,
  badConsistency: badStability.confidenceRate,
}, null, 2));
