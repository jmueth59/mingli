// 稳定性校验工具: 从 LLM 解读里抽取 5 个核心事实, 对照 enrichment 算法金标准
// 目标: 让 mingli AI 解读的"伤官配印" vs "正印格" 漂移问题可量化
//
// 设计原则:
//   - 纯函数, 不依赖 server-only 标记 (analyze 路由可 import)
//   - 容错: LLM 输出写法变体多 (如 "劫财格" vs "以劫财立格"), 用正则+词典匹配
//   - 报告分项: matched / mismatched / unmatched (找不到 LLM 表述)

import type { BaziEnrichment } from '@/lib/ziwei-skill/calculator/bazi-enrich/enrich';

const GONG_GE_OPTIONS = [
  '比肩格', '劫财格', '食神格', '伤官格',
  '偏财格', '正财格', '七杀格', '正官格',
  '偏印格', '正印格', '建禄格', '羊刃格', '月刃格',
] as const;

const WU_XING_OPTIONS = ['木', '火', '土', '金', '水'] as const;

export interface StableFacts {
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
}

export interface StabilityCheck {
  field: string;
  expected: string | string[] | null;
  extracted: string | string[] | null;
  status: 'matched' | 'mismatched' | 'unmatched';
  note?: string;
}

export interface StabilityReport {
  /** 总体: 5 项里有几项 matched */
  matchedCount: number;
  mismatchedCount: number;
  unmatchedCount: number;
  /** 高置信度匹配率 (matched / (matched + mismatched)) */
  confidenceRate: number;
  checks: StabilityCheck[];
}

/**
 * 从 LLM 输出文本里抽取 5 个核心事实.
 * 用宽松匹配 (LLM 表述经常变体, 如 "以劫财立格" 或 "偏旺有气")
 */
export function extractStableFacts(text: string): StableFacts {
  return {
    primaryGeJu: extractGeJu(text),
    wangShuai: extractWangShuai(text),
    tiaoHouYongShen: extractTiaoHouYongShen(text),
    strongestWuXing: extractStrongestWuXing(text),
    mingGongZhuXing: extractMingGongZhuXing(text),
  };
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
  // 先匹配 "身旺"/"身强"/"偏旺"/"偏弱" 这类强信号 (整个句子级别)
  // 避免被"水木偏弱"这种局部表述误判
  const strongSignals: Array<[RegExp, string]> = [
    [/日[主元](?:偏|极)?旺|己土(?:偏|极)?旺|日元(?:偏|极)?旺/, '偏旺'],
    [/身[旺强]|偏旺|较强|旺相/i, '偏旺'],
    [/身[弱]|偏弱|较弱|不得令/i, '偏弱'],
    [/极旺(?:有气)?|身极旺/, '极旺'],
    [/极弱|从弱|从强/, '极弱'],
    [/中和|平衡|不旺不弱/, '中和'],
  ];
  for (const [re, mapped] of strongSignals) {
    if (re.test(text)) return mapped;
  }
  return null;
}

