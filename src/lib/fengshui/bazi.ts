import { calcBazi, type BaziTimeAdjustment } from '@/lib/bazi/bazi';
import type { Gender } from './types';

export const BAZI_SPACE_METHOD_VERSION = 'wuxing-space-theme-v1' as const;

export type WuXing = '木' | '火' | '土' | '金' | '水';

const ELEMENT_THEMES: Record<WuXing, { direction: string; colors: string[]; materials: string[] }> = {
  木: { direction: '东', colors: ['绿色', '青色', '浅蓝'], materials: ['木材', '竹', '藤编', '纸'] },
  火: { direction: '南', colors: ['红色', '橙色', '紫色'], materials: ['灯光', '布料', '陶瓷'] },
  土: { direction: '中央', colors: ['黄色', '棕色', '土色'], materials: ['陶瓷', '石材', '土质材料'] },
  金: { direction: '西', colors: ['白色', '银色', '灰色'], materials: ['金属', '玻璃', '不锈钢'] },
  水: { direction: '北', colors: ['黑色', '深蓝', '灰色'], materials: ['玻璃', '透明材质', '反光材质'] },
};

function parseWuXing(value: string): WuXing | null {
  return (['木', '火', '土', '金', '水'] as const).find((element) => value.includes(element)) || null;
}

export interface BaziFengshuiInput {
  gender: Gender;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  trueSolarTime?: boolean;
  longitude?: number;
  standardMeridian?: number;
  question?: string;
}

export interface BaziFengshuiResult {
  method: {
    id: typeof BAZI_SPACE_METHOD_VERSION;
    evidenceGrade: 'product-convention';
    spatialPrescription: false;
    outcomeClaims: false;
  };
  bazi: {
    dayMaster: string;
    dayMasterElement: WuXing;
    strongWeak: '旺' | '弱' | '中和';
    useGod: string;
    likeGod?: string;
    avoidGod?: string;
  };
  primaryElement: WuXing;
  secondaryElement: WuXing | null;
  theme: {
    primary: { element: WuXing; direction: string; colors: string[]; materials: string[] };
    secondary: { element: WuXing; direction: string; colors: string[]; materials: string[] } | null;
  };
  inputSolar: { year: number; month: number; day: number; hour: number; minute: number };
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  timeAdjustment?: BaziTimeAdjustment;
  limitations: string[];
}

function themeFor(element: WuXing) {
  return { element, ...ELEMENT_THEMES[element] };
}

export function calcBaziFengshui(input: BaziFengshuiInput): BaziFengshuiResult {
  const bazi = calcBazi(input.year, input.month, input.day, input.hour, input.minute ?? 0, input.gender, 'clock', {
    trueSolarTime: input.trueSolarTime,
    longitude: input.longitude,
    standardMeridian: input.standardMeridian,
  });
  const primaryElement = parseWuXing(bazi.useGod) || bazi.dayMasterElement;
  const secondaryElement = bazi.likeGod ? parseWuXing(bazi.likeGod) : null;

  return {
    method: {
      id: BAZI_SPACE_METHOD_VERSION,
      evidenceGrade: 'product-convention',
      spatialPrescription: false,
      outcomeClaims: false,
    },
    bazi: {
      dayMaster: bazi.dayMaster,
      dayMasterElement: bazi.dayMasterElement,
      strongWeak: bazi.strongWeak,
      useGod: bazi.useGod,
      likeGod: bazi.likeGod,
      avoidGod: bazi.avoidGod,
    },
    primaryElement,
    secondaryElement,
    theme: {
      primary: themeFor(primaryElement),
      secondary: secondaryElement ? themeFor(secondaryElement) : null,
    },
    inputSolar: bazi.inputSolar,
    solar: bazi.solar,
    timeAdjustment: bazi.timeAdjustment,
    limitations: [
      'element-direction-color-material-links-are-editorial-cultural-correspondences',
      'not-a-bed-door-desk-or-renovation-prescription',
      'does-not-predict-health-wealth-relationships-or-career',
    ],
  };
}
