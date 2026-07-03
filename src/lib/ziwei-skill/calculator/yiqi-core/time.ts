import { Lunar, Solar } from 'lunar-typescript';
import { BirthInfo } from './types';

export function birthInfoToSolar(birthInfo: BirthInfo): Solar {
  if (birthInfo.isLunar) {
    return Lunar.fromYmdHms(
      birthInfo.year,
      birthInfo.month,
      birthInfo.day,
      birthInfo.hour,
      birthInfo.minute,
      0
    ).getSolar();
  }

  return Solar.fromYmdHms(
    birthInfo.year,
    birthInfo.month,
    birthInfo.day,
    birthInfo.hour,
    birthInfo.minute,
    0
  );
}
