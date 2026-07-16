const PILLAR_KEYS = ['year', 'month', 'day', 'hour'] as const;
const PILLAR_LABELS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' } as const;

export interface FactAuthority {
  fields: string[];
  status: 'verified_rule' | 'algorithm_output' | 'algorithm_heuristic' | 'versioned_convention';
  ruleId: string | null;
  school: string;
  version: string;
  conflictIds: string[];
}

export type PillarKey = typeof PILLAR_KEYS[number];

export interface AnalysisFacts {
  inputTime: string | null;
  effectiveTime: string | null;
  longitude: number | null;
  correctionMinutes: number | null;
  pillars: Record<PillarKey, string>;
  pillarShiShen: Record<PillarKey, string>;
  dayMaster: string;
  primaryGeJu: string | null;
  geJuBasis: string | null;
  wangShuai: string | null;
  wangShuaiConfidence: string | null;
  tiaoHouYongShen: string[];
  strongestWuXing: string[];
  zhiRelations: Array<{ type: string; zhi: string[]; detail: string | null }>;
  currentDayun: {
    ganZhi: string;
    startYear: number;
    endYear: number;
    ganShiShen: string | null;
    zhiShiShen: string | null;
  } | null;
  currentLiuNian: {
    year: number;
    ganZhi: string;
    ganShiShen: string | null;
    zhiShiShen: string | null;
  } | null;
  mingGongStars: string[];
  authorities: FactAuthority[];
}

const FACT_AUTHORITIES: FactAuthority[] = [
  {
    fields: ['pillarShiShen'],
    status: 'verified_rule',
    ruleId: 'BAZI-SHISHEN-VERIFIED-001',
    school: '子平基础关系',
    version: '1.0.0',
    conflictIds: [],
  },
  {
    fields: ['zhiRelations.liuhe', 'zhiRelations.liuchong', 'zhiRelations.liuhai', 'zhiRelations.sanhe'],
    status: 'verified_rule',
    ruleId: 'BAZI-ZHI-RELATIONS-VERIFIED-001',
    school: '子平基础关系（六合、六冲、六害、三合）',
    version: '1.0.0',
    conflictIds: [],
  },
  {
    fields: ['zhiRelations.other'],
    status: 'algorithm_heuristic',
    ruleId: null,
    school: 'mingli 当前扩展地支关系口径',
    version: '1.0.0',
    conflictIds: ['CONFLICT-001'],
  },
  {
    fields: ['primaryGeJu'],
    status: 'algorithm_heuristic',
    ruleId: null,
    school: 'mingli 当前格局判定口径',
    version: '1.0.0',
    conflictIds: ['CONFLICT-006'],
  },
  {
    fields: ['wangShuai', 'strongestWuXing'],
    status: 'algorithm_heuristic',
    ruleId: null,
    school: 'mingli 当前旺衰与五行统计口径',
    version: '1.0.0',
    conflictIds: [],
  },
  {
    fields: ['tiaoHouYongShen'],
    status: 'versioned_convention',
    ruleId: null,
    school: 'mingli 调候表口径',
    version: '1.0.0',
    conflictIds: ['CONFLICT-007'],
  },
  {
    fields: ['pillars', 'currentLiuNian', 'mingGongStars'],
    status: 'algorithm_output',
    ruleId: null,
    school: 'mingli yiqi-core 排盘口径',
    version: '1.0.0',
    conflictIds: [],
  },
  {
    fields: ['currentDayun'],
    status: 'algorithm_output',
    ruleId: null,
    school: 'mingli yiqi-core 起运口径',
    version: '1.0.0',
    conflictIds: ['CONFLICT-009'],
  },
];

function ganzhi(value: any): string {
  if (!value) return '';
  return `${value.gan || ''}${value.zhi || ''}`;
}

function dateTime(value: any): string | null {
  if (!value) return null;
  const fields = ['year', 'month', 'day', 'hour', 'minute'];
  if (fields.some((field) => !Number.isInteger(value[field]))) return null;
  return `${value.year}-${String(value.month).padStart(2, '0')}-${String(value.day).padStart(2, '0')} ${String(value.hour).padStart(2, '0')}:${String(value.minute).padStart(2, '0')}`;
}

function toTraditionalFactTerm(value: string): string {
  const replacements: Array<[string, string]> = [
    ['伤官', '傷官'], ['劫财', '劫財'], ['偏财', '偏財'], ['正财', '正財'], ['七杀', '七殺'],
    ['六冲', '六沖'], ['三会', '三會'], ['拱会', '拱會'], ['太阴', '太陰'], ['太阳', '太陽'],
    ['天机', '天機'], ['廉贞', '廉貞'], ['贪狼', '貪狼'], ['巨门', '巨門'], ['破军', '破軍'],
  ];
  return replacements.reduce((text, [from, to]) => text.replaceAll(from, to), value);
}

