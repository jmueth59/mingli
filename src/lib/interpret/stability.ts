// 稳定性校验工具: 从 LLM 解读里抽取机械事实, 对照算法金标准
// 目标: 让 mingli AI 解读的"伤官配印" vs "正印格" 漂移问题可量化
//
// 设计原则:
//   - 纯函数, 不依赖 server-only 标记 (analyze 路由可 import)
//   - 容错: LLM 输出写法变体多 (如 "劫财格" vs "以劫财立格"), 用正则+词典匹配
//   - 报告分项: matched / mismatched / unmatched (找不到 LLM 表述)

import type { BaziEnrichment } from '@/lib/ziwei-skill/calculator/bazi-enrich/enrich';
import type { AnalysisFacts, PillarKey } from '@/lib/ziwei-skill/analysis-facts';
import { VERIFIED_ZHI_RELATIONS } from '@/lib/rules/verified';

const GONG_GE_OPTIONS = [
  '比肩格', '劫财格', '食神格', '伤官格',
  '偏财格', '正财格', '七杀格', '正官格',
  '偏印格', '正印格', '建禄格', '羊刃格', '月刃格',
] as const;

export interface StableFacts {
  fourPillars: Partial<Record<PillarKey, string>>;
  /** 主格局 (e.g. "劫财格") */
  primaryGeJu: string | null;
  /** 旺衰判定 (e.g. "偏旺") */
  wangShuai: string | null;
  /** 调候用神列表 (e.g. ["甲", "丙", "癸"]) */
  tiaoHouYongShen: string[];
  /** 最旺五行 (e.g. "土") */
  strongestWuXing: string | null;
  /** 命宫主星 (e.g. "太阴") */
  mingGongZhuXing: string[];
  currentDayun: { ganZhi: string; startYear: number; endYear: number } | null;
  currentLiuNian: { year: number; ganZhi: string } | null;
  mentionedRelations: Array<{ pair: string; type: string; raw: string }>;
}

export interface StabilityCheck {
  field: string;
  expected: string | string[] | null;
  extracted: string | string[] | null;
  status: 'matched' | 'mismatched' | 'unmatched';
  note?: string;
}

export interface StabilityReport {
  /** 总体检查项里有几项 matched */
  matchedCount: number;
  mismatchedCount: number;
  unmatchedCount: number;
  /** 全部检查项的一致率；未识别项也会降低分数 */
  confidenceRate: number;
  coverageRate: number;
  checks: StabilityCheck[];
}

/**
 * 从 LLM 输出文本里抽取 5 个核心事实.
 * 用宽松匹配 (LLM 表述经常变体, 如 "以劫财立格" 或 "偏旺有气")
 */
export function extractStableFacts(text: string): StableFacts {
  return {
    fourPillars: extractFourPillars(text),
    primaryGeJu: extractGeJu(text),
    wangShuai: extractWangShuai(text),
    tiaoHouYongShen: extractTiaoHouYongShen(text),
    strongestWuXing: extractStrongestWuXing(text),
    mingGongZhuXing: extractMingGongZhuXing(text),
    currentDayun: extractCurrentDayun(text),
    currentLiuNian: extractCurrentLiuNian(text),
    mentionedRelations: extractMentionedRelations(text),
  };
}

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const PILLAR_LABEL_TO_KEY: Record<string, PillarKey> = { 年: 'year', 月: 'month', 日: 'day', 时: 'hour', 時: 'hour' };

function extractFourPillars(text: string): Partial<Record<PillarKey, string>> {
  const pillars: Partial<Record<PillarKey, string>> = {};
  const pattern = new RegExp(`([年月日时時])柱[^${GAN}${ZHI}\\n]{0,12}([${GAN}][${ZHI}])`, 'g');
  for (const match of text.matchAll(pattern)) {
    pillars[PILLAR_LABEL_TO_KEY[match[1]]] = match[2];
  }
  const englishPattern = new RegExp(`(year|month|day|hour)\\s+pillar[^${GAN}${ZHI}\\n]{0,12}([${GAN}][${ZHI}])`, 'gi');
  for (const match of text.matchAll(englishPattern)) {
    pillars[match[1].toLowerCase() as PillarKey] = match[2];
  }
  return pillars;
}