function extractTiaoHouYongShen(text: string): string[] {
  // 调候表述变体 (按匹配优先级排列):
  //   1. 显式声明: "调候用神: 甲、丙、癸" / "调候: 木、水"
  //   2. 章节内五行归属: "喜用: 木水" / "喜金水木" / "调候喜木水"
  //   3. 散落表述: "X 为喜用" / "X 为忌" (X 是天干或五行)
  // 注意: 我们只抓"喜用"侧, 不抓"忌讳"侧 (避免噪声)
  // 返回 mixed Set (天干 + 五行), 由 checkTiaoHou 统一映射
  const hits = new Set<string>();
  const tianGan = '甲乙丙丁戊己庚辛壬癸';
  const wuXing = '木火土金水';

  // 1. 显式天干列表 (调候用神: / 喜神: 等)
  const tgExplicit = /(?:调候用神|调候|喜用|喜神|用神)[为:：是为是为]?\s*([甲乙丙丁戊己庚辛壬癸][、,\s和与及]*)+/g;
  // 2. 显式五行列表
  const wxExplicit = /(?:调候用神|调候|喜用|喜神|用神)[为:：是为是为]?\s*([木火土金水][、,\s和与及]*)+/g;
  // 3. "调候喜 X" 紧邻
  const wxTiaoHou = /调候喜\s*([木火土金水]+)/g;
  // 4. "喜 X" 限定窗口 (喜 + 5-15 字 + 五行列表), 排除"忌"语境
  // 排除模式: 忌讳|为忌|不喜|忌神 都剔除
  const wxProximity = /喜[^。\n]{0,15}?([木火土金水][、,\s和与及]*)+/g;
  // 5. "X 为喜用" 模式 (X 是天干或五行, 前面是单字, 避免把"水调候"也抓)
  const tgAssignment = /([甲乙丙丁戊己庚辛壬癸])(?:[^。\n]{0,3})?(?:为|是|属)?(?:喜用|喜神|调候用神)/g;
  const wxAssignment = /([木火土金水])(?:[^。\n]{0,3})?(?:为|是|属)?(?:喜用|喜神|调候用神)/g;

  // 应用所有模式
  const allPatterns = [tgExplicit, wxExplicit, wxTiaoHou, wxProximity, tgAssignment, wxAssignment];
  for (const re of allPatterns) {
    for (const m of text.matchAll(re)) {
      for (const c of m[1]) {
        if (tianGan.includes(c)) hits.add(c);
        else if (wuXing.includes(c)) hits.add(c);
      }
    }
  }

  // 过滤: 任何被"忌讳|为忌|不喜|忌神"上下文"附近"捕获的五行要剔除
  // 用单独的过滤: 在原文里搜 "忌讳..X" / "X 为忌" 等, 这些 X 排除
  const jiPatterns = [
    /(?:忌讳|为忌|不喜|忌神)[^。\n]{0,10}?([木火土金水甲乙丙丁戊己庚辛壬癸])/g,
    /([木火土金水甲乙丙丁戊己庚辛壬癸])[^。\n]{0,5}?(?:为忌|忌讳)/g,
  ];
  const jiHits = new Set<string>();
  for (const re of jiPatterns) {
    for (const m of text.matchAll(re)) {
      jiHits.add(m[1]);
    }
  }
  for (const x of jiHits) hits.delete(x);

  return Array.from(hits);
}

function extractStrongestWuXing(text: string): string | null {
  // 表述: "土当令" / "土旺" / "土五行当令" / "最旺的五行是土"
  // 弱表述: "五行缺木" / "水缺失" 单独不算
  for (const wx of WU_XING_OPTIONS) {
    // 当令/最旺/当值等强信号
    if (new RegExp(`${wx}(?:当令|最旺|当值|最强)`).test(text)) return wx;
    if (new RegExp(`${wx}五行(?:当令|最旺|当值)`).test(text)) return wx;
  }
  // 五行旺相表: "土旺金相火休木囚水死"
  const wxStatus = text.match(/(木|火|土|金|水)旺(?:[^。]{0,20})(木|火|土|金|水)相/);
  if (wxStatus) return wxStatus[1];
  // 五行统计: "火土旺" / "土火两旺" / "土旺金相"
  const wxWang = text.match(/(木|火|土|金|水)旺/);
  if (wxWang) return wxWang[1];
  return null;
}

function extractMingGongZhuXing(text: string): string[] {
  // 紫微 14 主星
  const allStars = [
    '紫微', '天府', '太阴', '太阳', '武曲', '天同',
    '廉贞', '贪狼', '巨门', '天相', '天梁', '七杀', '破军',
  ];
  const found: string[] = [];
  // "命宫酉宫坐太阴化科" / "命宫主星为太阴" / "太阴在酉宫守命"
  for (const star of allStars) {
    // 命宫/身宫上下文
    const patterns = [
      new RegExp(`命宫[^。]{0,15}${star}`),
      new RegExp(`${star}[^。]{0,10}(?:守命|在命|居命)`),
      new RegExp(`(?:命主|命宫主星)[为是]?\\s*${star}`),
    ];
    if (patterns.some(re => re.test(text))) found.push(star);
  }
  return found;
}

