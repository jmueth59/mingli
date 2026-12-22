// 各页 SEO metadata 集中配置
// 中文为主,英文 alt,海外华人 SEO 友好

import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mingli.dev";
const SITE_NAME = "问卦 mingli";

const DEFAULT_KEYWORDS = [
  "命理", "AI 解读", "周易", "倪海厦", "天纪",
  "Chinese metaphysics", "AI fortune telling",
];

interface PageSEO {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  path: string;
}

const PAGES: Record<string, PageSEO> = {
  intro: {
    title: "问卦 mingli — 命理 AI 解读师 · 周易/紫微/八字",
    description: "问一卦，知进退。周易六爻、紫微斗数、八字命盘、灵签、起名 — 程序按固定规则排盘，AI 白话解读。注册送 5 次免费解读，Pro $4.99/月无限使用。",
    keywords: ["问卦", "八卦", "玄学", "AI", "周易", "命理"],
    path: "/",
  },
  hexagram: {
    title: "周易金钱卦 · 在线起卦 AI 辅助解读",
    description: "三枚铜钱自下而上起六爻,呈现本卦、动爻、变卦与卦辞爻辞,由 AI 辅助梳理当下处境、变化与行动边界。",
    keywords: ["周易", "金钱卦", "起卦", "占卜", "铜钱起卦", "卦辞", "爻辞", "AI 解读", "问事"],
    path: "/hexagram",
  },
  qian: {
    title: "灵签 · 50 支文化签诗 + AI 辅助解签",
    description: "随机抽取一支 mingli 文化签诗,按上上/上/中上/中/中下/下/下下七类呈现签意,由 AI 结合用户问题提供审慎的行动参考。",
    keywords: ["灵签", "抽签", "文化签诗", "解签", "求签", "AI 解签", "问签"],
    path: "/qian",
  },
  ziwei: {
    title: "紫微斗数 · 在线排盘 12 宫命盘",
    description: "基于生辰排紫微命盘:12 宫位 · 14 主星 · 四化飞星 · 真太阳时校正。紫微在子午宫还是丑未宫?命宫身宫主星看一生命格走势。",
    keywords: ["紫微", "紫微斗数", "命盘", "12宫", "14主星", "四化", "飞星", "排盘", "命宫", "身宫"],
    path: "/ziwei",
  },
  bazi: {
    title: "八字命盘 · 四柱排盘 + 大运流年 AI 解盘",
    description: "天干地支排四柱 · 五行强弱定旺衰 · 用神喜忌定补救之道。含 8 步大运 + 当前流年,看先天格局与后天努力方向。",
    keywords: ["八字", "四柱", "排盘", "天干地支", "五行", "用神", "喜神", "大运", "流年", "十神", "藏干"],
    path: "/bazi",
  },
  naming: {
    title: "中文姓名候选 · 八字时间事实与透明字库",
    description: "依据生辰八字时间事实与本站编辑字库生成 3 个中文姓名候选，展示读音、字义、字库五行标签和入选依据；不使用康熙笔画、三才五格或吉凶评分。",
    keywords: ["起名", "新生儿起名", "宝宝起名", "八字起名", "中文姓名", "姓名候选", "名字读音", "名字寓意"],
    path: "/naming",
  },
  my: {
    title: "我的解读 · 历史记录",
    description: "查看周易起卦、紫微排盘、八字解盘、灵签解签与起名记录；保存排盘与解读历史，可随时删除。",
    keywords: ["历史记录", "我的解读", "命理记录", "账号中心"],
    path: "/my",
  },
  dream: {
    title: "梦境梳理 · 文化意象与自我反思",
    description: "输入你记得的梦境，从场景、文化意象、现实问题和可核对行动四个部分进行梳理。不作预言、心理诊断或确定性吉凶判断。",
    keywords: ["解梦", "梦境梳理", "梦境解读", "梦境反思", "文化意象", "dream reflection", "dream interpretation", "梦境"],
    path: "/dream",
  },
  huangli: {
    title: "今日黄历 · 传统历法字段参考",
    description: "查询今日宜忌、十二时辰、冲煞、二十八宿与彭祖百忌等传统历法字段，仅作传统文化参考，不构成预测或现实建议。",
    keywords: ["黄历", "传统历法", "今日黄历", "宜忌", "十二时辰", "冲煞", "二十八宿", "彭祖百忌", "Chinese almanac", "huangli"],
    path: "/huangli",
  },
  daily: {
    title: "今日一签 · 每日文化签诗",
    description: "每天从 50 支 mingli 文化签诗中固定抽取一支,提供免费的今日思考与文化娱乐参考。",
    keywords: ["今日一签", "每日文化签诗", "每日反思", "每日一签", "文化娱乐", "daily reflection", "cultural verse"],
    path: "/daily",
  },
  yinyuan: {
    title: "姻缘关系参考 · 四柱咸池查法对照",
    description: "按年支、日支对照四柱其他地支与未来五年流年地支,区分命盘事实、传统咸池约定与现实关系建议;不预测对象外貌、相遇时间或婚期。",
    keywords: ["姻缘", "咸池", "桃花查法", "四柱", "关系参考", "传统文化", "Xianchi", "Four Pillars relationship"],
    path: "/yinyuan",
  },
  privacy: {
    title: "隐私政策 · 问卦 mingli",
    description: "问卦 mingli 隐私政策 — 数据收集、使用、存储、第三方共享、用户权利的完整说明。",
    keywords: ["隐私政策", "privacy", "数据保护", "mingli", "问卦"],
    path: "/privacy",
  },
  terms: {
    title: "服务条款 · 问卦 mingli",
    description: "问卦 mingli 服务条款 — 使用规则、免责申明、知识产权、争议解决的完整说明。",
    keywords: ["服务条款", "terms", "tos", "mingli", "问卦"],
    path: "/terms",
  },
  pricing: {
    title: "定价 · 注册送 5 次免费解读，Pro $4.99/月",
    description: "问卦 mingli 定价：注册送 5 次 AI 解读（约 30 天有效，每次发放顺延），每日签到 +2 次；Pro 月卡 $4.99 无限 AI 解读，含紫微深度报告。",
    keywords: ["命理价格", "AI 解读价格", "Pro 订阅", "免费解读", "mingli pricing"],
    path: "/pricing",
  },
  fengshui: {
    title: "家居风水 · 传统分类与空间核对",
    description: "提供八宅命卦、住宅坐向、十二建星、空间关键词与五行视觉主题参考，明确区分计算事实、文化名目和现场核对，不作结果预测或空间处方。",
    keywords: ["八宅命卦", "家居风水", "住宅坐向", "十二建星", "空间观察", "五行主题", "Bazhai", "Feng Shui", "Ming Gua", "home orientation"],
    path: "/fengshui",
  },
  "ziwei-deep": {
    title: "紫微深度报告 · 八字紫微综合印证",
    description: "八字分析、紫微分析与综合长文三步印证的完整深度报告。完整报告共扣 3 次 AI 额度（每步 1 次），Pro 会员不扣。",
    keywords: ["紫微深度报告", "八字紫微", "综合印证", "命盘报告", "紫微斗数", "八字分析"],
    path: "/ziwei-deep",
  },
  gua: {
    title: "六十四卦详解 · 卦辞爻辞与变卦对照",
    description: "周易六十四卦逐卦详解：卦象、上下卦、卦辞白话译文、六爻爻辞与象传、动爻变卦及互卦错卦综卦对照，可链向在线起卦。",
    keywords: ["六十四卦", "卦象详解", "卦辞", "爻辞", "变卦", "周易", "I Ching hexagrams"],
    path: "/gua",
    image: "/og-hexagram.svg",
  },
  lingqian: {
    title: "灵签详解 · 50 支文化签诗逐签解读",
    description: "mingli 50 支文化签诗逐签详解：签诗原文、签意解读、适用场景与五行归属。本库为文化创作，不对应特定寺庙或传统签谱。",
    keywords: ["灵签详解", "签诗", "解签", "抽签", "文化签诗"],
    path: "/lingqian",
    image: "/og-qian.svg",
  },
  shengxiao: {
    title: "十二生肖详解 · 性格事业与民间说法",
    description: "鼠牛虎兔龙蛇马羊猴鸡狗猪十二生肖逐个详解：地支五行、性格特点、事业关系提醒与民间说法，仅供文化参考。",
    keywords: ["十二生肖", "生肖性格", "属什么", "本命年", "生肖运势"],
    path: "/shengxiao",
    image: "/og-bazi.svg",
  },
  riqi: {
    title: "黄历日期查询 · 未来三十天宜忌",
    description: "按日期查询黄历宜忌、冲煞、彭祖百忌、二十八宿与十二时辰吉凶，未来三十天滚动更新，传统历法字段仅作文化参考。",
    keywords: ["黄历查询", "宜忌查询", "老黄历", "冲煞", "彭祖百忌"],
    path: "/riqi",
    image: "/og-huangli.svg",
  },
  zhishi: {
    title: "命理科普 · 周易八字紫微入门",
    description: "周易、八字、紫微、起名、风水、黄历入门科普：概念讲清、边界讲明，排盘可复验，解读为文化研究与娱乐参考。",
    keywords: ["命理科普", "周易入门", "八字入门", "紫微入门", "风水常识"],
    path: "/zhishi",
    image: "/og-image.svg",
  },
};

