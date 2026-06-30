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
    title: "问卦 mingli — 玄学 AI 引导页",
    description: "进入问卦 mingli 的东方玄学 AI 世界。八卦点阵、星空流动与古法命理入口。",
    keywords: ["问卦", "八卦", "玄学", "AI", "周易", "命理"],
    path: "/",
  },
  home: {
    title: "问卦 mingli — 命理 AI 解读师 · 周易/紫微/八字/灵签/起名",
    description: "基于倪海厦《天纪》体系的 AI 命理解读平台。周易六爻 · 紫微斗数 · 八字命盘 · 灵签 · 智能起名 — 5 大工具,海外华人专业命理选择。问一卦,知进退。",
    keywords: ["周易", "紫微", "八字", "灵签", "起名", "命理", "AI 解读", "倪海厦"],
    path: "/home",
  },
  hexagram: {
    title: "周易六爻 · 在线起卦 AI 解读",
    description: "三枚铜钱起卦,六爻排盘定乾坤。结合卦辞爻辞与倪海厦《天纪》注解,AI 流式输出 1000-2000 字深度解读,引经据典,给决策多一份底气。",
    keywords: ["周易", "六爻", "起卦", "占卜", "铜钱起卦", "卦辞", "爻辞", "倪海厦", "天纪", "AI 解读", "问事"],
    path: "/hexagram",
  },
  qian: {
    title: "灵签 · 50 经典签诗 + AI 智能解签",
    description: "心诚则灵 · 摇动签筒求得一签。50 经典签诗分上上/上/中/中下/下/下下六类,覆盖事业/姻缘/财运/健康/出行等场景,AI 流式解签 1000-2000 字。",
    keywords: ["灵签", "抽签", "签诗", "解签", "心诚则灵", "寺庙签", "求签", "AI 解签", "问签"],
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
    title: "智能起名 · 基于生辰八字 + 三才五格",
    description: "为新生儿起一个有根的名字。算法基于 (1) 生辰八字喜用神 (2) 三才五格数理 (3) 汉字五行库 — 80 候选字库,3 个最优候选 + AI 深度点评。",
    keywords: ["起名", "新生儿起名", "宝宝起名", "八字起名", "三才五格", "喜用神", "五行起名", "姓名学"],
    path: "/naming",
  },
  my: {
    title: "我的解读 · 历史记录",
    description: "查看你所有的周易起卦、紫微排盘、八字解盘、灵签解签、起名记录。登录后永久保存,支持历史查询。",
    keywords: ["历史记录", "我的解读", "命理记录", "账号中心"],
    path: "/my",
  },
  dream: {
    title: "周公解梦 · AI 梦境解读",
    description: "传统周公解梦 + 现代心理学 AI 解读。输入你做的梦,获取 800-1200 字深度解读:梦境直读 / 传统解梦 / 针对你的疑问 / 行动建议。",
    keywords: ["解梦", "周公解梦", "梦境解读", "AI 解梦", "梦的解析", "dream interpretation", "dream analysis", "梦境"],
    path: "/dream",
  },
  huangli: {
    title: "今日黄历 · 宜忌查询",
    description: "今日黄历查询 · 每日宜忌 + 12 时辰吉凶 + 冲煞 + 28 宿 + 彭祖百忌。基于传统老黄历算法,免费查询。",
    keywords: ["黄历", "老黄历", "今日黄历", "宜忌", "时辰吉凶", "冲煞", "28 宿", "彭祖百忌", "胎神", "Chinese almanac", "huangli", "daily yi ji"],
    path: "/huangli",
  },
  daily: {
    title: "今日一签 · 每日运势",
    description: "每天一签,问卦 mingli 给你今日的运势。50 经典签诗 + 每日解读,免费查看。",
    keywords: ["今日一签", "每日运势", "每日抽签", "今日运势", "每日一签", "今日抽签", "free daily fortune", "today's fortune"],
    path: "/daily",
  },
  yinyuan: {
    title: "红线测算 · 你的正缘画像 AI 解读",
    description: "你的正缘长什么样 · 何时相遇 · 如何把握。基于八字 + 五行 + 流年推算,AI 生成 4 段深度报告(姻缘画像/正缘特征/时间窗口/月老寄语)。海外华人的东方姻缘解读。",
    keywords: ["红线测算", "姻缘", "正缘", "桃花", "八字合婚", "生肖配对", "红线", "月老", "脱单", "测算姻缘", "destined match", "red line reading", "Chinese astrology love"],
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
  fengshui: {
    title: "八宅命卦 · 家居风水 AI 解读",
    description: "你的命卦 + 宜居方位 + 四吉四凶方。基于传统八宅明镜(江南三元世家传承)+ AI 堪舆子解读。当前九运(2024-2043)· 当旺 9(离火)。海外华人远程可做的家居风水工具。",
    keywords: ["八宅命卦", "家居风水", "堪舆", "风水", "生气位", "延年位", "绝命位", "Bazhai", "Feng Shui", "Ming Gua", "Chinese fengshui", "home orientation", "East Four Life", "West Four Life"],
    path: "/fengshui",
  },
};

export function pageMetadata(key: keyof typeof PAGES): Metadata {
  const p = PAGES[key];
  const url = `${SITE_URL}${p.path}`;
  const fullTitle = p.title.includes(SITE_NAME) ? p.title : `${p.title} — ${SITE_NAME}`;
  // 主页/引导页用 og-image.svg, 各页用 og-{slug}.svg
  const ogImage = p.image || (p.path === "/" || p.path === "/home" ? "/og-image.svg" : `/og-${p.path.replace(/^\//, "")}.svg`);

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

export { PAGES, SITE_URL, SITE_NAME };