export function buildAnalysisFacts(chart: any, currentYear: number): AnalysisFacts {
  const bazi = chart?.bazi || {};
  const enrichment = bazi.enrichment || {};
  const siZhu = bazi.siZhu || {};
  const shiShen = bazi.shiShen || {};
  const currentDayunRaw = Array.isArray(bazi.dayun)
    ? bazi.dayun.find((item: any) => item.startYear <= currentYear && item.endYear >= currentYear)
    : null;
  const currentLiuNianRaw = currentDayunRaw?.liuNian?.find((item: any) => item.year === currentYear) || null;
  const mingGong = Array.isArray(chart?.ziwei?.gongs)
    ? chart.ziwei.gongs.find((gong: any) => gong?.gong === '命宫')
    : null;

  return {
    inputTime: dateTime(chart?.inputBirthInfo),
    effectiveTime: dateTime(chart?.effectiveBirthInfo || bazi.birthInfo),
    longitude: typeof chart?.timeAdjustment?.longitude === 'number' ? chart.timeAdjustment.longitude : null,
    correctionMinutes: typeof chart?.timeAdjustment?.totalCorrectionMinutes === 'number'
      ? chart.timeAdjustment.totalCorrectionMinutes
      : null,
    pillars: {
      year: ganzhi(siZhu.year),
      month: ganzhi(siZhu.month),
      day: ganzhi(siZhu.day),
      hour: ganzhi(siZhu.hour),
    },
    pillarShiShen: {
      year: shiShen.year || '',
      month: shiShen.month || '',
      day: shiShen.day || '',
      hour: shiShen.hour || '',
    },
    dayMaster: bazi.dayMaster || siZhu.day?.gan || '',
    primaryGeJu: enrichment.格局?.primary || null,
    geJuBasis: enrichment.格局?.basis || null,
    wangShuai: enrichment.旺衰?.verdict || null,
    wangShuaiConfidence: enrichment.旺衰?.confidence || null,
    tiaoHouYongShen: Array.isArray(enrichment.调候用神) ? enrichment.调候用神 : [],
    strongestWuXing: Array.isArray(enrichment.五行统计?.strongest) ? enrichment.五行统计.strongest : [],
    zhiRelations: Array.isArray(enrichment.地支关系)
      ? enrichment.地支关系.map((relation: any) => ({
        type: relation.type || '',
        zhi: Array.isArray(relation.zhi) ? relation.zhi : [],
        detail: relation.detail || null,
      }))
      : [],
    currentDayun: currentDayunRaw ? {
      ganZhi: ganzhi(currentDayunRaw.ganZhi),
      startYear: currentDayunRaw.startYear,
      endYear: currentDayunRaw.endYear,
      ganShiShen: currentDayunRaw.ganShiShen || null,
      zhiShiShen: currentDayunRaw.zhiShiShen || null,
    } : null,
    currentLiuNian: currentLiuNianRaw ? {
      year: currentLiuNianRaw.year,
      ganZhi: ganzhi(currentLiuNianRaw.ganZhi),
      ganShiShen: currentLiuNianRaw.ganShiShen || null,
      zhiShiShen: currentLiuNianRaw.zhiShiShen || null,
    } : null,
    mingGongStars: Array.isArray(mingGong?.mainStars) ? mingGong.mainStars : [],
    authorities: FACT_AUTHORITIES.map((authority) => ({
      ...authority,
      fields: [...authority.fields],
      conflictIds: [...authority.conflictIds],
    })),
  };
}

function formatAuthorityLines(facts: AnalysisFacts, language?: string): string[] {
  const serialize = (authority: FactAuthority) => {
    const rule = authority.ruleId ? `; rule=${authority.ruleId}` : '';
    const conflicts = authority.conflictIds.length ? `; conflicts=${authority.conflictIds.join(',')}` : '';
    return `${authority.fields.join(',')}: ${authority.status}${rule}; school=${authority.school}; version=${authority.version}${conflicts}`;
  };
  const title = language === 'en' ? '[FACT AUTHORITY AND CONVENTION]' : language === 'zh-TW' ? '【事實權限與口徑】' : '【事实权限与口径】';
  const rule = language === 'en'
    ? 'verified_rule may be stated as a validated relationship; algorithm_output must be copied exactly; algorithm_heuristic and versioned_convention are current Mingli conventions, not universal truths.'
    : language === 'zh-TW'
      ? 'verified_rule 可表述為已驗證關係；algorithm_output 必須原樣引用；algorithm_heuristic 與 versioned_convention 僅代表 mingli 當前口徑，不得寫成普遍定論。'
      : 'verified_rule 可表述为已验证关系；algorithm_output 必须原样引用；algorithm_heuristic 与 versioned_convention 仅代表 mingli 当前口径，不得写成普遍定论。';
  return [title, ...facts.authorities.map((authority) => `- ${serialize(authority)}`), rule];
}

