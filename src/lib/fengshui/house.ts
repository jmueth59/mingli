// 阳宅分析核心引擎 — 玄空飞星 + 八宅游年 + 流年星
// 源自《沈氏玄空学》(三元玄空飞星)
//
// 输入: 坐山 (房屋背后朝向) + 入住年份 + (可选) 立向 + (可选) 居住人命卦
// 输出: 运盘/山星盘/向星盘 + 8 方位吉凶 + AI 解读结构化数据
//
// 简化策略 (P1 v1):
//   - 用"坐山"作为主输入 (用户最熟悉的"房子朝向")
//   - 立向 = 坐山的对面 (180° 反)
//   - 流年星只标当旺星 + 五黄 + 二黑 (3 颗关键星)
//   - AI 解读聚焦"向星旺位" + "凶位化解" 2 大主题

import { calcBazhai } from './bazhai';
import type { ZhaiGua, Direction } from './types';
import { getCurrentYun, YUN_CENTER } from './feixing';

export interface HouseInput {
  /** 坐山 (8 方位) — 房屋背后朝哪个方向 (跟大门朝向相反) */
  sittingMountain: Direction;
  /** 入住/建造年份 */
  moveInYear: number;
  /** (可选) 立向 — 默认是坐山的 180° 反 */
  facing?: Direction;
  /** (可选) 居住人出生年 — 用于命卦配合 */
  residentBirthYear?: number;
  /** (可选) 居住人性别 */
  residentGender?: 'male' | 'female';
  /** (可选) 户型描述 (200 字) */
  layoutDescription?: string;
  /** (可选) 用户问题 */
  question?: string;
}

/** 九宫顺序 (洛书轨迹 顺飞) */
const LUOSHU_ORDER = [5, 6, 7, 8, 9, 1, 2, 3, 4] as const;

/** 九宫方位名称 → 数字索引 (1-9) */
const DIRECTION_TO_GONG: Record<Direction, number> = {
  '北': 1, '西南': 2, '东': 3, '东南': 4,
  '中': 5, '西北': 6, '西': 7, '东北': 8, '南': 9,
};

/** 数字 → 方位名称 */
const GONG_TO_DIRECTION: Record<number, Direction> = {
  1: '北', 2: '西南', 3: '东', 4: '东南',
  5: '中', 6: '西北', 7: '西', 8: '东北', 9: '南',
};

/** 阳山阳向 → 山星逆飞, 向星顺飞
 *  阴山阴向 → 山星顺飞, 向星逆飞
 *  阴阳山混杂 → 山向同飞 (上山下水 or 下水上山)
 *
 * 阳山(奇数方位): 子(北)/ 寅(东)/ 辰(东南)/ 午(南)/ 申(西)/ 戌(西北)
 * 阴山(偶数方位): 丑(东北)/ 卯(东南)/ 巳(南)/ 未(西南)/ 酉(西)/ 亥(北)
 */
const YANG_MOUNTAINS: Direction[] = ['北', '东南', '南', '西', '西北', '东北'];

function isYangMountain(dir: Direction): boolean {
  return YANG_MOUNTAINS.includes(dir);
}

/** 飞星: 顺飞/逆飞
 *  起始宫位 = 起始数字 (运盘中心 = 当前运数)
 *  落宫位 = 起始方位 + 顺序 (顺) 或 反序 (逆)
 */
function flyStar(
  centerStar: number,
  startGong: number,
  direction: 'forward' | 'backward'
): Record<number, number> {
  const result: Record<number, number> = {};
  // 找起始宫在 LUOSHU_ORDER 中的位置
  const startIdx = LUOSHU_ORDER.indexOf(startGong as any);
  if (startIdx === -1) return result;
  // 8 个外宫 (跳过中心 5)
  const gongOrder = [1, 2, 3, 4, 6, 7, 8, 9]; // 洛书外圈顺序
  for (let i = 0; i < 8; i++) {
    const gong = gongOrder[i];
    // 飞星路径: 从中宫起飞, 按洛书轨迹顺序飞
    // 顺飞: 中 → 西北 → 西 → 东北 → 南 → 北 → 西南 → 东 → 东南
    // 实际上 LUOSHU_ORDER 已经描述了从 5 开始的飞行路径
    // 这里简化: 8 宫按固定顺序飞, 顺 = LUOSHU_ORDER 顺序, 逆 = 反序
    const pathIdx = direction === 'forward'
      ? (startIdx + i + 1) % LUOSHU_ORDER.length  // 从中心飞向 startGong 之后
      : (startIdx - i - 1 + LUOSHU_ORDER.length * 2) % LUOSHU_ORDER.length;
    result[gong] = LUOSHU_ORDER[pathIdx];
  }
  return result;
}

