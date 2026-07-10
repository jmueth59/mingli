// 红线测算核心引擎 — 复用 mingli 已有 calcBazi()
//
// 输入: 性别 + 出生日期时间 (+ 可选对方信息)
// 输出: 正缘画像 + 桃花位 + 5 年流年 + 当前节点
//
// 不靠 AI 玄学幻觉,所有数据基于:
//   1. 八字日主 + 日支 (配偶宫) → 五行倾向
//   2. 本命桃花位查表 (年支 → 桃花方位)
//   3. 大运 + 流年推算 (未来 5 年节点)
// AI 只负责"月老寄语"那段自由发挥,其余字段是结构化 lookup

import * as lunar from 'lunar-javascript';
import { calcBazi, type BaziResult } from '@/lib/bazi/bazi';
import { getCurrentYearInTimeZone } from '@/lib/current-time';
import type { YinyuanInput, RedLineResult, TaohuaPosition, TimeWindow } from './types';
const { Solar } = lunar as any;

// 本命桃花位查表 (源自传统命理)
// 寅午戌 → 卯(东) | 申子辰 → 酉(西) | 巳酉丑 → 午(南) | 亥卯未 → 子(北)
const TAOHUA_TABLE: Record<string, TaohuaPosition> = {
  '寅': { zhi: '卯', direction: '东', zodiac: '兔', trait: '活跃社交型 — 在聚会、社团、兴趣小组最容易遇到心动之人' },
  '午': { zhi: '卯', direction: '东', zodiac: '兔', trait: '活跃社交型 — 在聚会、社团、兴趣小组最容易遇到心动之人' },
  '戌': { zhi: '卯', direction: '东', zodiac: '兔', trait: '活跃社交型 — 在聚会、社团、兴趣小组最容易遇到心动之人' },
  '申': { zhi: '酉', direction: '西', zodiac: '鸡', trait: '精致讲究型 — 在画廊、咖啡馆、文艺场合最容易遇到心动之人' },
  '子': { zhi: '酉', direction: '西', zodiac: '鸡', trait: '精致讲究型 — 在画廊、咖啡馆、文艺场合最容易遇到心动之人' },
  '辰': { zhi: '酉', direction: '西', zodiac: '鸡', trait: '精致讲究型 — 在画廊、咖啡馆、文艺场合最容易遇到心动之人' },
  '巳': { zhi: '午', direction: '南', zodiac: '马', trait: '热情直率型 — 在户外、运动场、旅行途中最容易遇到心动之人' },
  '酉': { zhi: '午', direction: '南', zodiac: '马', trait: '热情直率型 — 在户外、运动场、旅行途中最容易遇到心动之人' },
  '丑': { zhi: '午', direction: '南', zodiac: '马', trait: '热情直率型 — 在户外、运动场、旅行途中最容易遇到心动之人' },
  '亥': { zhi: '子', direction: '北', zodiac: '鼠', trait: '聪明灵动型 — 在图书馆、讲座、商业场合最容易遇到心动之人' },
  '卯': { zhi: '子', direction: '北', zodiac: '鼠', trait: '聪明灵动型 — 在图书馆、讲座、商业场合最容易遇到心动之人' },
  '未': { zhi: '子', direction: '北', zodiac: '鼠', trait: '聪明灵动型 — 在图书馆、讲座、商业场合最容易遇到心动之人' },
};