export function formatAnalysisFactsForPrompt(facts: AnalysisFacts, language?: string): string {
  if (language === 'en') {
    const lines = [
      '[IMMUTABLE CHART FACTS - HIGHEST PRIORITY]',
      'These fields are generated by the mingli algorithm. Copy them exactly whenever referenced. Do not recalculate them or replace them with corpus or model knowledge.',
    ];
    if (facts.inputTime) lines.push(`- Clock time: ${facts.inputTime}`);
    if (facts.effectiveTime) lines.push(`- Effective chart time: ${facts.effectiveTime}`);
    if (facts.longitude !== null) lines.push(`- True solar time: longitude ${facts.longitude} degrees; total correction ${facts.correctionMinutes ?? 0} minutes`);
    lines.push(`- Four pillars: Year pillar ${facts.pillars.year}; Month pillar ${facts.pillars.month}; Day pillar ${facts.pillars.day}; Hour pillar ${facts.pillars.hour}`);
    lines.push(`- Stem ten gods: Year ${facts.pillarShiShen.year || 'not marked'}; Month ${facts.pillarShiShen.month || 'not marked'}; Day ${facts.pillarShiShen.day || 'not marked'}; Hour ${facts.pillarShiShen.hour || 'not marked'}`);
    lines.push(`- Day master: ${facts.dayMaster}`);
    if (facts.primaryGeJu) lines.push(`- Pattern: ${facts.primaryGeJu}${facts.geJuBasis ? `; basis: ${facts.geJuBasis}` : ''}`);
    if (facts.wangShuai) lines.push(`- Strength: ${facts.wangShuai}${facts.wangShuaiConfidence ? `; algorithm confidence: ${facts.wangShuaiConfidence}` : ''}`);
    if (facts.tiaoHouYongShen.length) lines.push(`- Seasonal adjustment gods: ${facts.tiaoHouYongShen.join(', ')}`);
    if (facts.strongestWuXing.length) lines.push(`- Strongest element: ${facts.strongestWuXing.join(', ')}`);
    if (facts.zhiRelations.length) lines.push(`- Branch relations: ${facts.zhiRelations.map((relation) => `${relation.zhi.join('')} ${relation.type}${relation.detail ? ` (${relation.detail})` : ''}`).join('; ')}`);
    if (facts.currentDayun) lines.push(`- Current luck cycle: ${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}`);
    if (facts.currentLiuNian) lines.push(`- Current annual cycle: ${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}`);
    if (facts.mingGongStars.length) lines.push(`- Zi Wei Life Palace main stars: ${facts.mingGongStars.join(', ')}`);
    lines.push('Do not invent pillars, ten gods, luck-cycle years, or branch relations that are not listed above. Omit uncertain facts instead of recalculating them.');
    lines.push(...formatAuthorityLines(facts, language));
    return lines.join('\n');
  }

  if (language === 'zh-TW') {
    const traditionalPillarLabels: Record<PillarKey, string> = { year: '年柱', month: '月柱', day: '日柱', hour: '時柱' };
    const lines = [
      '【機械排盤事實（最高優先級，不得改寫或重新計算）】',
      '以下欄位由 mingli 演算法層生成。報告凡提及這些欄位，必須逐字一致；資料短引、模型常識或其他流派與其衝突時，以本區為準。',
    ];
    if (facts.inputTime) lines.push(`- 鐘錶時間：${facts.inputTime}`);
    if (facts.effectiveTime) lines.push(`- 排盤採用時間：${facts.effectiveTime}`);
    if (facts.longitude !== null) lines.push(`- 真太陽時校正：經度 ${facts.longitude}°，總校正 ${facts.correctionMinutes ?? 0} 分鐘`);
    lines.push(`- 四柱：${PILLAR_KEYS.map((key) => `${traditionalPillarLabels[key]}${facts.pillars[key]}`).join('，')}`);
    lines.push(`- 天干十神：${PILLAR_KEYS.map((key) => `${traditionalPillarLabels[key]}${toTraditionalFactTerm(facts.pillarShiShen[key] || '無')}`).join('，')}`);
    lines.push(`- 日主：${facts.dayMaster}`);
    if (facts.primaryGeJu) lines.push(`- 格局：${toTraditionalFactTerm(facts.primaryGeJu)}`);
    if (facts.wangShuai) lines.push(`- 旺衰：${facts.wangShuai}${facts.wangShuaiConfidence ? `；演算法置信度：${facts.wangShuaiConfidence}` : ''}`);
    if (facts.tiaoHouYongShen.length) lines.push(`- 調候用神：${facts.tiaoHouYongShen.join('、')}`);
    if (facts.strongestWuXing.length) lines.push(`- 最旺五行：${facts.strongestWuXing.join('、')}`);
    if (facts.zhiRelations.length) lines.push(`- 地支關係：${facts.zhiRelations.map((relation) => toTraditionalFactTerm(`${relation.zhi.join('')}${relation.type}${relation.detail ? `（${relation.detail}）` : ''}`)).join('；')}`);
    if (facts.currentDayun) lines.push(`- 當前大運：${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}`);
    if (facts.currentLiuNian) lines.push(`- 當前流年：${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}`);
    if (facts.mingGongStars.length) lines.push(`- 紫微命宮主星：${facts.mingGongStars.map(toTraditionalFactTerm).join('、')}`);
    lines.push('寫作限制：不得創造本區未列出的四柱、十神、大運年份或地支關係；不確定時應省略，不得自行補算。');
    lines.push(...formatAuthorityLines(facts, language));
    return lines.join('\n');
  }

  const lines = [
    '【机械排盘事实（最高优先级，不得改写或重新计算）】',
    '以下字段由 mingli 算法层生成。报告凡提及这些字段，必须逐字一致；资料短引、模型常识或其他流派与其冲突时，以本区为准。',
  ];

  if (facts.inputTime) lines.push(`- 钟表时间：${facts.inputTime}`);
  if (facts.effectiveTime) lines.push(`- 排盘采用时间：${facts.effectiveTime}`);
  if (facts.longitude !== null) {
    lines.push(`- 真太阳时校正：经度 ${facts.longitude}°，总校正 ${facts.correctionMinutes ?? 0} 分钟`);
  }
  lines.push(`- 四柱：${PILLAR_KEYS.map((key) => `${PILLAR_LABELS[key]}${facts.pillars[key]}`).join('，')}`);
  lines.push(`- 天干十神：${PILLAR_KEYS.map((key) => `${PILLAR_LABELS[key]}${facts.pillarShiShen[key] || '无'}`).join('，')}`);
  lines.push(`- 日主：${facts.dayMaster}`);
  if (facts.primaryGeJu) lines.push(`- 格局：${facts.primaryGeJu}${facts.geJuBasis ? `；依据：${facts.geJuBasis}` : ''}`);
  if (facts.wangShuai) lines.push(`- 旺衰：${facts.wangShuai}${facts.wangShuaiConfidence ? `；算法置信度：${facts.wangShuaiConfidence}` : ''}`);
  if (facts.tiaoHouYongShen.length) lines.push(`- 调候用神：${facts.tiaoHouYongShen.join('、')}`);
  if (facts.strongestWuXing.length) lines.push(`- 最旺五行：${facts.strongestWuXing.join('、')}`);
  if (facts.zhiRelations.length) {
    lines.push(`- 地支关系：${facts.zhiRelations.map((relation) => `${relation.zhi.join('')}${relation.type}${relation.detail ? `（${relation.detail}）` : ''}`).join('；')}`);
  } else {
    lines.push('- 地支关系：算法未检出');
  }
  if (facts.currentDayun) {
    lines.push(`- 当前大运：${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}（天干${facts.currentDayun.ganShiShen || '未标'}，地支${facts.currentDayun.zhiShiShen || '未标'}）`);
  }
  if (facts.currentLiuNian) {
    lines.push(`- 当前流年：${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}（天干${facts.currentLiuNian.ganShiShen || '未标'}，地支${facts.currentLiuNian.zhiShiShen || '未标'}）`);
  }
  if (facts.mingGongStars.length) lines.push(`- 紫微命宫主星：${facts.mingGongStars.join('、')}`);

  lines.push('写作限制：不得创造本区未列出的四柱、十神、大运年份或地支关系；不确定时应省略，不得自行补算。');
  lines.push(...formatAuthorityLines(facts, language));
  return lines.join('\n');
}

