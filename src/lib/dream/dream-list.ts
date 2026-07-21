// mingli 自编文化梦境意象库。内容用于整理梦境线索，不对应特定古籍版本。

export const DREAM_LIBRARY_VERSION = 'mingli-cultural-dream-v2';

export interface DreamEntry {
  id: string;
  keywords: string[];
  keywordsEn: string[];
  label: string;
  labelEn: string;
  culturalNote: string;
  reflectionPrompts: string[];
}

export interface DreamMatch {
  entry: DreamEntry;
  matchedKeywords: string[];
}

export const DREAM_LIST: DreamEntry[] = [
  {
    id: 'snake', keywords: ['蟒蛇', '青蛇', '毒蛇', '一条蛇', '有条蛇', '梦见蛇', '看到蛇', '被蛇追'], keywordsEn: ['snake', 'snakes', 'serpent', 'python'], label: '蛇', labelEn: 'Snake',
    culturalNote: '在常见民俗意象中，蛇常被联系到警觉、变化与未知事物；不同地区的说法差异很大，不能据此预测吉凶。',
    reflectionPrompts: ['梦里的蛇令你害怕、好奇，还是保持距离？', '最近是否有一件变化中的事让你既警觉又想靠近？'],
  },
  {
    id: 'snake-bite', keywords: ['被蛇咬', '蛇咬'], keywordsEn: ['snake bite', 'snake bit me', 'bitten by a snake'], label: '被蛇咬', labelEn: 'Snake bite',
    culturalNote: '咬伤画面可作为威胁、边界或突发刺激的文化联想，但不代表现实中的伤害将会发生。',
    reflectionPrompts: ['梦中被咬前，你是否已经察觉危险？', '现实中是否有需要明确表达边界的关系或任务？'],
  },
  {
    id: 'dragon', keywords: ['金龙', '飞龙', '巨龙', '神龙', '一条龙', '有条龙', '梦见龙', '看到龙'], keywordsEn: ['dragon', 'dragons'], label: '龙', labelEn: 'Dragon',
    culturalNote: '龙在中国文化中常象征力量、秩序与宏大愿望；梦中出现龙不等于身份、事业或财富会发生确定变化。',
    reflectionPrompts: ['你在梦中仰望、追随还是驾驭龙？', '最近是否承担了超出以往规模的目标或期待？'],
  },
  {
    id: 'teeth', keywords: ['掉牙但没血', '牙齿掉落', '牙齿脱落', '掉门牙', '掉牙'], keywordsEn: ['losing teeth', 'lost a tooth', 'teeth falling out', 'tooth fell out'], label: '牙齿脱落', labelEn: 'Losing teeth',
    culturalNote: '掉牙梦在各地民俗中解释不一，不应与亲人祸福或身体疾病直接关联；更适合从失控、形象或表达压力等方向自我核对。',
    reflectionPrompts: ['梦里最强烈的是疼痛、尴尬，还是无法控制？', '最近是否担心自己的表达、形象或掌控感受影响？'],
  },
  {
    id: 'water', keywords: ['洪水', '大海', '海水', '河水', '湖水', '涨水', '水里', '水中', '水面'], keywordsEn: ['flood', 'ocean', 'sea', 'underwater', 'deep water'], label: '水', labelEn: 'Water',
    culturalNote: '水常被用来联想流动、情绪与环境变化；水势、清浊和你在其中的位置，比单一的“见水”更值得留意。',
    reflectionPrompts: ['水是平静、浑浊还是失控？', '你在梦中能自由行动，还是被环境推动？'],
  },
  {
    id: 'fire', keywords: ['大火', '火灾', '失火', '起火', '着火', '火焰', '燃烧'], keywordsEn: ['wildfire', 'on fire', 'fire broke out', 'flames', 'burning'], label: '火', labelEn: 'Fire',
    culturalNote: '火可联想到能量、急迫、冲突或清理旧事；它不是对灾害的预告。',
    reflectionPrompts: ['火带来温暖、光亮还是威胁？', '现实中哪件事正在快速消耗你的注意力？'],
  },
  {
    id: 'house-fire', keywords: ['家中失火', '家里着火', '房子着火', '楼起火', '住所失火'], keywordsEn: ['house on fire', 'home on fire', 'apartment on fire'], label: '住所失火', labelEn: 'Home on fire',
    culturalNote: '住所失火的画面可联想到安全感、家庭边界或紧迫变化，但不能作为现实灾害的判断依据。',
    reflectionPrompts: ['梦里你首先想保护的是人、物品还是出口？', '最近是否有家庭或居住问题让你感到急迫？'],
  },
  {
    id: 'money', keywords: ['捡钱', '金钱', '现金', '钞票', '硬币', '一堆钱', '很多钱'], keywordsEn: ['found money', 'cash', 'coins', 'money'], label: '金钱', labelEn: 'Money',
    culturalNote: '金钱意象常与资源、价值感、交换和安全感有关，不表示现实中必然进财或破财。',
    reflectionPrompts: ['梦里的钱从哪里来，又让你安心还是不安？', '最近最稀缺的资源是金钱、时间、认可还是选择权？'],
  },
  {
    id: 'death', keywords: ['去世', '死人', '死亡', '死去', '过世', '丧礼'], keywordsEn: ['died', 'death', 'dead person', 'passed away'], label: '死亡与告别', labelEn: 'Death and farewell',
    culturalNote: '梦中的死亡常被文化叙事用来表达结束、告别或阶段转换，不应解释为任何人的现实生死预兆。',
    reflectionPrompts: ['梦里你更在意失去、告别还是新的开始？', '最近是否有一段关系、身份或习惯正在结束？'],
  },
  {
    id: 'flying', keywords: ['飞翔', '飞天', '飞起来', '在飞', '会飞', '飞到', '飞过', '飞行'], keywordsEn: ['flying', 'flew through the air', 'floating in the air'], label: '飞行', labelEn: 'Flying',
    culturalNote: '飞行可联想到自由、视野、逃离或控制感，具体含义取决于飞行是否稳定以及梦中的情绪。',
    reflectionPrompts: ['你能控制方向和高度吗？', '最近更想突破限制，还是离开一项压力？'],
  },
  {
    id: 'exam', keywords: ['高考', '考试', '考试迟到', '上学迟到', '赶不上考试'], keywordsEn: ['exam', 'test', 'late for class', 'late for school'], label: '考试与迟到', labelEn: 'Exam or lateness',
    culturalNote: '考试与迟到是常见的评估场景，可用来核对准备程度、时间压力和对结果的在意，不代表真实考试结果。',
    reflectionPrompts: ['梦里是没有准备、找不到地点，还是错过时间？', '现实中哪件事让你觉得自己正在被评价？'],
  },
  {
    id: 'cat', keywords: ['黑猫', '白猫', '猫'], keywordsEn: ['cat', 'cats', 'kitten'], label: '猫', labelEn: 'Cat',
    culturalNote: '猫可联想到独立、观察、亲近与戒备；颜色本身不构成吉凶结论。',
    reflectionPrompts: ['猫主动靠近、躲避还是攻击？', '最近是否在亲近与保持距离之间犹豫？'],
  },
  {
    id: 'dog', keywords: ['黑狗', '狗叫', '狗'], keywordsEn: ['dog', 'dogs', 'puppy'], label: '狗', labelEn: 'Dog',
    culturalNote: '狗常被联想到陪伴、忠诚、守护或警戒；它不代表现实中一定出现贵人或冲突。',
    reflectionPrompts: ['狗是在陪伴你，还是发出警告？', '你最近更需要支持，还是需要保护自己的边界？'],
  },
  {
    id: 'ghost', keywords: ['鬼魂', '灵异', '闹鬼', '鬼怪', '有鬼', '见鬼'], keywordsEn: ['ghost', 'haunted', 'spirit'], label: '鬼怪', labelEn: 'Ghost',
    culturalNote: '鬼怪画面常承载未知、回避或恐惧等叙事功能，不是超自然事件或疾病的证据。',
    reflectionPrompts: ['梦里的未知事物追赶你，还是只是出现？', '最近是否有一件不愿直面的事反复占据注意力？'],
  },
  {
    id: 'pregnancy', keywords: ['生宝宝', '生孩子', '怀孕'], keywordsEn: ['pregnant', 'pregnancy', 'gave birth', 'having a baby'], label: '怀孕与新生', labelEn: 'Pregnancy or birth',
    culturalNote: '怀孕与新生可联想到创造、责任和新阶段，但梦境不能用于判断现实是否怀孕。',
    reflectionPrompts: ['梦里对新生命的感受是期待、负担还是意外？', '最近是否有新项目或新角色需要长期投入？'],
  },
  {
    id: 'wedding', keywords: ['婚礼', '嫁娶', '结婚'], keywordsEn: ['wedding', 'getting married', 'marriage ceremony'], label: '婚礼', labelEn: 'Wedding',
    culturalNote: '婚礼可联想到承诺、结合、公开身份或关系变化，不表示现实婚期或感情结果。',
    reflectionPrompts: ['你在婚礼中是参与者、旁观者还是想离开？', '最近是否需要对一段关系或长期选择作出承诺？'],
  },
  {
    id: 'fish', keywords: ['抓鱼', '大鱼', '鱼'], keywordsEn: ['fish', 'fishing'], label: '鱼', labelEn: 'Fish',
    culturalNote: '鱼在民俗与语言中常与丰足、机会和流动联系，但梦见鱼不等于现实中必然获得财富或喜事。',
    reflectionPrompts: ['鱼是自由游动、被捕捉还是离开水？', '最近是否在追逐一个难以把握的机会？'],
  },
  {
    id: 'bird', keywords: ['飞鸟', '鹰', '鸟'], keywordsEn: ['bird', 'birds', 'eagle'], label: '鸟', labelEn: 'Bird',
    culturalNote: '鸟常被用来表达自由、距离、消息或视野，不代表现实中一定有好消息。',
    reflectionPrompts: ['鸟是飞近、飞远还是被困住？', '你最近希望看得更远，还是希望摆脱某种限制？'],
  },
  {
    id: 'driving', keywords: ['车祸', '开车', '坐车', '汽车', '车辆', '车失控', '刹车'], keywordsEn: ['driving', 'car crash', 'car accident', 'lost control of the car'], label: '车辆与驾驶', labelEn: 'Driving',
    culturalNote: '驾驶场景可联想到方向、速度与控制权；事故画面不能作为现实交通事件的预告。',
    reflectionPrompts: ['谁在驾驶，车辆是否听从控制？', '现实中哪项计划的速度或方向需要重新确认？'],
  },
  {
    id: 'naked', keywords: ['没穿衣服', '裸体'], keywordsEn: ['naked', 'nude', 'without clothes'], label: '赤裸', labelEn: 'Nakedness',
    culturalNote: '赤裸场景常被用于表达暴露、真实、自我形象或脆弱感，不等于秘密将被揭露。',
    reflectionPrompts: ['梦中你感到羞耻、自在还是被注视？', '最近是否有一个场合让你担心被评价或缺乏准备？'],
  },
  {
    id: 'deity', keywords: ['菩萨', '观音', '佛'], keywordsEn: ['buddha', 'bodhisattva', 'guanyin', 'sacred figure'], label: '神佛形象', labelEn: 'Sacred figure',
    culturalNote: '神佛形象可联想到价值、敬畏、安定与寻求指引；梦境本身不能证明获得超自然指示。',
    reflectionPrompts: ['这个形象令你安定、敬畏还是困惑？', '最近是否需要回到自己的原则再做决定？'],
  },
  {
    id: 'coffin', keywords: ['棺材', '出殡', '白事'], keywordsEn: ['coffin', 'burial', 'funeral procession'], label: '棺木与丧仪', labelEn: 'Coffin or funeral',
    culturalNote: '棺木与丧仪可联想到结束、纪念和文化仪式，不表示现实中的财运、官运或生死事件。',
    reflectionPrompts: ['梦里你在告别什么，或想保留什么？', '最近是否有一件事需要正式收尾？'],
  },
  {
    id: 'falling', keywords: ['坠落', '掉下去', '往下掉'], keywordsEn: ['falling', 'fell from', 'dropping through'], label: '坠落', labelEn: 'Falling',
    culturalNote: '坠落常被用来表现失重、失去支撑或突然变化，不能据此判断现实风险。',
    reflectionPrompts: ['坠落前是否有失足、被推或主动跳下的情节？', '最近哪件事让你感觉缺少支撑或无法停下？'],
  },
  {
    id: 'chased', keywords: ['被追赶', '追着跑', '逃跑'], keywordsEn: ['being chased', 'someone chased me', 'running away from'], label: '被追赶', labelEn: 'Being chased',
    culturalNote: '追赶场景可联想到压力、回避和未完成事项，追赶者的身份与梦中选择比结局更有参考价值。',
    reflectionPrompts: ['你知道追赶者是谁吗？', '现实中是否有一项任务或对话一直被推迟？'],
  },
  {
    id: 'lost', keywords: ['迷路', '找不到路', '走丢'], keywordsEn: ['lost my way', 'could not find the way', 'lost in a city', 'lost in a building'], label: '迷路', labelEn: 'Being lost',
    culturalNote: '迷路可联想到信息不足、方向选择或陌生环境，不表示现实决定必然错误。',
    reflectionPrompts: ['你在找目的地、出口还是同行的人？', '最近哪项选择还缺少关键资料？'],
  },
];