function extractCurrentDayun(text: string): StableFacts['currentDayun'] {
  const sections = [
    ...Array.from(text.matchAll(/(?:当前|當前|现行|現行|目前)大[运運][^。\n]{0,60}/g), (match) => match[0]),
    ...Array.from(text.matchAll(/current\s+(?:major\s+)?luck\s+(?:cycle|period)[^.\n]{0,80}/gi), (match) => match[0]),
  ];
  for (const section of sections) {
    const ganZhi = section.match(new RegExp(`[${GAN}][${ZHI}]`))?.[0];
    const years = section.match(/(19|20)\d{2}\s*[-—至]\s*(19|20)\d{2}/)?.[0]?.match(/\d{4}/g);
    if (ganZhi && years?.length === 2) {
      return { ganZhi, startYear: Number(years[0]), endYear: Number(years[1]) };
    }
  }
  return null;
}

function extractCurrentLiuNian(text: string): StableFacts['currentLiuNian'] {
  const sections = [
    ...Array.from(text.matchAll(/(?:当前|當前)流年[^。\n]{0,50}/g), (match) => match[0]),
    ...Array.from(text.matchAll(/今年[^。\n]{0,50}/g), (match) => match[0]),
    ...Array.from(text.matchAll(/current\s+(?:annual\s+cycle|year)[^.\n]{0,70}/gi), (match) => match[0]),
  ];
  for (const section of sections) {
    const year = section.match(/(19|20)\d{2}/)?.[0];
    const ganZhi = section.match(new RegExp(`[${GAN}][${ZHI}]`))?.[0];
    if (year && ganZhi) return { year: Number(year), ganZhi };
  }
  return null;
}

function relationPair(a: string, b: string): string {
  return [a, b].sort().join('');
}

function normalizeRelationType(type: string): string {
  if (type === '刑') return '相刑';
  if (type === '冲' || type === '沖' || type === '六沖') return '六冲';
  if (type === '害') return '六害';
  if (type === '半合') return '拱合';
  if (type === '三會') return '三会';
  if (type === '拱會') return '拱会';
  return type;
}

function extractMentionedRelations(text: string): StableFacts['mentionedRelations'] {
  const relations: StableFacts['mentionedRelations'] = [];
  const pattern = new RegExp(`([${ZHI}])(?:与|與|和|、|\\s)*([${ZHI}])(?:之间|之間)?[^。；;\\n]{0,8}?(六合|六冲|六沖|相刑|自刑|六害|三合|三会|三會|半合|拱合|拱会|拱會|暗合|刑|冲|沖|害|合)`, 'g');
  for (const match of text.matchAll(pattern)) {
    relations.push({
      pair: relationPair(match[1], match[2]),
      type: normalizeRelationType(match[3]),
      raw: match[0],
    });
  }
  return relations;
}

function extractGeJu(text: string): string | null {
  // 优先精确匹配 "X格"
  for (const g of GONG_GE_OPTIONS) {
    if (text.includes(g)) return g;
  }
  // 兜底: 匹配 "伤官配印" / "正印格" 等复合表述
  const compoundMap: Array<[RegExp, string]> = [
    [/伤官配印|伤官佩印/, '伤官格'],
    [/食神制杀|食神制杀格/, '食神格'],
    [/正印格|以印立格|印绶格/, '正印格'],
  ];
  for (const [re, mapped] of compoundMap) {
    if (re.test(text)) return mapped;
  }
  return null;
}