export function formatVerifiedFactsForReport(facts: AnalysisFacts, language?: string): string {
  if (language === 'en') {
    return [
      '# Verified chart baseline',
      `- Four pillars: Year ${facts.pillars.year}; Month ${facts.pillars.month}; Day ${facts.pillars.day}; Hour ${facts.pillars.hour}`,
      facts.currentDayun ? `- Current luck cycle: ${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}` : null,
      facts.currentLiuNian ? `- Current annual cycle: ${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}` : null,
      facts.primaryGeJu ? `- Pattern: ${facts.primaryGeJu}` : null,
      facts.wangShuai ? `- Strength: ${facts.wangShuai}` : null,
      facts.tiaoHouYongShen.length ? `- Seasonal adjustment gods: ${facts.tiaoHouYongShen.join(', ')}` : null,
      facts.strongestWuXing.length ? `- Strongest elements: ${facts.strongestWuXing.join(', ')}` : null,
    ].filter(Boolean).join('\n');
  }

  if (language === 'zh-TW') {
    return [
      '# 排盤基準（演算法固定）',
      `- 四柱：年柱${facts.pillars.year}，月柱${facts.pillars.month}，日柱${facts.pillars.day}，時柱${facts.pillars.hour}`,
      facts.currentDayun ? `- 當前大運：${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}` : null,
      facts.currentLiuNian ? `- 當前流年：${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}` : null,
      facts.primaryGeJu ? `- 格局：${toTraditionalFactTerm(facts.primaryGeJu)}` : null,
      facts.wangShuai ? `- 旺衰：${facts.wangShuai}` : null,
      facts.tiaoHouYongShen.length ? `- 調候用神：${facts.tiaoHouYongShen.join('、')}` : null,
      facts.strongestWuXing.length ? `- 最旺五行：${facts.strongestWuXing.join('、')}` : null,
    ].filter(Boolean).join('\n');
  }

  return [
    '# 排盘基准（算法固定）',
    `- 四柱：年柱${facts.pillars.year}，月柱${facts.pillars.month}，日柱${facts.pillars.day}，时柱${facts.pillars.hour}`,
    facts.currentDayun ? `- 当前大运：${facts.currentDayun.startYear}-${facts.currentDayun.endYear} ${facts.currentDayun.ganZhi}` : null,
    facts.currentLiuNian ? `- 当前流年：${facts.currentLiuNian.year} ${facts.currentLiuNian.ganZhi}` : null,
    facts.primaryGeJu ? `- 格局：${facts.primaryGeJu}` : null,
    facts.wangShuai ? `- 旺衰：${facts.wangShuai}` : null,
    facts.tiaoHouYongShen.length ? `- 调候用神：${facts.tiaoHouYongShen.join('、')}` : null,
    facts.strongestWuXing.length ? `- 最旺五行：${facts.strongestWuXing.join('、')}` : null,
  ].filter(Boolean).join('\n');
}

