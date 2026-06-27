// 风水测算 — 类型定义
// 6 个功能模块共享: 八宅命卦 / 阳宅分析 / 择日 / 煞气识别 / 八字配合 / 知识问答
// P1 只实现八宅命卦 (Bazhai)

export type Gender = 'male' | 'female';

/** 八宅命卦 — 命卦数 1-9 对应九宫 */
export type MingguaNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** 九宫方位 (后天八卦) */
export type Gongwei =
  | '坎' | '坤' | '震' | '巽' | '中' | '乾' | '兑' | '艮' | '离';
export type Direction = '北' | '西南' | '东' | '东南' | '中' | '西北' | '西' | '东北' | '南';

/** 命卦归属: 东四命 vs 西四命 */
export type MingGroup = 'east' | 'west';

/** 宅卦 (8 个坐向) */
export type ZhaiGua =
  | '坎宅' | '离宅' | '震宅' | '巽宅'
  | '乾宅' | '坤宅' | '艮宅' | '兑宅';

/** 八宅游年变卦 — 8 个吉凶位 */
export type YouNian =
  | '生气' | '延年' | '天医' | '伏位'
  | '祸害' | '六煞' | '五鬼' | '绝命';

/** 八宅命卦输入 */
export interface BazhaiInput {
  /** 性别 */
  gender: Gender;
  /** 公历出生年 (1900-2100) */
  year: number;
  /** (可选) 已知的房屋坐向 — 用于推荐 */
  houseFacing?: Direction;
  /** (可选) 用户具体问题 */
  question?: string;
}

/** 命卦计算结果 */
export interface BazhaiResult {
  /** 命卦数 1-9 */
  minggua: MingguaNumber;
  /** 命卦名称 (坎/坤/震/巽/乾/兑/艮/离, 无中) */
  mingguaName: Exclude<Gongwei, '中'>;
  /** 东四命 / 西四命 */
  group: MingGroup;
  /** 适合的住宅坐向 (8 个) */
  suitableHouseFacings: ZhaiGua[];
  /** 不适合的住宅坐向 (8 个) */
  unsuitableHouseFacings: ZhaiGua[];
  /** 当前九运 (2024-2043 = 九运) */
  currentYun: { number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9; period: string };
  /** 八宅游年变卦表 — 当前命卦住在每个宅卦的吉凶分布 */
  /** key: 宅卦名, value: 8 个方位的吉凶对应 */
  younianTable: Record<ZhaiGua, Record<YouNian, Direction>>;
  /** 当前命卦的 4 吉方 (推荐主卧/书房/财位) */
  fourJiFang: Record<'生气' | '延年' | '天医' | '伏位', Direction>;
  /** 当前命卦的 4 凶方 (避免主卧/门口) */
  fourXiongFang: Record<'祸害' | '六煞' | '五鬼' | '绝命', Direction>;
  /** AI 解读 (堪舆子风格) */
  aiReading?: string;
}
