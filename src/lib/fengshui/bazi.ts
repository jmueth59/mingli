// 八字配合风水 — 用神 → 方位 / 颜色 / 材质 映射
// 源自传统命理: 用神所喜之五行, 与方位/颜色/材质对应
//
// 复用 mingli 已有 calcBazi() (Day 4 写), 不算新术数
// v1 简化: 直接把 useGod 解析为五行, 查映射表

import { calcBazi } from '@/lib/bazi/bazi';
import type { Gender } from './types';

/** 五行元素 */
export type WuXing = '木' | '火' | '土' | '金' | '水';

/** 方位映射 (五行 → 主方位 + 次方位) */
const WUXING_TO_DIRECTION: Record<WuXing, { primary: string; secondary: string[]; avoided: string[] }> = {
  木: {
    primary: '东',
    secondary: ['东南', '东北'],
    avoided: ['西', '西北'],
  },
  火: {
    primary: '南',
    secondary: ['东南', '西南'],
    avoided: ['北', '东北'],
  },
  土: {
    primary: '中央',
    secondary: ['西南', '东北'],
    avoided: ['东', '西'],  // 木克土, 金泄土
  },
  金: {
    primary: '西',
    secondary: ['西北', '西南'],
    avoided: ['南', '东南'],  // 火克金
  },
  水: {
    primary: '北',
    secondary: ['东北', '西北'],
    avoided: ['南', '西南'],  // 火克水, 土克水
  },
};

/** 五行 → 颜色 + 材质 */
const WUXING_TO_STYLE: Record<WuXing, { colors: string[]; materials: string[]; decor: string[] }> = {
  木: {
    colors: ['绿色', '青色', '翠色', '浅蓝'],
    materials: ['木材', '竹子', '藤编', '纸'],
    decor: ['绿植', '木雕', '书架', '钢琴'],
  },
  火: {
    colors: ['红色', '橙色', '紫色', '粉色'],
    materials: ['灯光', '蜡烛', '电器', '布料'],
    decor: ['壁炉', '红木家具', '暖色调灯', '装饰画'],
  },
  土: {
    colors: ['黄色', '棕色', '咖啡色', '土黄'],
    materials: ['陶瓷', '紫砂', '石材', '泥土'],
    decor: ['陶瓷摆件', '山石盆景', '黄水晶', '玉器'],
  },
  金: {
    colors: ['白色', '银色', '金色', '灰色'],
    materials: ['金属', '水晶', '玻璃', '不锈钢'],
    decor: ['金属摆件', '钢制家具', '白色装饰', '钢琴'],
  },
  水: {
    colors: ['黑色', '深蓝', '灰色', '白色'],
    materials: ['玻璃', '水晶', '镜子', '塑料'],
    decor: ['鱼缸', '水景', '深色窗帘', '金属喷泉'],
  },
};

/** 把用神字符串解析为五行 */
function parseWuXing(s: string): WuXing | null {
  const t = s.trim();
  if (t.includes('木')) return '木';
  if (t.includes('火')) return '火';
  if (t.includes('土')) return '土';
  if (t.includes('金')) return '金';
  if (t.includes('水')) return '水';
  return null;
}

export interface BaziFengshuiInput {
  /** 性别 */
  gender: Gender;
  /** 公历生日 */
  year: number;
  month: number;
  day: number;
  /** 时辰支 0-11 */
  hour: number;
  /** (可选) 具体问题 */
  question?: string;
}

export interface BaziFengshuiResult {
  /** 八字摘要 */
  bazi: {
    dayMaster: string;
    dayMasterElement: WuXing;
    strongWeak: '旺' | '弱' | '中和';
    useGod: string;
    likeGod?: string;
    avoidGod?: string;
  };
  /** 用神对应五行 */
  primaryElement: WuXing;
  /** 喜神对应五行 (可能跟用神同) */
  secondaryElement: WuXing | null;
  /** 忌神对应五行 */
  avoidedElement: WuXing | null;
  /** 方位建议 */
  directions: {
    primary: string;          // 用神主方位
    secondary: string[];       // 用神次方位 (东四命 / 西四命)
    bedroom: string;           // 主卧朝向建议
    study: string;             // 书房/办公朝向
    mainDoor: string;          // 大门朝向 (喜神方)
    avoided: string[];         // 忌神方位 (避开)
  };
  /** 颜色建议 */
  colors: {
    lucky: string[];
    neutral: string[];
    avoid: string[];
  };
  /** 材质建议 */
  materials: {
    lucky: string[];
    decor: string[];
  };
  /** 当前九运 */
  currentYun: { number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9; period: string };
}

/** 八字配合风水 主入口 */
export function calcBaziFengshui(input: BaziFengshuiInput): BaziFengshuiResult {
  const bazi = calcBazi(input.year, input.month, input.day, input.hour, 0, input.gender, 'branchIndex');

  // 解析用神 / 喜神 / 忌神 → 五行
  const primaryElement = parseWuXing(bazi.useGod) || bazi.dayMasterElement;
  const secondaryElement = bazi.likeGod ? parseWuXing(bazi.likeGod) : null;
  const avoidedElement = bazi.avoidGod ? parseWuXing(bazi.avoidGod) : null;

  const primaryDir = WUXING_TO_DIRECTION[primaryElement];
  const avoidedDir = avoidedElement ? WUXING_TO_DIRECTION[avoidedElement] : null;

  // 大门 = 用神主方位 (利纳气)
  // 主卧 = 喜神主方位 (利感情健康)
  // 书房 = 用神主方位 (利事业)
  const colors = WUXING_TO_STYLE[primaryElement];
  const avoidedColors = avoidedElement ? WUXING_TO_STYLE[avoidedElement].colors : [];

  return {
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
    avoidedElement,
    directions: {
      primary: primaryDir.primary,
      secondary: primaryDir.secondary,
      bedroom: primaryDir.primary,        // 主卧放用神方
      study: primaryDir.primary,          // 书房/办公放用神方
      mainDoor: secondaryElement
        ? WUXING_TO_DIRECTION[secondaryElement].primary
        : primaryDir.primary,            // 大门开喜神方
      avoided: avoidedDir ? [avoidedDir.primary, ...avoidedDir.secondary] : primaryDir.avoided,
    },
    colors: {
      lucky: colors.colors,
      neutral: ['白色', '米色', '灰色'],
      avoid: avoidedColors,
    },
    materials: {
      lucky: colors.materials,
      decor: colors.decor,
    },
    currentYun: { number: 9, period: '九运 (2024-2043)' },  // 当前硬编码 (Day 13 已算)
  };
}