export function stripGeneratedFactRestatements(text: string): string {
  const numbered = /(?:^|\n)(?:#{1,4}\s*)?【?\s*1(?:[.、])?\s*排[盘盤]基[准準][^\n】]*】?\s*\n[\s\S]*?(?=\n(?:#{1,4}\s*)?【?\s*2(?:[.、])?\s*)/m;
  const markdown = /(?:^|\n)#{1,4}\s*(?:1(?:[.、])?\s*)?排[盘盤]基[准準][^\n]*\n[\s\S]*?(?=\n#{1,4}\s+)/m;
  const factSentence = /[^。！？!?\n]*(?:四柱|[年月日时時]柱|當前大運|当前大运|當前流年|当前流年|旺衰|調候用神|调候用神|最旺五行|日[主元][^。！？!?\n]{0,12}(?:偏旺|偏弱|極旺|极旺|中和|身旺|身弱)|(?:主格|格局)(?:為|为|是|：|:))[^。！？!?\n]*[。！？!?]?/g;
  const prohibitedSentence = /[^。！？!?\n]*(?:喜用方向|喜用五行|第一用神|第二用神|(?:印星|正印|偏印)[^。！？!?\n]{0,18}(?:父亲|父親)|(?:父亲|父親)[^。！？!?\n]{0,18}(?:印星|正印|偏印))[^。！？!?\n]*[。！？!?]?/g;
  const englishFactLine = /^.*(?:Four pillars|Year pillar|Month pillar|Day pillar|Hour pillar|Current luck cycle|Current annual cycle|Strongest elements?|Seasonal adjustment gods?|^Strength:|^Pattern:).*$/gim;
  return text
    .replace(numbered, '\n')
    .replace(markdown, '\n')
    .replace(factSentence, '')
    .replace(prohibitedSentence, '')
    .replace(englishFactLine, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