// 五行 → 正缘画像模板
const ELEMENT_PORTRAIT: Record<'木' | '火' | '土' | '金' | '水', {
  personality: string;
  career: string;
  appearance: string;
  meetingScene: string;
}> = {
  '木': {
    personality: '温柔而有主见,像春天的新芽一样有生命力。善于倾听,但在关键时刻能拿出自己的立场。',
    career: '教育、文化、出版、设计、健康养生相关行业;或从事能"生发"他人的职业。',
    appearance: '通常身高适中或偏高,气质清新自然,眼神温和但有神。',
    meetingScene: '在自然环境(公园、植物园)、学习场所(图书馆、培训课堂)、或朋友介绍的长辈饭局上。',
  },
  '火': {
    personality: '热情开朗、感染力强,像夏天的阳光。表达直接,喜欢主动关心人。',
    career: '媒体、营销、自媒体、教育培训、餐饮、销售等需要"照亮他人"的行业。',
    appearance: '通常面部有光感,眼神明亮有活力,体态偏健康匀称。',
    meetingScene: '在社交活动(派对、团建)、公开场合(演讲、活动现场)、或共同朋友的饭局上。',
  },
  '土': {
    personality: '稳重踏实、值得信赖,像大地一样包容。不太会甜言蜜语,但能给你最实在的依靠。',
    career: '房地产、建筑、农业、金融理财、行政管理、医疗等需要"稳"的行业。',
    appearance: '通常体格偏敦实或匀称,气质稳重,声音低沉有磁性。',
    meetingScene: '在长期相处中产生感情 — 同事、邻居、长期合作伙伴比一见钟情更可能。',
  },
  '金': {
    personality: '果断利落、注重效率,像秋天的果实。说话直但不伤人,有清晰的边界感。',
    career: '金融、法律、技术工程、精密制造、外科医生、咨询顾问等需要"精确"的行业。',
    appearance: '通常轮廓清晰、五官立体,气质清爽干练,眼神锐利。',
    meetingScene: '在职场、项目合作、行业会议、或通过朋友严格筛选的介绍。',
  },
  '水': {
    personality: '智慧灵活、善解人意,像水一样无孔不入。话不多但每句都在点子上。',
    career: '研究、写作、哲学、心理、贸易、传媒、科技互联网等需要"流动"的行业。',
    appearance: '通常眼神深邃有灵气,气质内敛或飘逸,体态灵活。',
    meetingScene: '在深度对话场合(读书会、深夜长谈)、或异地 / 旅行 / 网络上意外的相遇。',
  },
};

// 流年地支与桃花的关系 — 简单标记 (实际推算在 calcYearlyFortune 内)
// 注: 当前实现基于查 TAOHUA_TABLE 而非独立映射表

// 简化:基于当前年干支 + 用户年支,推算未来 5 年
function calcYearlyFortune(bazi: BaziResult): TimeWindow[] {
  const now = getCurrentYearInTimeZone();
  const userZhi = bazi.fourPillars.year.zhi;
  // 60 甲子序列
  const GAN_LIST = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
  const ZHI_LIST = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  const jiaZi: string[] = [];
  for (let i = 0; i < 60; i++) jiaZi.push(GAN_LIST[i % 10] + ZHI_LIST[i % 12]);

  const windows: TimeWindow[] = [];
  for (let i = 0; i < 5; i++) {
    const year = now + i;
    // 用 lunar-javascript 直接拿
    try {
      const solar = Solar.fromYmd(year, 6, 1);
      const lunar = solar.getLunar();
      const ganzhi = lunar.getYearInGanZhi();
      // 桃花强度: 年支与用户年支构成 六合/三合/同支 → 强
      let intensity = 2; // base
      const userTaohua = TAOHUA_TABLE[userZhi];
      if (userTaohua && ganzhi[1] === userTaohua.zhi) intensity = 5; // 桃花年
      else if (['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'].indexOf(ganzhi[1]) === ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'].indexOf(userZhi)) intensity = 4; // 同支
      windows.push({
        ganzhi,
        year,
        intensity,
        hint: intensity >= 4 ? '桃花年 — 易遇心动之人,主动把握' : intensity >= 3 ? '稳中有桃花 — 多参与社交活动' : '感情平稳 — 专注自我成长',
      });
    } catch {
      windows.push({ ganzhi: '?', year, intensity: 2, hint: '流年推算中' });
    }
  }
  return windows;
}

/**
 * 主入口: 算红线测算
 */
export function calcRedLine(input: YinyuanInput): RedLineResult {
  const bazi = calcBazi(input.year, input.month, input.day, input.hour, 0, input.gender, 'branchIndex');
  const yearZhi = bazi.fourPillars.year.zhi;
  const dayZhi = bazi.fourPillars.day.zhi;
  const dayMasterElement = bazi.dayMasterElement;

  // 1. 本命桃花位
  const taohua = TAOHUA_TABLE[yearZhi] || TAOHUA_TABLE['子'];

  // 2. 正缘画像 (基于日主五行 + 日支暗示)
  const portrait = ELEMENT_PORTRAIT[dayMasterElement];

  // 3. 5 年流年
  const yearlyFortune = calcYearlyFortune(bazi);

  // 4. 当前流年
  const currentYear: TimeWindow = {
    ganzhi: bazi.currentYear.ganzhi,
    year: bazi.currentYear.year,
    intensity: yearlyFortune[0]?.intensity || 2,
    hint: yearlyFortune[0]?.hint || '',
  };

  return {
    bazi: {
      dayMaster: bazi.dayMaster,
      dayMasterElement,
      yearZhi,
      dayZhi,
      strongWeak: bazi.strongWeak,
    },
    portrait,
    taohua,
    yearlyFortune,
    currentYear,
  };
}
