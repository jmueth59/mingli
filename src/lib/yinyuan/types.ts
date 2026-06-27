// 姻缘测算 — 类型定义
// 6 个模式共享的输入输出结构

export type Gender = 'male' | 'female';

export interface YinyuanInput {
  /** 性别 */
  gender: Gender;
  /** 公历生日 */
  year: number;
  month: number;
  day: number;
  /** 时辰支 0-11 (0=子, 1=丑, ...) — 与 iztro/bazi 一致 */
  hour: number;
  /** 出生地 (省市即可, 用于时区校准) */
  birthPlace?: string;
  /** 当前感情状态 (红线测算用) */
  relationship?: 'single' | 'dating' | 'married' | 'complicated';
  /** 想测什么 (红线测算用) */
  focus?: 'features' | 'timing' | 'how-to';
  /** 红线测算: 可选对方信息 */
  partner?: {
    gender: Gender;
    year: number;
    month: number;
    day: number;
    hour: number;
  };
  /** 姻缘签: 用户问题 */
  question?: string;
}

/** 桃花位 */
export interface TaohuaPosition {
  /** 方位: 卯(东) 酉(西) 午(南) 子(北) */
  zhi: string;
  direction: '东' | '西' | '南' | '北';
  /** 桃花地支 (生肖) */
  zodiac: string;
  /** 类型描述 */
  trait: string;
}

/** 流年窗口 */
export interface TimeWindow {
  /** 流年干支 */
  ganzhi: string;
  year: number;
  /** 强度 1-5 */
  intensity: number;
  /** 简短描述 */
  hint: string;
}

/** 红线测算输出 */
export interface RedLineResult {
  /** 八字摘要 */
  bazi: {
    dayMaster: string;
    dayMasterElement: '木' | '火' | '土' | '金' | '水';
    yearZhi: string;          // 年支 (生肖)
    dayZhi: string;           // 日支 (配偶宫)
    strongWeak: '旺' | '弱' | '中和';
  };
  /** 正缘特征画像 (基于日支 + 日主五行) */
  portrait: {
    /** 五行对应的性格/职业倾向 */
    personality: string;
    career: string;
    appearance: string;
    meetingScene: string;
  };
  /** 本命桃花位 */
  taohua: TaohuaPosition;
  /** 5 年桃花日历 */
  yearlyFortune: TimeWindow[];
  /** 当前流年节点 */
  currentYear: TimeWindow;
  /** 月老寄语 (AI 生成) */
  yuelaoMessage?: string;
}

/** 生肖配对输出 */
export interface ZodiacMatchResult {
  userZodiac: string;
  partnerZodiac: string;
  /** 配对等级 */
  level: 'best' | 'good' | 'neutral' | 'bad' | 'worst';
  /** 类型: 六合 / 三合 / 六冲 / 六害 / 三刑 / 普通 */
  type: string;
  /** 评分 1-100 */
  score: number;
  /** 解读 */
  reading: string;
}

/** 姻缘签输出 */
export interface QianResult {
  /** 签号 1-100 */
  number: number;
  /** 等级 */
  level: '上上' | '上签' | '中上' | '中签' | '中下' | '下签' | '下下';
  /** 签诗 (4 句 7 字) */
  poem: string;
  /** 签解 */
  meaning: string;
  /** 针对问题的解读 (AI 生成) */
  targeted: string;
}
