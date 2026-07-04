// 八宅明镜核心引擎 — 命卦公式 + 8 宅 × 8 游年变卦表
// 源自《八宅明镜》(唐朝风水经典, 当代堪舆必修课)
//
// 命卦计算:
//   1900-1999 男命: 后两位数字相加至个位, 用 10 减之 = 命卦数
//   1900-1999 女命: 后两位数字相加至个位, 用 5 加之, 再归一至个位
//   2000-2100 男命: 后两位数字相加至个位, 用 9 减之 = 命卦数
//   2000-2100 女命: 后两位数字相加至个位, 用 6 加之, 再归一至个位
//   中宫 5 不作命卦: 男命 5 → 坤 2, 女命 5 → 艮 8

import type {
  BazhaiInput, BazhaiResult, MingguaNumber, MingGroup,
  ZhaiGua, YouNian, Direction, Gongwei,
} from './types';

// 数字 → 卦名 (1-9, 中宫 5 单独处理 → 男命 5 → 坤, 女命 5 → 艮)
const MINGGUA_NAMES: Record<number, Exclude<Gongwei, '中'>> = {
  1: '坎', 2: '坤', 3: '震', 4: '巽',
  6: '乾', 7: '兑', 8: '艮', 9: '离',
};

// 东四命: 坎(1)/ 震(3)/ 巽(4)/ 离(9) → 适合住东四宅 (坎/震/巽/离)
// 西四命: 坤(2)/ 乾(6)/ 兑(7)/ 艮(8) → 适合住西四宅 (坤/乾/兑/艮)
const EAST_GUAS: ZhaiGua[] = ['坎宅', '震宅', '巽宅', '离宅'];
const WEST_GUAS: ZhaiGua[] = ['坤宅', '乾宅', '兑宅', '艮宅'];

function groupOf(minggua: number): MingGroup {
  return [1, 3, 4, 9].includes(minggua) ? 'east' : 'west';
}

// 8 宅 × 8 游年变卦表 (源自《八宅明镜》)
// key: 宅卦 (坐向), value: 8 个方位的吉凶分布
// 注: 宅卦名表示"坐山 + 立向", 例: 坎宅 = 坐北朝南
const ZHAI_YOUNIAN_TABLE: Record<ZhaiGua, Record<YouNian, Direction>> = {
  // 坎宅 (坐北朝南)
  '坎宅': {
    '生气': '东南', '延年': '南', '天医': '东', '伏位': '北',
    '祸害': '西', '六煞': '东北', '五鬼': '西南', '绝命': '西北',
  },
  // 离宅 (坐南朝北)
  '离宅': {
    '生气': '东', '延年': '北', '天医': '东南', '伏位': '南',
    '祸害': '西北', '六煞': '西', '五鬼': '东北', '绝命': '西南',
  },
  // 震宅 (坐东朝西)
  '震宅': {
    '生气': '南', '延年': '东南', '天医': '北', '伏位': '东',
    '祸害': '东北', '六煞': '西南', '五鬼': '西北', '绝命': '西',
  },
  // 巽宅 (坐东南朝西北)
  '巽宅': {
    '生气': '北', '延年': '东', '天医': '南', '伏位': '东南',
    '祸害': '西南', '六煞': '西北', '五鬼': '西', '绝命': '东北',
  },
  // 乾宅 (坐西北朝东南)
  '乾宅': {
    '生气': '西南', '延年': '东北', '天医': '西', '伏位': '西北',
    '祸害': '东南', '六煞': '北', '五鬼': '南', '绝命': '东',
  },
  // 坤宅 (坐西南朝东北)
  '坤宅': {
    '生气': '西北', '延年': '西', '天医': '东北', '伏位': '西南',
    '祸害': '东', '六煞': '南', '五鬼': '北', '绝命': '东南',
  },
  // 艮宅 (坐东北朝西南)
  '艮宅': {
    '生气': '西', '延年': '西南', '天医': '西北', '伏位': '东北',
    '祸害': '南', '六煞': '东', '五鬼': '东南', '绝命': '北',
  },
  // 兑宅 (坐西朝东)
  '兑宅': {
    '生气': '东北', '延年': '西北', '天医': '西南', '伏位': '西',
    '祸害': '北', '六煞': '东南', '五鬼': '东', '绝命': '南',
  },
};

