/**
 * 时间因素算法
 * 输入：年月干支 → 五行强度
 * 简化版：固定权重，不考虑闰月/节气精确边界
 */

export type FiveElement = '木' | '火' | '土' | '金' | '水';

// 天干 → 五行
export const TIANGAN: Record<string, FiveElement> = {
  '甲': '木', '乙': '木',
  '丙': '火', '丁': '火',
  '戊': '土', '己': '土',
  '庚': '金', '辛': '金',
  '壬': '水', '癸': '水'
};

// 地支 → 含藏天干（用于计算五行强度）
export const DIZHI_HANCANG: Record<string, string[]> = {
  '子': ['癸'],
  '丑': ['己', '癸', '辛'],
  '寅': ['甲', '丙', '戊'],
  '卯': ['乙'],
  '辰': ['戊', '乙', '癸'],
  '巳': ['丙', '庚', '戊'],
  '午': ['丁', '己'],
  '未': ['己', '丁', '乙'],
  '申': ['庚', '壬', '戊'],
  '酉': ['辛'],
  '戌': ['戊', '辛', '丁'],
  '亥': ['壬', '甲']
};

// 月令地支 → 季节旺相（五行强度系数）
export const YUELING: Record<string, { element: FiveElement; coefficients: Record<FiveElement, number> }> = {
  '寅': { element: '木', coefficients: { 木: 1.5, 火: 1.2, 土: 0.5, 金: 0.3, 水: 0.8 } },
  '卯': { element: '木', coefficients: { 木: 1.5, 火: 1.2, 土: 0.5, 金: 0.3, 水: 0.8 } },
  '巳': { element: '火', coefficients: { 木: 0.5, 火: 1.5, 土: 1.2, 金: 0.3, 水: 0.3 } },
  '午': { element: '火', coefficients: { 木: 0.5, 火: 1.5, 土: 1.2, 金: 0.3, 水: 0.3 } },
  '申': { element: '金', coefficients: { 木: 0.3, 火: 0.3, 土: 0.5, 金: 1.5, 水: 1.2 } },
  '酉': { element: '金', coefficients: { 木: 0.3, 火: 0.3, 土: 0.5, 金: 1.5, 水: 1.2 } },
  '亥': { element: '水', coefficients: { 木: 1.2, 火: 0.3, 土: 0.3, 金: 0.5, 水: 1.5 } },
  '子': { element: '水', coefficients: { 木: 1.2, 火: 0.3, 土: 0.3, 金: 0.5, 水: 1.5 } },
  '辰': { element: '土', coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } },
  '戌': { element: '土', coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } },
  '丑': { element: '土', coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } },
  '未': { element: '土', coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } }
};

// 时间权重（简化版固定权重）
export const TIME_WEIGHTS = {
  year: 0.2,
  month: 0.35,
  day: 0.3,
  hour: 0.15
};

/**
 * 计算五行强度分数
 * @param ganzhiObject 包含 year/month/day/hour 干支的对象
 * @returns 各五行强度分数
 */
export function calculateFiveElementStrength(ganzhiObject: {
  year: { gan: string; zhi: string };
  month: { gan: string; zhi: string };
  day: { gan: string; zhi: string };
  hour: { gan: string; zhi: string };
}): Record<FiveElement, number> {
  const scores: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const { year, month, day, hour } = ganzhiObject;

  // 1. 天干基础分（每个天干 +1 到其所属五行）
  for (const [tiangan, element] of Object.entries(TIANGAN)) {
    if (year.gan === tiangan) scores[element] += 1 * TIME_WEIGHTS.year;
    if (month.gan === tiangan) scores[element] += 1 * TIME_WEIGHTS.month;
    if (day.gan === tiangan) scores[element] += 1 * TIME_WEIGHTS.day;
    if (hour.gan === tiangan) scores[element] += 1 * TIME_WEIGHTS.hour;
  }

  // 2. 地支含藏天干（每个含藏天干 +0.5）
  for (const [dizhi, hancangs] of Object.entries(DIZHI_HANCANG)) {
    const weight = dizhi === month.zhi ? TIME_WEIGHTS.month : TIME_WEIGHTS.year;
    if (year.zhi === dizhi) {
      for (const tg of hancangs) {
        scores[TIANGAN[tg]] += 0.5 * TIME_WEIGHTS.year;
      }
    }
    if (day.zhi === dizhi) {
      for (const tg of hancangs) {
        scores[TIANGAN[tg]] += 0.5 * TIME_WEIGHTS.day;
      }
    }
  }

  // 3. 月令系数（月份地支对全局五行的影响）
  const yueling = YUELING[month.zhi];
  if (yueling) {
    for (const [element, coef] of Object.entries(yueling.coefficients)) {
      scores[element as FiveElement] *= coef;
    }
  }

  return scores;
}

/**
 * 获取当前时间的干支（简化版，只考虑年/月/日）
 * @param date Date 对象
 * @returns 干支对象
 */
export function getCurrentGanZhi(date: Date = new Date()): {
  year: { gan: string; zhi: string };
  month: { gan: string; zhi: string };
  day: { gan: string; zhi: string };
  hour: { gan: string; zhi: string };
} {
  // 简化实现：使用固定映射
  // 完整实现需要查表或调用历法库
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();

  // 年干支简化计算（以1984年为甲子年基准）
  const baseYear = 1984;
  const yearOffset = year - baseYear;
  const ganIndex = ((yearOffset % 10) + 10) % 10;
  const zhiIndex = ((yearOffset % 12) + 12) % 12;

  const tianganArr = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const dizhiArr = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

  return {
    year: { gan: tianganArr[ganIndex], zhi: dizhiArr[(zhiIndex + 1) % 12] },
    month: { gan: '甲', zhi: '寅' },  // 简化：需要根据节气计算
    day: { gan: '甲', zhi: '子' },     // 简化：需要查日干支表
    hour: { gan: tianganArr[(hour + 1) % 10], zhi: dizhiArr[Math.floor(hour / 2) % 12] }
  };
}

/**
 * 计算某日期的五行强度
 * @param date Date 对象
 * @returns 五行强度分数
 */
export function calculateStrengthForDate(date: Date = new Date()): Record<FiveElement, number> {
  const ganzhi = getCurrentGanZhi(date);
  return calculateFiveElementStrength(ganzhi);
}

/**
 * 获取季节描述
 */
export function getSeasonDescription(scores: Record<FiveElement, number>): string {
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const strongest = sorted[0];
  return `五行最强: ${strongest[0]} (${strongest[1].toFixed(2)})`;
}