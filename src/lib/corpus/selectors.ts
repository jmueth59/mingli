const HEXAGRAM_TERMS = [
  '绝处逢生',
  '回头克',
  '回头生',
  '用神',
  '世应',
  '动爻',
  '变卦',
  '空亡',
  '伏神',
  '飞神',
  '六冲',
  '六合',
  '官鬼',
  '妻财',
  '父母',
  '兄弟',
  '子孙',
  '财爻',
  '官爻',
];

function pushUnique(values: string[], value: unknown) {
  if (typeof value !== 'string') return;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length < 1) return;
  if (!values.includes(trimmed)) values.push(trimmed);
}

function firstHanRun(text: string) {
  return text.match(/[\u3400-\u9fff]{2,8}/)?.[0] || null;
}

export function buildHexagramCorpusQueries(input: {
  question: string;
  hexagramName: string;
  guaci: string;
  changedHexagramName?: string | null;
  movingLines?: { text: string }[];
}) {
  const queries: string[] = [];

  pushUnique(queries, input.hexagramName.replace(/卦$/, ''));
  pushUnique(queries, input.hexagramName);
  pushUnique(queries, input.changedHexagramName?.replace(/卦$/, ''));
  pushUnique(queries, firstHanRun(input.guaci));

  for (const line of input.movingLines || []) {
    pushUnique(queries, firstHanRun(line.text));
  }

  for (const term of HEXAGRAM_TERMS) {
    if (input.question.includes(term) || input.guaci.includes(term)) {
      pushUnique(queries, term);
    }
  }

  return queries.slice(0, 10);
}

const BAZI_TERMS = [
  '用神',
  '喜神',
  '忌神',
  '日主',
  '身旺',
  '身弱',
  '格局',
  '财官',
  '官杀',
  '印星',
  '食伤',
  '比劫',
  '十神',
  '大运',
  '流年',
  '通关',
  '调候',
  '财运',
  '事业',
  '婚姻',
];

function normalizeGod(value: string | null | undefined) {
  return value?.split(/[ （(]/)[0]?.trim() || null;
}

export function buildBaziCorpusQueries(input: {
  question: string;
  fourPillars?: Record<string, { ganzhi?: string } | undefined>;
  dayMaster?: string;
  dayMasterElement?: string;
  strongWeak?: string;
  useGod?: string;
  likeGod?: string;
  avoidGod?: string;
}) {
  const queries: string[] = [];

  pushUnique(queries, '用神');
  pushUnique(queries, input.dayMaster ? `${input.dayMaster}日` : null);
  pushUnique(queries, input.dayMasterElement);
  pushUnique(queries, input.strongWeak === '旺' ? '身旺' : input.strongWeak === '弱' ? '身弱' : null);
  pushUnique(queries, normalizeGod(input.useGod));
  pushUnique(queries, normalizeGod(input.likeGod));
  pushUnique(queries, normalizeGod(input.avoidGod));

  for (const pillar of Object.values(input.fourPillars || {})) {
    pushUnique(queries, pillar?.ganzhi);
  }

  for (const term of BAZI_TERMS) {
    if (input.question.includes(term)) pushUnique(queries, term);
  }

  return queries.slice(0, 12);
}

const ZIWEI_TERMS = [
  '命宫',
  '身宫',
  '紫微',
  '天府',
  '天机',
  '太阳',
  '武曲',
  '天同',
  '廉贞',
  '太阴',
  '贪狼',
  '巨门',
  '天相',
  '天梁',
  '七杀',
  '破军',
  '化禄',
  '化权',
  '化科',
  '化忌',
  '三方四正',
  '财帛宫',
  '官禄宫',
  '夫妻宫',
  '疾厄宫',
  '福德宫',
  '迁移宫',
];

export function buildZiweiCorpusQueries(input: {
  question?: string;
  chartJson?: any;
}) {
  const queries: string[] = [];
  const ziwei = input.chartJson?.ziwei || input.chartJson;
  const gongs = Array.isArray(ziwei?.gongs) ? ziwei.gongs : [];
  const ming = gongs.find((gong: any) => gong?.gong === '命宫') || gongs[0];
  const shen = typeof ziwei?.shenGongIndex === 'number' ? gongs[ziwei.shenGongIndex] : null;

  pushUnique(queries, '命宫');
  pushUnique(queries, '身宫');
  pushUnique(queries, ziwei?.wuXingJu?.name);
  for (const star of ming?.mainStars || []) pushUnique(queries, star);
  for (const star of ming?.auxStars || []) pushUnique(queries, star);
  for (const star of shen?.mainStars || []) pushUnique(queries, star);

  // 复合 query: "主星+化星" 优先于单字 (search.ts 会按长度优先匹配)
  // 这样一条引文能同时覆盖两个 query 桶, 提升密度
  for (const gong of gongs) {
    for (const sihua of gong?.sihua || []) {
      // sihua 可能是 {star, hua} 对象或字符串
      const huaText = typeof sihua === 'string'
        ? sihua
        : (sihua?.star && sihua?.hua ? `${sihua.star}${sihua.hua}` : null);
      if (!huaText) continue;
      pushUnique(queries, huaText);  // 例: "太阴化科"
      const starName = huaText.replace(/化[禄权科忌]$/, '');
      if (starName && starName !== huaText) pushUnique(queries, starName);
    }
  }

  // 命宫主星 + 化星 的复合 query
  for (const star of ming?.mainStars || []) {
    for (const sihua of ming?.sihua || []) {
      const sihuaStar = typeof sihua === 'string'
        ? sihua.replace(/化[禄权科忌]$/, '')
        : sihua?.star;
      const sihuaHua = typeof sihua === 'string'
        ? sihua.match(/化[禄权科忌]$/)?.[0]
        : sihua?.hua;
      if (sihuaStar === star && sihuaHua) pushUnique(queries, `${star}${sihuaHua}`);
    }
  }

  for (const term of ZIWEI_TERMS) {
    if (input.question?.includes(term)) pushUnique(queries, term);
  }

  return queries.slice(0, 16);
}