function extractWangShuai(text: string): string | null {
  // 只接受日主/整体旺衰结论，避免把“某五行较强”误判为日主偏旺。
  const strongSignals: Array<[RegExp, string]> = [
    [/极旺(?:有气)?|身极旺/, '极旺'],
    [/极弱|从弱|从强/, '极弱'],
    [/(?:日主|日元|身势|整体旺衰|旺衰(?:判定|结论)?)\s*(?:为|是|：|:)?\s*(?:中和|平衡|不旺不弱)|身势中和/, '中和'],
    [/(?:日主|日元|身势|整体旺衰|旺衰(?:判定|结论)?)\s*(?:为|是|：|:)?\s*(?:偏旺|身旺|身强)|身[旺强]/, '偏旺'],
    [/(?:日主|日元|身势|整体旺衰|旺衰(?:判定|结论)?)\s*(?:为|是|：|:)?\s*(?:偏弱|身弱)|身弱/, '偏弱'],
  ];
  for (const [re, mapped] of strongSignals) {
    if (re.test(text)) return mapped;
  }
  return null;
}

function extractTiaoHouYongShen(text: string): string[] {
  const hits = new Set<string>();
  const valueList = `[${GAN}木火土金水](?:[、\\s和与與及]*[${GAN}木火土金水])*`;
  const patterns = [
    new RegExp(`(?:调候用神|調候用神|调候取用|調候取用|喜用神?|喜用神?|用神)\\s*(?:为|為|是|取|以|：|:)?\\s*(${valueList})`, 'g'),
    new RegExp(`(?:调候|調候)(?:层面|層面)?\\s*(?:以|取|喜)\\s*(${valueList})`, 'g'),
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      for (const char of match[1]) {
        if (`${GAN}木火土金水`.includes(char)) hits.add(char);
      }
    }
  }

  return Array.from(hits);
}

function extractStrongestWuXing(text: string): string | null {
  // 必须明确指向全局五行统计，避免把“水旺年份”等局部描述当成命局最旺五行。
  const explicit = text.match(/(?:最旺(?:的)?五行|五行(?:统计|分布)?[^。\n]{0,12}最旺)\s*(?:为|是|：|:)?\s*([木火土金水])/);
  if (explicit) return explicit[1];

  const statusTable = text.match(/五行旺相(?:表|次序|排序)?\s*(?:为|是|：|:)?\s*([木火土金水])旺/);
  if (statusTable) return statusTable[1];
  return null;
}

function extractMingGongZhuXing(text: string): string[] {
  const allStars: Array<[string, string[]]> = [
    ['紫微', ['紫微']], ['天府', ['天府']], ['太阴', ['太阴', '太陰']], ['太阳', ['太阳', '太陽']],
    ['武曲', ['武曲']], ['天同', ['天同']], ['廉贞', ['廉贞', '廉貞']], ['贪狼', ['贪狼', '貪狼']],
    ['巨门', ['巨门', '巨門']], ['天相', ['天相']], ['天梁', ['天梁']], ['七杀', ['七杀', '七殺']],
    ['破军', ['破军', '破軍']],
  ];
  const found: string[] = [];
  for (const [normalized, variants] of allStars) {
    const matched = variants.some((star) => [
      new RegExp(`命[宫宮](?:位于|位於|在)?[子丑寅卯辰巳午未申酉戌亥]?[宫宮]?(?:主星)?(?:为|為|是|坐守?|守|有)?[*_\\s：:（）()、·]{0,6}${star}`),
      new RegExp(`${star}[^。]{0,10}(?:守命|在命|居命)`),
      new RegExp(`(?:命主|命[宫宮]主星)[为為是]?\\s*${star}`),
    ].some((pattern) => pattern.test(text)));
    if (matched) found.push(normalized);
  }
  return found;
}

/**
 * 核心校验: 对照 enrichment + ziwei 盘, 检查 LLM 输出是否一致
 */
