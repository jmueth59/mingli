export const VERIFIED_SHISHEN = {
  甲: { 甲: '比肩', 乙: '劫财', 丙: '食神', 丁: '伤官', 戊: '偏财', 己: '正财', 庚: '七杀', 辛: '正官', 壬: '偏印', 癸: '正印' },
  乙: { 甲: '劫财', 乙: '比肩', 丙: '伤官', 丁: '食神', 戊: '正财', 己: '偏财', 庚: '正官', 辛: '七杀', 壬: '正印', 癸: '偏印' },
  丙: { 甲: '偏印', 乙: '正印', 丙: '比肩', 丁: '劫财', 戊: '食神', 己: '伤官', 庚: '偏财', 辛: '正财', 壬: '七杀', 癸: '正官' },
  丁: { 甲: '正印', 乙: '偏印', 丙: '劫财', 丁: '比肩', 戊: '伤官', 己: '食神', 庚: '正财', 辛: '偏财', 壬: '正官', 癸: '七杀' },
  戊: { 甲: '七杀', 乙: '正官', 丙: '偏印', 丁: '正印', 戊: '比肩', 己: '劫财', 庚: '食神', 辛: '伤官', 壬: '偏财', 癸: '正财' },
  己: { 甲: '正官', 乙: '七杀', 丙: '正印', 丁: '偏印', 戊: '劫财', 己: '比肩', 庚: '伤官', 辛: '食神', 壬: '正财', 癸: '偏财' },
  庚: { 甲: '偏财', 乙: '正财', 丙: '七杀', 丁: '正官', 戊: '偏印', 己: '正印', 庚: '比肩', 辛: '劫财', 壬: '食神', 癸: '伤官' },
  辛: { 甲: '正财', 乙: '偏财', 丙: '正官', 丁: '七杀', 戊: '正印', 己: '偏印', 庚: '劫财', 辛: '比肩', 壬: '伤官', 癸: '食神' },
  壬: { 甲: '食神', 乙: '伤官', 丙: '偏财', 丁: '正财', 戊: '七杀', 己: '正官', 庚: '偏印', 辛: '正印', 壬: '比肩', 癸: '劫财' },
  癸: { 甲: '伤官', 乙: '食神', 丙: '正财', 丁: '偏财', 戊: '正官', 己: '七杀', 庚: '正印', 辛: '偏印', 壬: '劫财', 癸: '比肩' },
} as const;

export const VERIFIED_CANG_GAN = {
  子: ['癸'],
  丑: ['己', '辛', '癸'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '庚', '戊'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
} as const;

export const VERIFIED_ZHI_RELATIONS = {
  liuhe: [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']],
  liuchong: [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']],
  liuhai: [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']],
  sanhe: [
    { branches: ['申', '子', '辰'], element: '水' },
    { branches: ['亥', '卯', '未'], element: '木' },
    { branches: ['寅', '午', '戌'], element: '火' },
    { branches: ['巳', '酉', '丑'], element: '金' },
  ],
} as const;

export const VERIFIED_SIHUA_MAINSTREAM_V1 = {
  甲: { lu: '廉贞', quan: '破军', ke: '武曲', ji: '太阳' },
  乙: { lu: '天机', quan: '天梁', ke: '紫微', ji: '太阴' },
  丙: { lu: '天同', quan: '天机', ke: '文昌', ji: '廉贞' },
  丁: { lu: '太阴', quan: '天同', ke: '天机', ji: '巨门' },
  戊: { lu: '贪狼', quan: '太阴', ke: '右弼', ji: '天机' },
  己: { lu: '武曲', quan: '贪狼', ke: '天梁', ji: '文曲' },
  庚: { lu: '太阳', quan: '武曲', ke: '太阴', ji: '天同' },
  辛: { lu: '巨门', quan: '太阳', ke: '文曲', ji: '文昌' },
  壬: { lu: '天梁', quan: '紫微', ke: '左辅', ji: '武曲' },
  癸: { lu: '破军', quan: '巨门', ke: '太阴', ji: '贪狼' },
} as const;

export type VerifiedRuleDefinition = {
  ruleId: string;
  module: 'bazi' | 'ziwei';
  school: string;
  status: 'runtime_allowed';
  version: string;
  evidenceGrade: 'S0' | 'S1' | 'S2';
  sourceIds: readonly string[];
  conflictIds: readonly string[];
  conditions: {
    inputFields: readonly string[];
    domain: 'tiangan' | 'dizhi';
    arity: readonly number[];
  };
  output: {
    kind: 'lookup';
    implementation: string;
  };
  test: string;
};

export const VERIFIED_RULE_REGISTRY: readonly VerifiedRuleDefinition[] = [
  {
    ruleId: 'BAZI-SHISHEN-VERIFIED-001',
    module: 'bazi',
    school: '子平基础关系',
    status: 'runtime_allowed',
    version: '1.0.0',
    evidenceGrade: 'S0',
    sourceIds: ['SRC-S0-001', 'SRC-S0-002', 'SRC-030'],
    conflictIds: [],
    conditions: { inputFields: ['dayMaster', 'target'], domain: 'tiangan', arity: [2] },
    output: { kind: 'lookup', implementation: 'VERIFIED_SHISHEN' },
    test: 'verify:rules/shi-shen-100',
  },
  {
    ruleId: 'BAZI-CANGGAN-VERIFIED-001',
    module: 'bazi',
    school: '子平主流顺序',
    status: 'runtime_allowed',
    version: '1.0.0',
    evidenceGrade: 'S2',
    sourceIds: ['SRC-030'],
    conflictIds: [],
    conditions: { inputFields: ['branch'], domain: 'dizhi', arity: [1] },
    output: { kind: 'lookup', implementation: 'VERIFIED_CANG_GAN' },
    test: 'verify:rules/cang-gan-12',
  },
  {
    ruleId: 'BAZI-ZHI-RELATIONS-VERIFIED-001',
    module: 'bazi',
    school: '子平基础关系',
    status: 'runtime_allowed',
    version: '1.0.0',
    evidenceGrade: 'S2',
    sourceIds: ['SRC-030'],
    conflictIds: [],
    conditions: { inputFields: ['branches'], domain: 'dizhi', arity: [2, 3] },
    output: { kind: 'lookup', implementation: 'VERIFIED_ZHI_RELATIONS' },
    test: 'verify:rules/zhi-relations',
  },
  {
    ruleId: 'ZIWEI-SIHUA-VERIFIED-001',
    module: 'ziwei',
    school: '主流十干四化表 v1',
    status: 'runtime_allowed',
    version: '1.0.0',
    evidenceGrade: 'S1',
    sourceIds: ['SRC-081'],
    conflictIds: ['CONFLICT-010'],
    conditions: { inputFields: ['yearStem'], domain: 'tiangan', arity: [1] },
    output: { kind: 'lookup', implementation: 'VERIFIED_SIHUA_MAINSTREAM_V1' },
    test: 'verify:rules/sihua-mainstream-v1',
  },
] as const;