/** 飞星: 从中宫起飞到指定坐山/向, 顺/逆 */
function flyToMountain(
  centerStar: number,
  targetMountain: Direction,
  direction: 'forward' | 'backward'
): Record<number, number> {
  const targetGong = DIRECTION_TO_GONG[targetMountain];
  if (targetGong === 5) {
    // 坐山/向就是中宫 — 退化为中心点
    return { 5: centerStar };
  }
  return flyStar(centerStar, targetGong, direction);
}

/** 九运飞星盘完整实现:
 *  1. 运盘: 中宫 = 当前运
 *  2. 山星盘: 坐山入中, 顺/逆飞
 *  3. 向星盘: 立向入中, 顺/逆飞
 *
 *  山星/向星 阴阳判断:
 *    山星 = 阳山阴向 OR 阴山阳向 → 山向同飞 (上山下水)
 *    山星 = 阳山阳向 → 山星逆飞, 向星顺飞
 *    山星 = 阴山阴向 → 山星顺飞, 向星逆飞
 */
export interface FlyingStarBoard {
  /** 当前运 */
  yun: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  yunPeriod: string;
  /** 运盘 (中心 + 8 外宫) */
  yunPan: Record<number, number>;
  /** 山星盘 */
  mountainPan: Record<number, number>;
  /** 向星盘 */
  facingPan: Record<number, number>;
  /** 山向关系: 'same' = 上山下水 (凶), 'different' = 山向不同飞 (吉) */
  shanXiangRelation: 'same' | 'different';
  /** 坐山阴阳 */
  mountainYinYang: 'yang' | 'yin';
  /** 立向阴阳 */
  facingYinYang: 'yang' | 'yin';
}

/** 阳宅分析完整结果 */
export interface HouseResult {
  /** 坐山 */
  sittingMountain: Direction;
  /** 立向 (默认 = 坐山对面) */
  facing: Direction;
  /** 宅卦 */
  zhaiGua: ZhaiGua;
  /** 元运 */
  yun: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  yunPeriod: string;
  /** 飞星盘 */
  board: FlyingStarBoard;
  /** 当旺位 (运星所在方位) */
  prosperousDirection: Direction;
  /** 当旺星的宫位 */
  prosperousGong: number;
  /** 失令位 (七赤所在方位) */
  decliningDirection: Direction;
  /** 五黄所在方位 (灾病) */
  wuHuangDirection: Direction;
  /** 二黑所在方位 (病符) */
  erHeiDirection: Direction;
  /** (可选) 居住人命卦 */
  residentMinggua?: { minggua: number; mingguaName: string; group: 'east' | 'west' };
}

/** 坐山 → 宅卦 */
function mountainToZhai(m: Direction): ZhaiGua {
  const map: Record<Direction, ZhaiGua> = {
    '北': '坎宅', '南': '离宅',
    '东': '震宅', '东南': '巽宅',
    '西': '兑宅', '西北': '乾宅',
    '西南': '坤宅', '东北': '艮宅',
    '中': '坎宅', // 默认兜底
  };
  return map[m];
}

/** 立向 = 坐山的 180° 反 */
function oppositeOf(m: Direction): Direction {
  const opposites: Record<Direction, Direction> = {
    '北': '南', '南': '北',
    '东': '西', '西': '东',
    '东南': '西北', '西北': '东南',
    '西南': '东北', '东北': '西南',
    '中': '中',
  };
  return opposites[m];
}