// 当前九运 (2024-2043)
const CURRENT_YUN = { number: 9 as const, period: '九运 (2024-2043)' };

/** 命卦公式: 输入出生年+性别, 返回命卦数 (1-9, 不含 5 — 5 是中宫男用坤女用艮) */
export function calcMinggua(year: number, gender: 'male' | 'female'): MingguaNumber {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new Error('year must be an integer between 1900 and 2100');
  }

  const lastTwo = year % 100;
  const sum = reduceToOneDigit(lastTwo);

  let minggua: number;
  if (year >= 2000 && gender === 'male') {
    minggua = 9 - sum;
    if (minggua === 0) minggua = 9;
    if (minggua === 5) minggua = 2; // 男命 5 → 坤 (西四命)
  } else if (year >= 2000 && gender === 'female') {
    minggua = reduceToOneDigit(6 + sum);
    if (minggua === 5) minggua = 8; // 女命 5 → 艮 (西四命)
  } else if (gender === 'male') {
    minggua = 10 - sum;
    if (minggua === 10) minggua = 1;
    if (minggua === 5) minggua = 2; // 男命 5 → 坤 (西四命)
  } else {
    minggua = 5 + sum;
    if (minggua > 9) minggua -= 9;
    if (minggua === 5) minggua = 8; // 女命 5 → 艮 (西四命)
  }
  return minggua as MingguaNumber;
}

function reduceToOneDigit(value: number): number {
  let n = Math.abs(Math.trunc(value));
  while (n >= 10) {
    n = String(n).split('').reduce((sum, digit) => sum + Number(digit), 0);
  }
  return n;
}

/** 八宅明镜主入口 */
export function calcBazhai(input: BazhaiInput): BazhaiResult {
  const minggua = calcMinggua(input.year, input.gender);
  const mingguaName = MINGGUA_NAMES[minggua];
  const group = groupOf(minggua);
  const suitableHouseFacings = group === 'east' ? EAST_GUAS : WEST_GUAS;
  const unsuitableHouseFacings = group === 'east' ? WEST_GUAS : EAST_GUAS;

  // 给定一个示范宅卦 (推荐主卧放生气位)
  // 假设用户住在与自己命卦匹配的宅卦, 给出当前最适合的 4 吉位
  // 这里取同组第 1 个宅卦作为"假想居住环境"演示
  const demoZhai = suitableHouseFacings[0];
  const younian = ZHAI_YOUNIAN_TABLE[demoZhai];

  return {
    minggua,
    mingguaName,
    group,
    suitableHouseFacings,
    unsuitableHouseFacings,
    currentYun: CURRENT_YUN,
    younianTable: ZHAI_YOUNIAN_TABLE,
    fourJiFang: {
      生气: younian['生气'],
      延年: younian['延年'],
      天医: younian['天医'],
      伏位: younian['伏位'],
    },
    fourXiongFang: {
      祸害: younian['祸害'],
      六煞: younian['六煞'],
      五鬼: younian['五鬼'],
      绝命: younian['绝命'],
    },
  };
}

/** 工具函数: 给定一个命卦, 获取它在某个宅卦下的吉凶分布 */
export function getYounianForZhai(zhai: ZhaiGua): Record<YouNian, Direction> {
  return ZHAI_YOUNIAN_TABLE[zhai];
}

/** 工具函数: 判断某宅卦是否适合某命卦 */
export function isZhaiSuitable(minggua: number, zhai: ZhaiGua): boolean {
  const group = groupOf(minggua);
  return (group === 'east' ? EAST_GUAS : WEST_GUAS).includes(zhai);
}
