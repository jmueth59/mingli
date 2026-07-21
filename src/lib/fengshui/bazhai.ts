import type {
  BazhaiInput,
  BazhaiResult,
  CardinalDirection,
  Direction,
  Gongwei,
  MingGroup,
  MingguaNumber,
  YouNian,
  ZhaiGua,
} from './types';

export const BAZHAI_METHOD_VERSION = 'bazhai-gregorian-year-v1' as const;

const MINGGUA_NAMES: Record<number, Exclude<Gongwei, '中'>> = {
  1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离',
};

const EAST_GUAS: ZhaiGua[] = ['坎宅', '震宅', '巽宅', '离宅'];
const WEST_GUAS: ZhaiGua[] = ['坤宅', '乾宅', '兑宅', '艮宅'];

const DIRECTION_TO_ZHAI: Record<CardinalDirection, ZhaiGua> = {
  北: '坎宅', 南: '离宅', 东: '震宅', 东南: '巽宅', 西: '兑宅', 西北: '乾宅', 西南: '坤宅', 东北: '艮宅',
};

const OPPOSITE: Record<CardinalDirection, CardinalDirection> = {
  北: '南', 南: '北', 东: '西', 西: '东', 东南: '西北', 西北: '东南', 西南: '东北', 东北: '西南',
};

const ZHAI_YOUNIAN_TABLE: Record<ZhaiGua, Record<YouNian, Direction>> = {
  坎宅: { 生气: '东南', 延年: '南', 天医: '东', 伏位: '北', 祸害: '西', 六煞: '东北', 五鬼: '西南', 绝命: '西北' },
  离宅: { 生气: '东', 延年: '北', 天医: '东南', 伏位: '南', 祸害: '西北', 六煞: '西', 五鬼: '东北', 绝命: '西南' },
  震宅: { 生气: '南', 延年: '东南', 天医: '北', 伏位: '东', 祸害: '东北', 六煞: '西南', 五鬼: '西北', 绝命: '西' },
  巽宅: { 生气: '北', 延年: '东', 天医: '南', 伏位: '东南', 祸害: '西南', 六煞: '西北', 五鬼: '西', 绝命: '东北' },
  乾宅: { 生气: '西南', 延年: '东北', 天医: '西', 伏位: '西北', 祸害: '东南', 六煞: '北', 五鬼: '南', 绝命: '东' },
  坤宅: { 生气: '西北', 延年: '西', 天医: '东北', 伏位: '西南', 祸害: '东', 六煞: '南', 五鬼: '北', 绝命: '东南' },
  艮宅: { 生气: '西', 延年: '西南', 天医: '西北', 伏位: '东北', 祸害: '南', 六煞: '东', 五鬼: '东南', 绝命: '北' },
  兑宅: { 生气: '东北', 延年: '西北', 天医: '西南', 伏位: '西', 祸害: '北', 六煞: '东南', 五鬼: '东', 绝命: '南' },
};

function reduceToOneDigit(value: number): number {
  let current = Math.abs(Math.trunc(value));
  while (current >= 10) {
    current = String(current).split('').reduce((sum, digit) => sum + Number(digit), 0);
  }
  return current;
}

function groupOf(minggua: number): MingGroup {
  return [1, 3, 4, 9].includes(minggua) ? 'east' : 'west';
}

export function calcMinggua(year: number, gender: 'male' | 'female'): MingguaNumber {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new Error('year must be an integer between 1900 and 2100');
  }

  const sum = reduceToOneDigit(year % 100);
  let minggua: number;
  if (year >= 2000 && gender === 'male') {
    minggua = 9 - sum;
    if (minggua === 0) minggua = 9;
    if (minggua === 5) minggua = 2;
  } else if (year >= 2000) {
    minggua = reduceToOneDigit(6 + sum);
    if (minggua === 5) minggua = 8;
  } else if (gender === 'male') {
    minggua = 10 - sum;
    if (minggua === 10) minggua = 1;
    if (minggua === 5) minggua = 2;
  } else {
    minggua = reduceToOneDigit(5 + sum);
    if (minggua === 5) minggua = 8;
  }
  return minggua as MingguaNumber;
}

export function calcBazhai(input: BazhaiInput): BazhaiResult {
  const minggua = calcMinggua(input.year, input.gender);
  const group = groupOf(minggua);
  const sameGroupHouses = [...(group === 'east' ? EAST_GUAS : WEST_GUAS)];
  const otherGroupHouses = [...(group === 'east' ? WEST_GUAS : EAST_GUAS)];
  const zhaiGua = input.sittingMountain ? DIRECTION_TO_ZHAI[input.sittingMountain] : null;

  return {
    method: {
      id: BAZHAI_METHOD_VERSION,
      evidenceGrade: 'named-cultural-method',
      yearBoundary: 'gregorian-calendar-year',
      outcomeClaims: false,
    },
    minggua,
    mingguaName: MINGGUA_NAMES[minggua],
    group,
    sameGroupHouses,
    otherGroupHouses,
    selectedHouse: input.sittingMountain && zhaiGua ? {
      sittingMountain: input.sittingMountain,
      facing: OPPOSITE[input.sittingMountain],
      zhaiGua,
      sameGroup: sameGroupHouses.includes(zhaiGua),
      categoryDirections: { ...ZHAI_YOUNIAN_TABLE[zhaiGua] },
    } : null,
    limitations: [
      'uses-gregorian-year-not-lichun-or-lunar-boundary',
      'eight-direction-bands-not-compass-degrees',
      'traditional-categories-not-outcome-predictions',
    ],
  };
}

export function getYounianForZhai(zhai: ZhaiGua): Record<YouNian, Direction> {
  return { ...ZHAI_YOUNIAN_TABLE[zhai] };
}

export function isZhaiSuitable(minggua: number, zhai: ZhaiGua): boolean {
  return (groupOf(minggua) === 'east' ? EAST_GUAS : WEST_GUAS).includes(zhai);
}

export function oppositeDirection(direction: CardinalDirection): CardinalDirection {
  return OPPOSITE[direction];
}

export function zhaiForSitting(direction: CardinalDirection): ZhaiGua {
  return DIRECTION_TO_ZHAI[direction];
}