export function validateStability(
  extracted: StableFacts,
  enrichment: BaziEnrichment,
  ziweiMingStars: string[],
  analysisFacts?: AnalysisFacts,
  mode: 'bazi' | 'ziwei' | 'zonghe-long' | 'zonghe-poster' = 'bazi'
): StabilityReport {
  const checks: StabilityCheck[] = [];

  if (analysisFacts && mode !== 'ziwei') {
    const expectedPillars = Object.entries(analysisFacts.pillars).map(([key, value]) => `${key}:${value}`);
    const extractedPillars = Object.entries(extracted.fourPillars).map(([key, value]) => `${key}:${value}`);
    const extractedKeys = Object.keys(extracted.fourPillars) as PillarKey[];
    const pillarsStatus = extractedKeys.length === 0
      ? 'unmatched'
      : extractedKeys.some((key) => extracted.fourPillars[key] !== analysisFacts.pillars[key])
        ? 'mismatched'
        : extractedKeys.length === 4 ? 'matched' : 'unmatched';
    checks.push({
      field: 'fourPillars',
      expected: expectedPillars,
      extracted: extractedPillars,
      status: pillarsStatus,
    });
  }

  if (mode !== 'ziwei') {
    checks.push({
      field: 'primaryGeJu',
      expected: enrichment.格局.primary,
      extracted: extracted.primaryGeJu,
      status: checkMatch(extracted.primaryGeJu, enrichment.格局.primary),
    });

    const normExtracted = normalizeWangShuai(extracted.wangShuai);
    const normExpected = enrichment.旺衰.verdict;
    checks.push({
      field: 'wangShuai',
      expected: normExpected,
      extracted: normExtracted,
      status: checkMatch(normExtracted, normExpected),
    });

    const tiaoHouStatus = checkTiaoHou(extracted.tiaoHouYongShen, enrichment.调候用神);
    checks.push({
      field: 'tiaoHouYongShen',
      expected: enrichment.调候用神,
      extracted: extracted.tiaoHouYongShen,
      status: tiaoHouStatus,
      note: tiaoHouStatus === 'mismatched'
        ? `AI 调候 [${extracted.tiaoHouYongShen.join(',')}] 与算法 [${enrichment.调候用神.join(',')}] 不一致`
        : undefined,
    });

    checks.push({
      field: 'strongestWuXing',
      expected: enrichment.五行统计.strongest,
      extracted: extracted.strongestWuXing,
      status: checkMatch(extracted.strongestWuXing, enrichment.五行统计.strongest[0]),
    });

    if (analysisFacts?.currentDayun) {
      const expected = analysisFacts.currentDayun;
      const actual = extracted.currentDayun;
      const status = !actual
        ? 'unmatched'
        : actual.ganZhi === expected.ganZhi
          && actual.startYear === expected.startYear
          && actual.endYear === expected.endYear
          ? 'matched'
          : 'mismatched';
      checks.push({
        field: 'currentDayun',
        expected: `${expected.startYear}-${expected.endYear} ${expected.ganZhi}`,
        extracted: actual ? `${actual.startYear}-${actual.endYear} ${actual.ganZhi}` : null,
        status,
      });
    }

    if (analysisFacts?.currentLiuNian) {
      const expected = analysisFacts.currentLiuNian;
      const actual = extracted.currentLiuNian;
      const status = !actual
        ? 'unmatched'
        : actual.year === expected.year && actual.ganZhi === expected.ganZhi
          ? 'matched'
          : 'mismatched';
      checks.push({
        field: 'currentLiuNian',
        expected: `${expected.year} ${expected.ganZhi}`,
        extracted: actual ? `${actual.year} ${actual.ganZhi}` : null,
        status,
      });
    }
  }

  if (mode !== 'bazi') {
    const mingMatch = extracted.mingGongZhuXing.filter(s => ziweiMingStars.includes(s));
    const mingStatus = extracted.mingGongZhuXing.length === 0
      ? 'unmatched'
      : (mingMatch.length === extracted.mingGongZhuXing.length ? 'matched' : 'mismatched');
    checks.push({
      field: 'mingGongZhuXing',
      expected: ziweiMingStars,
      extracted: extracted.mingGongZhuXing,
      status: mingStatus as StabilityCheck['status'],
      note: mingStatus === 'mismatched'
        ? `AI 提到 [${extracted.mingGongZhuXing.join(',')}]，算法命宫主星为 [${ziweiMingStars.join(',')}]`
        : undefined,
    });
  }

  const matchedCount = checks.filter(c => c.status === 'matched').length;
  const mismatchedCount = checks.filter(c => c.status === 'mismatched').length;
  const unmatchedCount = checks.filter(c => c.status === 'unmatched').length;
  const confidenceRate = matchedCount / Math.max(checks.length, 1);
  const coverageRate = (matchedCount + mismatchedCount) / Math.max(checks.length, 1);

  return {
    matchedCount,
    mismatchedCount,
    unmatchedCount,
    confidenceRate,
    coverageRate,
    checks,
  };
}

