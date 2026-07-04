// 周公解梦 — 关键词 + 传统解读
// 真 AI 时由 prompt 接引,本地 mock 用关键词匹配

export interface DreamEntry {
  keywords: string[];        // 关键词 (中文)
  category: '吉' | '凶' | '中';
  meaning: string;            // 传统解读
  modern: string;             // 现代解读
}

export const DREAM_LIST: DreamEntry[] = [
  { keywords: ['蛇', '蟒蛇', '青蛇'], category: '吉', meaning: '梦见蛇,主百事顺遂,财运亨通。古人云:梦蛇者,主得贵子。', modern: '近期可能有意外收获,适合做新尝试。' },
  { keywords: ['龙', '金龙', '飞龙'], category: '吉', meaning: '梦见龙,主大贵至,事业飞黄腾达。', modern: '你可能即将进入人生上升期,大胆抓住机会。' },
  { keywords: ['掉牙', '牙齿掉落', '掉门牙'], category: '中', meaning: '梦见掉牙,传统多解作家事牵挂或对亲缘关系的担心。', modern: '更适合理解为失控感、关系牵挂或近期压力的象征,不作健康预言。' },
  { keywords: ['水', '洪水', '大海'], category: '中', meaning: '梦见大水,主财运将至,但需谨慎。', modern: '近期情绪波动大,留心冲动决策。' },
  { keywords: ['火', '火灾', '大火'], category: '中', meaning: '梦见火,主心绪烦乱,需静心。', modern: '压力在累积,找时间休息和倾诉。' },
  { keywords: ['钱', '捡钱', '金钱'], category: '吉', meaning: '梦见得钱,主近期进财。', modern: '可能有意外收入或报销到账。' },
  { keywords: ['死', '死人', '去世'], category: '吉', meaning: '梦见死人,主有喜事至。古人云:死人出官,生人得财。', modern: '暗示某段关系或阶段的结束,新机会即将出现。' },
  { keywords: ['飞', '飞翔', '飞天'], category: '吉', meaning: '梦见飞,主志向得展,事业上升。', modern: '内心渴望突破,可能马上有好事。' },
  { keywords: ['考试', '高考', '迟到'], category: '中', meaning: '梦见考试或迟到,主近期压力较大,源于自我要求高。', modern: '提示你当前有 deadline 焦虑,合理规划。' },
  { keywords: ['蛇咬', '被蛇咬'], category: '凶', meaning: '梦见被蛇咬,传统多解作受扰、口舌或边界被侵犯。', modern: '留意近期的人际边界和压力来源,重要决定先放慢半拍。' },
  { keywords: ['失火', '家中失火', '楼起火'], category: '凶', meaning: '梦见失火,传统多解作心火扰动、家宅不宁。', modern: '更像压力、愤怒或安全感下降的象征,现实层面可顺手检查用火用电。' },
  { keywords: ['猫', '黑猫', '白猫'], category: '中', meaning: '梦见猫,主近期有口舌是非。古人云:梦猫者,主忧疑事。', modern: '可能有误会需要解释清楚。' },
  { keywords: ['狗', '黑狗', '狗叫'], category: '吉', meaning: '梦见狗,主朋友相助,事业有贵人。', modern: '近期会有朋友提供帮助,留意身边。' },
  { keywords: ['鬼', '鬼魂', '灵异'], category: '凶', meaning: '梦见鬼,主近期压力过大,心神不宁。', modern: '睡眠质量差,建议运动或冥想。' },
  { keywords: ['怀孕', '生宝宝', '生孩子'], category: '吉', meaning: '梦见生子,主有新项目启动或新阶段开始。', modern: '可能正在创造新东西(工作/生活),祝福。' },
  { keywords: ['结婚', '婚礼', '嫁娶'], category: '吉', meaning: '梦见婚礼,主近期有人生大事。', modern: '暗示你想跟某件事/人/阶段"确定关系"。' },
  { keywords: ['鱼', '抓鱼', '大鱼'], category: '吉', meaning: '梦见鱼,主近期有喜事。', modern: '可能有新机会或新朋友出现。' },
  { keywords: ['鸟', '飞鸟', '鹰'], category: '吉', meaning: '梦见飞鸟,主志向高远,事业有成。', modern: '近期会有好消息,保持开放心态。' },
  { keywords: ['车', '开车', '车祸'], category: '中', meaning: '梦见开车,主对生活方向的掌控感。车祸=失控担忧。', modern: '近期对某件事感到失控,需要慢下来重新规划。' },
  { keywords: ['裸体', '没穿衣服'], category: '中', meaning: '梦见裸体,主近期担心被看穿或暴露。', modern: '提示你某个"秘密"在消耗心理能量。' },
  { keywords: ['掉牙但没血', '牙齿脱落'], category: '中', meaning: '民间说"掉牙主丧亲",但心理学认为=焦虑/失去控制感。', modern: '你可能正在担心某件失去的事或即将发生的变化。' },
  { keywords: ['佛', '菩萨', '观音'], category: '吉', meaning: '梦见神佛,主近期有贵人指点,事业顺遂。', modern: '内心正在寻求指引,信任你的直觉。' },
  { keywords: ['棺材', '出殡', '白事'], category: '吉', meaning: '梦见棺材,主近期进财。古人云:梦见棺,主得官得财。', modern: '象征某段关系或问题的"结束",新机会将至。' },
];

export function findDreamEntry(text: string): DreamEntry | null {
  const matches = DREAM_LIST
    .map((entry, index) => {
      const matchedKeywords = entry.keywords.filter((keyword) => text.includes(keyword));
      const longestKeywordLength = Math.max(0, ...matchedKeywords.map((keyword) => keyword.length));
      return { entry, index, longestKeywordLength };
    })
    .filter((item) => item.longestKeywordLength > 0)
    .sort((a, b) => b.longestKeywordLength - a.longestKeywordLength || a.index - b.index);

  return matches[0]?.entry || null;
}
