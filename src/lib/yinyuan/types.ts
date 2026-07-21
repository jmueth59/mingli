// 姻缘关系参考 - 类型定义

export type Gender = 'male' | 'female';
export type RelationshipStatus = 'single' | 'dating' | 'married' | 'complicated';
export type RelationshipFocus = 'features' | 'timing' | 'how-to';
export type PillarName = 'year' | 'month' | 'day' | 'hour';
export type XianchiBasis = 'year' | 'day';

export interface YinyuanInput {
  gender: Gender;
  year: number;
  month: number;
  day: number;
  /** 0-23 civil clock hour. */
  hour: number;
  minute?: number;
  /** Site policy defaults to true solar time with Shanghai longitude when location is blank. */
  trueSolarTime?: boolean;
  longitude?: number;
  timeZone?: number;
  standardMeridian?: number;
  relationship?: RelationshipStatus;
  /** Legacy values retained for API compatibility; labels are now chart / years / action. */
  focus?: RelationshipFocus;
  question?: string;
}

export interface XianchiReference {
  basis: XianchiBasis;
  sourceZhi: string;
  targetZhi: string;
  direction: '东' | '西' | '南' | '北';
  zodiac: string;
  presentInNatalBranches: boolean;
  presentPillars: PillarName[];
}

export interface YearlyBranchReference {
  year: number;
  ganzhi: string;
  zhi: string;
  matchedBases: XianchiBasis[];
}

export interface RedLineResult {
  method: {
    id: 'xianchi-year-day-v1';
    sourceId: 'SRC-030';
    evidenceGrade: 'S2-cross-verification';
    referenceBases: XianchiBasis[];
  };
  bazi: {
    dayMaster: string;
    yearZhi: string;
    dayZhi: string;
    fourBranches: Record<PillarName, string>;
    inputSolar: { year: number; month: number; day: number; hour: number; minute: number };
    effectiveSolar: { year: number; month: number; day: number; hour: number; minute: number };
    timeAdjustment?: {
      enabled: boolean;
      longitude?: number;
      standardMeridian: number;
      equationOfTimeMinutes: number;
      longitudeCorrectionMinutes: number;
      totalCorrectionMinutes: number;
      dayOffset: number;
    };
  };
  xianchiReferences: XianchiReference[];
  yearlyReferences: YearlyBranchReference[];
  currentYear: YearlyBranchReference;
}

/** Reserved for future compatibility work; not used by the current relationship page. */
export interface ZodiacMatchResult {
  userZodiac: string;
  partnerZodiac: string;
  level: 'best' | 'good' | 'neutral' | 'bad' | 'worst';
  type: string;
  score: number;
  reading: string;
}

/** Reserved for future compatibility work; not used by the current relationship page. */
export interface QianResult {
  number: number;
  level: '上上' | '上签' | '中上' | '中签' | '中下' | '下签' | '下下';
  poem: string;
  meaning: string;
  targeted: string;
}