function checkMatch(extracted: string | null, expected: string | null): StabilityCheck['status'] {
  if (!extracted) return 'unmatched';
  if (!expected) return 'unmatched';
  return extracted === expected ? 'matched' : 'mismatched';
}

function normalizeWangShuai(v: string | null): string | null {
  if (!v) return null;
  // LLM "身旺"/"身强" 映射到 "偏旺"; "极旺"/"身极旺" 映射到 "极旺"
  if (v === '身旺' || v === '身强') return '偏旺';
  if (v === '身极旺' || v === '极旺有气') return '极旺';
  if (v === '身弱' || v === '较弱') return '偏弱';
  return v;
}

function checkTiaoHou(extracted: string[], expected: string[]): StabilityCheck['status'] {
  if (extracted.length === 0) return 'unmatched';
  const ganToWuXing: Record<string, string> = {
    甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土',
    庚: '金', 辛: '金', 壬: '水', 癸: '水',
  };
  const normalize = (items: string[]) => Array.from(new Set(items.map((item) => ganToWuXing[item] || item))).sort();
  return JSON.stringify(normalize(extracted)) === JSON.stringify(normalize(expected)) ? 'matched' : 'mismatched';
}

function relationPairs(zhi: string[]): string[] {
  const pairs: string[] = [];
  for (let i = 0; i < zhi.length; i += 1) {
    for (let j = i + 1; j < zhi.length; j += 1) pairs.push(relationPair(zhi[i], zhi[j]));
  }
  return pairs;
}

function relationTypeMatches(extractedType: string, expectedType: string): boolean {
  if (extractedType === '合') return expectedType.includes('合');
  return extractedType === expectedType;
}

const verifiedPairSet = (pairs: readonly (readonly [string, string])[]) =>
  new Set(pairs.map(([first, second]) => relationPair(first, second)));

const UNIVERSAL_RELATION_PAIRS: Record<string, Set<string>> = {
  六合: verifiedPairSet(VERIFIED_ZHI_RELATIONS.liuhe),
  六冲: verifiedPairSet(VERIFIED_ZHI_RELATIONS.liuchong),
  六害: verifiedPairSet(VERIFIED_ZHI_RELATIONS.liuhai),
  拱合: new Set(VERIFIED_ZHI_RELATIONS.sanhe.flatMap(({ branches }) => relationPairs([...branches]))),
};

function isUniversallyValidRelation(pair: string, type: string): boolean {
  if (type === '合') return UNIVERSAL_RELATION_PAIRS.六合.has(pair) || UNIVERSAL_RELATION_PAIRS.拱合.has(pair);
  return UNIVERSAL_RELATION_PAIRS[type]?.has(pair) ?? false;
}

function relationClaimMatchesFacts(relation: StableFacts['mentionedRelations'][number], facts: AnalysisFacts): boolean {
  const originalBranches = new Set(Object.values(facts.pillars).map((pillar) => pillar[1]));
  const pairBranches = relation.pair.split('');
  const isOriginalPair = pairBranches.every((branch) => originalBranches.has(branch));

  return isOriginalPair
    ? facts.zhiRelations.some((expected) => (
      relationPairs(expected.zhi).includes(relation.pair)
      && relationTypeMatches(relation.type, expected.type)
    ))
    : isUniversallyValidRelation(relation.pair, relation.type);
}