/**
 * 核心校验: 对照 enrichment + ziwei 盘, 检查 LLM 输出是否一致
 */
export function validateStability(
  extracted: StableFacts,
  enrichment: BaziEnrichment,
  ziweiMingStars: string[]
): StabilityReport {
  const checks: StabilityCheck[] = [];

  // 1. 格局
  checks.push({
    field: 'primaryGeJu',
    expected: enrichment.格局.primary,
    extracted: extracted.primaryGeJu,
    status: checkMatch(extracted.primaryGeJu, enrichment.格局.primary),
  });

  // 2. 旺衰
  // enrichment.verdict 可能是 "偏旺" 但 extracted 是 "身旺", 都映射到偏旺
  const normExtracted = normalizeWangShuai(extracted.wangShuai);
  const normExpected = enrichment.旺衰.verdict;
  checks.push({
    field: 'wangShuai',
    expected: normExpected,
    extracted: normExtracted,
    status: checkMatch(normExtracted, normExpected),
  });

  // 3. 调候用神: enrichment 是 ["甲","丙","癸"]; extracted 是从 LLM 文本抓的天干
  // 判定标准: extracted 必须至少含 enrichment 的 1 个, 不能有 enrichment 没有的反向天干
  const tiaoHouStatus = checkTiaoHou(extracted.tiaoHouYongShen, enrichment.调候用神);
  checks.push({
    field: 'tiaoHouYongShen',
    expected: enrichment.调候用神,
    extracted: extracted.tiaoHouYongShen,
    status: tiaoHouStatus,
    note: tiaoHouStatus === 'mismatched'
      ? `LLM 天干 [${extracted.tiaoHouYongShen.join(',')}] 与 enrichment [${enrichment.调候用神.join(',')}] 显著不一致`
      : undefined,
  });

  // 4. 最旺五行
  checks.push({
    field: 'strongestWuXing',
    expected: enrichment.五行统计.strongest,
    extracted: extracted.strongestWuXing,
    status: checkMatch(extracted.strongestWuXing, enrichment.五行统计.strongest[0]),
  });

  // 5. 命宫主星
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
      ? `LLM 提到 [${extracted.mingGongZhuXing.join(',')}] 但 mingli 盘命宫主星是 [${ziweiMingStars.join(',')}]`
      : undefined,
  });

  const matchedCount = checks.filter(c => c.status === 'matched').length;
  const mismatchedCount = checks.filter(c => c.status === 'mismatched').length;
  const unmatchedCount = checks.filter(c => c.status === 'unmatched').length;
  const confidenceRate = matchedCount / Math.max(matchedCount + mismatchedCount, 1);

  return {
    matchedCount,
    mismatchedCount,
    unmatchedCount,
    confidenceRate,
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
  // extracted 可能是天干或五行, expected 总是天干
  // 把五行映射到对应代表天干: 木→甲, 火→丙, 土→戊, 金→庚, 水→壬
  const wxToGan: Record<string, string> = { 木: '甲', 火: '丙', 土: '戊', 金: '庚', 水: '壬' };
  const normalized = extracted.map(e => wxToGan[e] || e);
  const inter = normalized.filter(e => expected.includes(e));
  if (inter.length === 0) return 'mismatched';
  return 'matched';
}

/**
 * 把 report 格式化成可读字符串 (给前端 / 日志用)
 */
export function formatStabilityReport(report: StabilityReport): string {
  const lines: string[] = [];
  lines.push(`Stability: ${report.matchedCount} matched / ${report.mismatchedCount} mismatched / ${report.unmatchedCount} unmatched | confidence ${(report.confidenceRate * 100).toFixed(0)}%`);
  for (const c of report.checks) {
    const icon = c.status === 'matched' ? '✓' : c.status === 'mismatched' ? '✗' : '?';
    lines.push(`  ${icon} ${c.field}: expected=${JSON.stringify(c.expected)}, extracted=${JSON.stringify(c.extracted)}${c.note ? '  -- ' + c.note : ''}`);
  }
  return lines.join('\n');
}