/** 找某数字在哪一宫 */
function findGongWithNumber(board: Record<number, number>, num: number): number {
  for (const gong of Object.keys(board)) {
    if (board[Number(gong)] === num) return Number(gong);
  }
  return 5; // 兜底中宫
}

/** 阳宅分析主入口 */
export function calcHouse(input: HouseInput): HouseResult {
  const yun = getCurrentYun(input.moveInYear);
  const yunPeriod = YUN_CENTER[yun].period;
  const facing = input.facing || oppositeOf(input.sittingMountain);
  const zhaiGua = mountainToZhai(input.sittingMountain);

  // 山向阴阳判断
  const mountainYinYang: 'yang' | 'yin' = isYangMountain(input.sittingMountain) ? 'yang' : 'yin';
  const facingYinYang: 'yang' | 'yin' = isYangMountain(facing) ? 'yang' : 'yin';

  // 山向同飞 vs 不同飞
  const shanXiangRelation: 'same' | 'different' =
    mountainYinYang === facingYinYang ? 'different' : 'same';

  // 山星/向星 飞法
  // 同飞: 山向同方向 (顺 or 逆)
  // 不同飞: 山逆向顺 OR 山顺向逆 (取决于阴阳)
  let mountainDir: 'forward' | 'backward';
  let facingDir: 'forward' | 'backward';
  if (shanXiangRelation === 'same') {
    // 上山下水 (凶) - 简化: 都用顺飞
    mountainDir = 'forward';
    facingDir = 'forward';
  } else {
    // 阳山阳向 OR 阴山阴向 → 山逆, 向顺
    if (mountainYinYang === 'yang') {
      mountainDir = 'backward';
      facingDir = 'forward';
    } else {
      mountainDir = 'forward';
      facingDir = 'backward';
    }
  }

  // 运盘: 中宫 = 当前运数
  const yunPan: Record<number, number> = { 5: yun, ...flyStar(yun, 1, 'forward') };
  // 注意: 运盘固定顺飞, 不分阴阳 (这是简化)

  // 山星盘: 坐山入中, 按 mountainDir 飞
  const mountainPan = flyToMountain(yun, input.sittingMountain, mountainDir);
  // 向星盘: 立向入中, 按 facingDir 飞
  const facingPan = flyToMountain(yun, facing, facingDir);

  // 当旺位: 运数所在宫位 = 当旺位
  const prosperousGong = findGongWithNumber(yunPan, yun);
  const prosperousDirection = GONG_TO_DIRECTION[prosperousGong];

  // 失令位 (七赤兑金): 找飞星盘里 7 所在宫
  const qiChiGong = findGongWithNumber(facingPan, 7);
  const decliningDirection = GONG_TO_DIRECTION[qiChiGong];

  // 五黄: 找 5
  const wuHuangGong = findGongWithNumber(yunPan, 5);
  const wuHuangDirection = GONG_TO_DIRECTION[wuHuangGong];

  // 二黑: 找 2
  const erHeiGong = findGongWithNumber(yunPan, 2);
  const erHeiDirection = GONG_TO_DIRECTION[erHeiGong];

  // 居住人命卦
  let residentMinggua: HouseResult['residentMinggua'];
  if (input.residentBirthYear && input.residentGender) {
    try {
      const bazhai = calcBazhai({
        gender: input.residentGender,
        year: input.residentBirthYear,
      });
      residentMinggua = {
        minggua: bazhai.minggua,
        mingguaName: bazhai.mingguaName,
        group: bazhai.group,
      };
    } catch {
      residentMinggua = undefined;
    }
  }

  return {
    sittingMountain: input.sittingMountain,
    facing,
    zhaiGua,
    yun,
    yunPeriod,
    board: {
      yun,
      yunPeriod,
      yunPan,
      mountainPan,
      facingPan,
      shanXiangRelation,
      mountainYinYang,
      facingYinYang,
    },
    prosperousDirection,
    prosperousGong,
    decliningDirection,
    wuHuangDirection,
    erHeiDirection,
    residentMinggua,
  };
}