/**
 * 删除模型自行补算且不受算法事实支持的整句地支关系，保留其余解读后再做硬校验。
 */
export function stripUnsupportedRelationClaims(text: string, facts: AnalysisFacts): string {
  const segments = text.match(/[^。！？!?\n]+[。！？!?]?|\n/g) ?? [text];
  return segments
    .filter((segment) => !extractMentionedRelations(segment).some((relation) => !relationClaimMatchesFacts(relation, facts)))
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 删除违反已验证术理边界的整句，避免单个错误断言导致整份报告无法交付。
 */
export function stripUnsupportedInterpretiveClaims(text: string, facts: AnalysisFacts): string {
  const segments = text.match(/[^。！？!?\n]+[。！？!?]?|\n/g) ?? [text];
  return segments
    .filter((segment) => validateInterpretiveClaims(segment, facts).length === 0)
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function validateInterpretiveClaims(text: string, facts: AnalysisFacts): string[] {
  const errors: string[] = [];
  const sentences = text.split(/[。！？!?；;\n]+/).map((sentence) => sentence.trim()).filter(Boolean);

  for (const sentence of sentences) {
    if (/(?:寅巳申|寅、巳、申|寅巳|巳寅|巳申|申巳|寅申|申寅)/.test(sentence) && /恃势之刑/.test(sentence)) {
      errors.push('寅巳申属于无恩之刑，不是恃势之刑');
    }
    if (/(?:丑戌未|丑、戌、未|丑戌|戌丑|戌未|未戌|丑未|未丑)/.test(sentence) && /无恩之刑/.test(sentence)) {
      errors.push('丑戌未属于恃势之刑，不是无恩之刑');
    }
    if (/(?:巳申|申巳)/.test(sentence) && /(?:合金|合化金|相合金气|合为金|合成金)/.test(sentence)) {
      errors.push('巳申六合是合水倾向，不得解释为合金；合也不等于已经成化');
    }
    if (/(?:父亲|父親)[^。]{0,16}(?:以|看|取|对应|對應|代表)[^。]{0,8}(?:偏印|正印|印星)|(?:偏印|正印|印星)[^。]{0,16}(?:代表|对应|對應|所以|因此|故)[^。]{0,12}(?:父亲|父親)/.test(sentence)) {
      errors.push('不得用印星直接定义或判断父亲');
    }
    if (/(?:土旺|土偏旺|土势(?:最厚|偏旺|旺盛))[^。]{0,30}(?:脾胃|消化)[^。]{0,16}(?:功能)?(?:较强|很强|强健|良好)|(?:脾胃|消化)[^。]{0,16}(?:功能)?(?:较强|很强|强健|良好)[^。]{0,30}(?:土旺|土偏旺)/.test(sentence)) {
      errors.push('五行土旺不能推导为脾胃或消化功能较强');
    }
  }

  if (facts.primaryGeJu && !/伤官格/.test(facts.primaryGeJu)) {
    if (/(?:构成|形成|属于|定为)[^。\n]{0,8}伤官(?:配|佩)印|伤官(?:配|佩)印[^。\n]{0,8}(?:格局|成格|格)/.test(text)) {
      errors.push(`主格局为${facts.primaryGeJu}，伤官配印只能作为组合信号，不能另立格局`);
    }
  }

  if (/(?:喜用方向|喜用五行|第一用神|第二用神)/.test(text)) {
    errors.push('机械事实未提供完整旺衰喜用排序，不得把调候用神改写为喜用方向或用神排名');
  }

  return Array.from(new Set(errors));
}

/**
 * 交付前硬校验。凡模型明确写错四柱、当前大运或地支关系，均拒绝展示。
 */
export function validateCriticalFacts(text: string, facts: AnalysisFacts): string[] {
  const extracted = extractStableFacts(text);
  const errors: string[] = [];
  const labels: Record<PillarKey, string> = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };

  for (const key of ['year', 'month', 'day', 'hour'] as PillarKey[]) {
    const actual = extracted.fourPillars[key];
    if (!actual) errors.push(`未明确写出${labels[key]}${facts.pillars[key]}`);
    else if (actual !== facts.pillars[key]) errors.push(`${labels[key]}应为${facts.pillars[key]}，模型写成${actual}`);
  }

  if (facts.currentDayun) {
    const actual = extracted.currentDayun;
    if (!actual) {
      errors.push(`未明确写出当前大运${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}`);
    } else if (
      actual.ganZhi !== facts.currentDayun.ganZhi
      || actual.startYear !== facts.currentDayun.startYear
      || actual.endYear !== facts.currentDayun.endYear
    ) {
      errors.push(`当前大运应为${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}，模型写成${actual.startYear}-${actual.endYear} ${actual.ganZhi}`);
    }
  }

  if (facts.currentLiuNian) {
    const actual = extracted.currentLiuNian;
    if (!actual) {
      errors.push(`未明确写出当前流年${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}`);
    } else if (actual.year !== facts.currentLiuNian.year || actual.ganZhi !== facts.currentLiuNian.ganZhi) {
      errors.push(`当前流年应为${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}，模型写成${actual.year} ${actual.ganZhi}`);
    }
  }

  if (extracted.primaryGeJu && facts.primaryGeJu && extracted.primaryGeJu !== facts.primaryGeJu) {
    errors.push(`格局应为${facts.primaryGeJu}，模型写成${extracted.primaryGeJu}`);
  }
  if (extracted.wangShuai && facts.wangShuai && normalizeWangShuai(extracted.wangShuai) !== facts.wangShuai) {
    errors.push(`旺衰应为${facts.wangShuai}，模型写成${extracted.wangShuai}`);
  }
  if (extracted.tiaoHouYongShen.length > 0 && checkTiaoHou(extracted.tiaoHouYongShen, facts.tiaoHouYongShen) !== 'matched') {
    errors.push(`调候用神应为${facts.tiaoHouYongShen.join('、')}，模型写成${extracted.tiaoHouYongShen.join('、')}`);
  }
  if (extracted.strongestWuXing && facts.strongestWuXing.length > 0 && !facts.strongestWuXing.includes(extracted.strongestWuXing)) {
    errors.push(`最旺五行应为${facts.strongestWuXing.join('、')}，模型写成${extracted.strongestWuXing}`);
  }

  for (const relation of extracted.mentionedRelations) {
    if (!relationClaimMatchesFacts(relation, facts)) errors.push(`模型写出的地支关系“${relation.raw}”不在算法结果中`);
  }

  errors.push(...validateInterpretiveClaims(text, facts));

  return Array.from(new Set(errors));
}

export function validateZiweiCriticalFacts(text: string, facts: AnalysisFacts): string[] {
  const extracted = extractStableFacts(text);
  if (!extracted.mingGongZhuXing.length || !facts.mingGongStars.length) return [];

  const invalidStars = extracted.mingGongZhuXing.filter((star) => !facts.mingGongStars.includes(star));
  return invalidStars.length
    ? [`紫微命宫主星应为${facts.mingGongStars.join('、')}，模型写成${invalidStars.join('、')}`]
    : [];
}

/**
 * 把 report 格式化成可读字符串 (给前端 / 日志用)
 */
export function formatStabilityReport(report: StabilityReport): string {
  const lines: string[] = [];
  lines.push(`Stability: ${report.matchedCount} matched / ${report.mismatchedCount} mismatched / ${report.unmatchedCount} unmatched | consistency ${(report.confidenceRate * 100).toFixed(0)}% | coverage ${(report.coverageRate * 100).toFixed(0)}%`);
  for (const c of report.checks) {
    const icon = c.status === 'matched' ? '✓' : c.status === 'mismatched' ? '✗' : '?';
    lines.push(`  ${icon} ${c.field}: expected=${JSON.stringify(c.expected)}, extracted=${JSON.stringify(c.extracted)}${c.note ? '  -- ' + c.note : ''}`);
  }
  return lines.join('\n');
}
