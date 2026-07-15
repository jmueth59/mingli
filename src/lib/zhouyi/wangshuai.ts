/**
 * 旺衰判断算法
 * 内联了 time-factor 的核心逻辑，避免模块解析问题
 */

export type FiveElement = '木' | '火' | '土' | '金' | '水';

const TIANGAN: Record<string, FiveElement> = {
  '甲': '木', '乙': '木',
  '丙': '火', '丁': '火',
  '戊': '土', '己': '土',
  '庚': '金', '辛': '金',
  '壬': '水', '癸': '水'
};

const DIZHI_HANCANG: Record<string, string[]> = {
  '子': ['癸'],
  '丑': ['己', '辛', '癸'],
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

const YUELING: Record<string, { coefficients: Record<FiveElement, number> }> = {
  '寅': { coefficients: { 木: 1.5, 火: 1.2, 土: 0.5, 金: 0.3, 水: 0.8 } },
  '卯': { coefficients: { 木: 1.5, 火: 1.2, 土: 0.5, 金: 0.3, 水: 0.8 } },
  '巳': { coefficients: { 木: 0.5, 火: 1.5, 土: 1.2, 金: 0.3, 水: 0.3 } },
  '午': { coefficients: { 木: 0.5, 火: 1.5, 土: 1.2, 金: 0.3, 水: 0.3 } },
  '申': { coefficients: { 木: 0.3, 火: 0.3, 土: 0.5, 金: 1.5, 水: 1.2 } },
  '酉': { coefficients: { 木: 0.3, 火: 0.3, 土: 0.5, 金: 1.5, 水: 1.2 } },
  '亥': { coefficients: { 木: 1.2, 火: 0.3, 土: 0.3, 金: 0.5, 水: 1.5 } },
  '子': { coefficients: { 木: 1.2, 火: 0.3, 土: 0.3, 金: 0.5, 水: 1.5 } },
  '辰': { coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } },
  '戌': { coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } },
  '丑': { coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } },
  '未': { coefficients: { 木: 0.5, 火: 0.8, 土: 1.5, 金: 1.2, 水: 0.5 } }
};

export interface BaZi {
  year: { gan: string; zhi: string };
  month: { gan: string; zhi: string };
  day: { gan: string; zhi: string };
  hour: { gan: string; zhi: string };
}

export interface WangShuaiResult {
  strength: Record<FiveElement, number>;
  dayLord: FiveElement;
  yongShen: FiveElement[];
  jiShen: FiveElement[];
  level: string;
  balance: string;
}

const DAY_LORD_MAP: Record<string, FiveElement> = {
  '甲': '木', '乙': '木',
  '丙': '火', '丁': '火',
  '戊': '土', '己': '土',
  '庚': '金', '辛': '金',
  '壬': '水', '癸': '水'
};

function calcColumnScore(gan: string, zhi: string): Record<FiveElement, number> {
  const scores: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const element = TIANGAN[gan];
  if (element) scores[element] += 1;
  const hancangs = DIZHI_HANCANG[zhi];
  if (hancangs) {
    for (const tg of hancangs) {
      const tgElement = TIANGAN[tg];
      if (tgElement) scores[tgElement] += 0.5;
    }
  }
  return scores;
}

function isSheng(a: FiveElement, b: FiveElement): boolean {
  const shengOrder: FiveElement[] = ['木', '火', '土', '金', '水'];
  return (shengOrder.indexOf(a) + 1) % 5 === shengOrder.indexOf(b);
}

function isKe(a: FiveElement, b: FiveElement): boolean {
  const keOrder: FiveElement[] = ['木', '土', '水', '火', '金'];
  return (keOrder.indexOf(a) + 1) % 5 === keOrder.indexOf(b);
}

export function analyzeWangShuai(bazi: BaZi): WangShuaiResult {
  const yearScores = calcColumnScore(bazi.year.gan, bazi.year.zhi);
  const monthScores = calcColumnScore(bazi.month.gan, bazi.month.zhi);
  const dayScores = calcColumnScore(bazi.day.gan, bazi.day.zhi);
  const hourScores = calcColumnScore(bazi.hour.gan, bazi.hour.zhi);

  const totalScores: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const el of ['木', '火', '土', '金', '水'] as FiveElement[]) {
    totalScores[el] = yearScores[el] + monthScores[el] + dayScores[el] + hourScores[el];
  }

  const yueling = YUELING[bazi.month.zhi];
  if (yueling) {
    for (const el of ['木', '火', '土', '金', '水'] as FiveElement[]) {
      totalScores[el] *= yueling.coefficients[el] || 1;
    }
  }

  const dayLord = DAY_LORD_MAP[bazi.day.gan];
  if (!dayLord) throw new Error(`无法识别的日干: ${bazi.day.gan}`);

  const monthElement = yueling ? (YUELING[bazi.month.zhi] ? Object.keys(YUELING[bazi.month.zhi].coefficients)[0] as FiveElement : undefined) : undefined;

  let dayLordCoef = 1.0;
  if (monthElement === dayLord) dayLordCoef = 1.5;
  else if (isSheng(monthElement!, dayLord)) dayLordCoef = 1.2;
  else if (isKe(monthElement!, dayLord)) dayLordCoef = 0.7;
  else if (isSheng(dayLord, monthElement!)) dayLordCoef = 0.5;
  else if (isKe(dayLord, monthElement!)) dayLordCoef = 0.3;

  totalScores[dayLord] *= dayLordCoef;

  const sorted = Object.entries(totalScores)
    .map(([el, score]) => ({ element: el as FiveElement, score }))
    .sort((a, b) => b.score - a.score);

  const avgScore = Object.values(totalScores).reduce((a, b) => a + b, 0) / 5;
  const yongShen: FiveElement[] = [];
  const jiShen: FiveElement[] = [];

  for (const item of sorted) {
    if (item.score < avgScore * 0.8) yongShen.push(item.element);
    if (item.score > avgScore * 1.3) jiShen.push(item.element);
  }

  const dayLordScore = totalScores[dayLord];
  let level: string;
  if (dayLordScore >= avgScore * 2) level = '旺';
  else if (dayLordScore >= avgScore * 1.4) level = '偏旺';
  else if (dayLordScore >= avgScore * 0.7) level = '中和';
  else if (dayLordScore >= avgScore * 0.4) level = '偏弱';
  else level = '弱';

  const strongest = sorted[0].element;
  const weakest = sorted[sorted.length - 1].element;
  const balance = `${strongest}偏旺，${weakest}偏弱`;

  return { strength: totalScores, dayLord, yongShen, jiShen, level, balance };
}

export function formatWangShuaiResult(result: WangShuaiResult): string {
  let output = '=== 旺衰分析结果 ===\n';
  output += `日主: ${result.dayLord}\n`;
  output += `命局: ${result.level}\n`;
  output += `平衡: ${result.balance}\n\n`;
  output += '五行强度:\n';
  for (const [el, score] of Object.entries(result.strength)) {
    output += `  ${el}: ${score.toFixed(2)}\n`;
  }
  output += `\n用神: ${result.yongShen.join('、') || '无'}\n`;
  output += `忌神: ${result.jiShen.join('、') || '无'}\n`;
  return output;
}
