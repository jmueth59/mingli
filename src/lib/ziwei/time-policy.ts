import { generateChart } from './algorithm';
import { createChart } from '@/lib/ziwei-skill/calculator/yiqi-core';

export const DEFAULT_BIRTH_LONGITUDE = 121.47;
export const DEFAULT_BIRTH_TIME_ZONE = 8;

export interface ZiweiClockBirthInput {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
  longitude?: number;
  timeZone?: number;
  standardMeridian?: number;
}

export function clockHourToIztroIndex(hour: number): number {
  if (hour === 23) return 12;
  if (hour === 0) return 0;
  return Math.floor((hour + 1) / 2);
}

export function generateLocationAdjustedZiweiChart(input: ZiweiClockBirthInput) {
  const timeZone = input.timeZone ?? DEFAULT_BIRTH_TIME_ZONE;
  const normalizedBirth = {
    ...input,
    isLunar: false as const,
    timeZone,
    trueSolarTime: true,
    longitude: input.longitude ?? DEFAULT_BIRTH_LONGITUDE,
    standardMeridian: input.standardMeridian ?? timeZone * 15,
  };
  const unifiedChart = createChart(normalizedBirth);
  const effective = unifiedChart.effectiveBirthInfo ?? unifiedChart.inputBirthInfo;
  if (!effective) throw new Error('未能计算有效排盘时间');
  if (!unifiedChart.timeAdjustment) throw new Error('未能计算真太阳时校正');

  const chart = generateChart({
    year: effective.year,
    month: effective.month,
    day: effective.day,
    hour: clockHourToIztroIndex(effective.hour),
    gender: input.gender,
  });

  return {
    ...chart,
    inputBirthInfo: normalizedBirth,
    effectiveBirthInfo: effective,
    timeAdjustment: unifiedChart.timeAdjustment,
  };
}