const TRADITIONAL_TO_SIMPLIFIED: Record<string, string> = {
  夢: '梦', 龍: '龙', 齒: '齿', 災: '灾', 錢: '钱', 飛: '飞', 貓: '猫', 靈: '灵', 異: '异',
  懷: '怀', 禮: '礼', 魚: '鱼', 鳥: '鸟', 車: '车', 沒: '没', 觀: '观', 墜: '坠', 趕: '赶',
  樓: '楼', 裡: '里', 著: '着', 發: '发', 過: '过', 喪: '丧', 燒: '烧', 嬰: '婴',
};

function normalizeText(text: string): string {
  return Array.from(text.normalize('NFKC').toLowerCase())
    .map((character) => TRADITIONAL_TO_SIMPLIFIED[character] || character)
    .join('');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesEnglish(text: string, keyword: string): boolean {
  return new RegExp(`(?:^|[^a-z])${escapeRegExp(keyword)}(?:$|[^a-z])`, 'i').test(text);
}

export function matchDreamEntries(text: string, limit = 4): DreamMatch[] {
  const normalizedText = normalizeText(text);
  const candidates = DREAM_LIST
    .map((entry, index) => {
      const matchedKeywords = [
        ...entry.keywords.filter((keyword) => normalizedText.includes(normalizeText(keyword))),
        ...entry.keywordsEn.filter((keyword) => matchesEnglish(normalizedText, keyword)),
      ];
      const longestKeywordLength = Math.max(0, ...matchedKeywords.map((keyword) => keyword.length));
      return { entry, matchedKeywords, longestKeywordLength, index };
    })
    .filter((candidate) => candidate.longestKeywordLength > 0)
    .sort((a, b) => b.longestKeywordLength - a.longestKeywordLength || a.index - b.index);

  const selected: DreamMatch[] = [];
  for (const candidate of candidates) {
    const isCoveredBySpecificMatch = selected.some((match) =>
      match.matchedKeywords.some((specific) =>
        candidate.matchedKeywords.some((generic) => specific !== generic && specific.includes(generic))
      )
    );
    if (isCoveredBySpecificMatch) continue;
    selected.push({ entry: candidate.entry, matchedKeywords: candidate.matchedKeywords });
    if (selected.length >= limit) break;
  }
  return selected;
}
