import { calcBazi } from '@/lib/bazi/bazi';
import { getCurrentYearInTimeZone } from '@/lib/current-time';
import type {
  PillarName,
  RedLineResult,
  XianchiBasis,
  XianchiReference,
  YinyuanInput,
  YearlyBranchReference,
} from './types';

export const YINYUAN_METHOD_VERSION = 'xianchi-year-day-v1' as const;

const DEFAULT_LONGITUDE = 121.47;
const DEFAULT_TIME_ZONE = 8;
const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const XIANCHI_TARGET: Record<string, string> = {
  寅: '卯', 午: '卯', 戌: '卯',
  申: '酉', 子: '酉', 辰: '酉',
  巳: '午', 酉: '午', 丑: '午',
  亥: '子', 卯: '子', 未: '子',
};

const TARGET_DETAILS: Record<string, Pick<XianchiReference, 'direction' | 'zodiac'>> = {
  卯: { direction: '东', zodiac: '兔' },
  酉: { direction: '西', zodiac: '鸡' },
  午: { direction: '南', zodiac: '马' },
  子: { direction: '北', zodiac: '鼠' },
};

const PILLARS: PillarName[] = ['year', 'month', 'day', 'hour'];

export function getXianchiTargetZhi(sourceZhi: string) {
  const target = XIANCHI_TARGET[sourceZhi];
  if (!target) throw new Error(`无法查得咸池地支: ${sourceZhi}`);
  return target;
}

function createReference(
  basis: XianchiBasis,
  sourceZhi: string,
  branches: Record<PillarName, string>,
): XianchiReference {
  const targetZhi = getXianchiTargetZhi(sourceZhi);
  const details = TARGET_DETAILS[targetZhi];
  if (!details) throw new Error(`无法查得咸池地支: ${sourceZhi}`);

  const sourcePillar: PillarName = basis === 'year' ? 'year' : 'day';
  const presentPillars = PILLARS.filter(
    (pillar) => pillar !== sourcePillar && branches[pillar] === targetZhi,
  );

  return {
    basis,
    sourceZhi,
    targetZhi,
    ...details,
    presentInNatalBranches: presentPillars.length > 0,
    presentPillars,
  };
}

function yearGanzhi(year: number) {
  const offset = ((year - 4) % 60 + 60) % 60;
  const gan = GAN[offset % 10];
  const zhi = ZHI[offset % 12];
  return { ganzhi: `${gan}${zhi}`, zhi };
}

function createYearlyReferences(references: XianchiReference[]): YearlyBranchReference[] {
  const firstYear = getCurrentYearInTimeZone();
  return Array.from({ length: 5 }, (_, index) => {
    const year = firstYear + index;
    const { ganzhi, zhi } = yearGanzhi(year);
    const matchedBases = references
      .filter((reference) => reference.targetZhi === zhi)
      .map((reference) => reference.basis);
    return { year, ganzhi, zhi, matchedBases };
  });
}

export function calcRedLine(input: YinyuanInput): RedLineResult {
  const minute = input.minute ?? 0;
  const timeZone = input.timeZone ?? DEFAULT_TIME_ZONE;
  const trueSolarTime = input.trueSolarTime !== false;
  const bazi = calcBazi(
    input.year,
    input.month,
    input.day,
    input.hour,
    minute,
    input.gender,
    'clock',
    {
      trueSolarTime,
      longitude: input.longitude ?? DEFAULT_LONGITUDE,
      standardMeridian: input.standardMeridian ?? timeZone * 15,
    },
  );

  const fourBranches: Record<PillarName, string> = {
    year: bazi.fourPillars.year.zhi,
    month: bazi.fourPillars.month.zhi,
    day: bazi.fourPillars.day.zhi,
    hour: bazi.fourPillars.hour.zhi,
  };
  const xianchiReferences = [
    createReference('year', fourBranches.year, fourBranches),
    createReference('day', fourBranches.day, fourBranches),
  ];
  const yearlyReferences = createYearlyReferences(xianchiReferences);

  return {
    method: {
      id: YINYUAN_METHOD_VERSION,
      sourceId: 'SRC-030',
      evidenceGrade: 'S2-cross-verification',
      referenceBases: ['year', 'day'],
    },
    bazi: {
      dayMaster: bazi.dayMaster,
      yearZhi: fourBranches.year,
      dayZhi: fourBranches.day,
      fourBranches,
      inputSolar: bazi.inputSolar,
      effectiveSolar: bazi.solar,
      timeAdjustment: bazi.timeAdjustment,
    },
    xianchiReferences,
    yearlyReferences,
    currentYear: yearlyReferences[0],
  };
}