export function pageMetadata(key: keyof typeof PAGES): Metadata {
  const p = PAGES[key];
  const url = `${SITE_URL}${p.path}`;
  const fullTitle = p.title.includes(SITE_NAME) ? p.title : `${p.title} — ${SITE_NAME}`;
  // 主页/引导页用 og-image.svg, 各页用 og-{slug}.svg
  const ogImage = p.image || (p.path === "/" ? "/og-image.svg" : `/og-${p.path.replace(/^\//, "")}.svg`);

  return {
    // 用 absolute 跳过 layout template (避免重复 SITE_NAME)
    title: { absolute: fullTitle },
    description: p.description,
    keywords: [...(p.keywords || []), ...DEFAULT_KEYWORDS],
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "zh_CN",
      alternateLocale: ["en_US"],
      url,
      siteName: SITE_NAME,
      title: fullTitle,
      description: p.description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: p.description,
      images: [ogImage],
    },
  };
}

/** 内容长尾页 (卦/签/生肖/日期/科普) 的独立 metadata: 自带 canonical/OG, 不继承首页 */
export function contentMetadata(opts: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
}): Metadata {
  const url = `${SITE_URL}${opts.path}`;
  const fullTitle = opts.title.includes(SITE_NAME) ? opts.title : `${opts.title} — ${SITE_NAME}`;
  const ogImage = opts.image || "/og-image.svg";
  return {
    title: { absolute: fullTitle },
    description: opts.description,
    keywords: [...(opts.keywords || []), ...DEFAULT_KEYWORDS],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "zh_CN",
      alternateLocale: ["en_US"],
      url,
      siteName: SITE_NAME,
      title: fullTitle,
      description: opts.description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: opts.description,
      images: [ogImage],
    },
  };
}

export { PAGES, SITE_URL, SITE_NAME };
