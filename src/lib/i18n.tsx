"use client";

// 轻量中英繁三语切换
// - 不改路由 (用 localStorage 持久化,默认 zh)
// - 字典集中,各页 import 用
// - 解读不强求翻译 (英文 UI 调 mock,内容仍中文,提示用户)
//
// 用法:
//   import { useLang, t } from "@/lib/i18n";
//   const lang = useLang();
//   return <h1>{t(lang, "home.hero.title")}</h1>;

import { useEffect, useState, useCallback } from "react";

export type Lang = "zh" | "zh-TW" | "en";

const STORAGE_KEY = "mingli_lang";
const DEFAULT_LANG: Lang = "zh";

export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: "zh", label: "简体中文", short: "简" },
  { code: "zh-TW", label: "繁體中文", short: "繁" },
  { code: "en", label: "English", short: "EN" },
];

// ===== 字典 =====
// 结构: { zh: "...", en: "..." }
// 键名用 dot.notation 按页+位置组织

const DICT = {
  // ----- 公共 -----
  "common.brand": { zh: "问卦 mingli", en: "Mingli" },
  "common.tagline": { zh: "专业 AI 解读师", en: "AI Fortune Teller" },
  "common.siteDesc": {
    zh: "周易 + 紫微 + 八字 + 灵签 + 起名 · 基于倪海厦《天纪》体系 · 海外华人专业命理平台",
    en: "I Ching · Zi Wei · Ba Zi · Fortune Sticks · Baby Names — Professional AI Chinese metaphysics for overseas Chinese",
  },
  "common.login": { zh: "登录", en: "Sign In" },
  "common.logout": { zh: "退出", en: "Sign Out" },
  "common.myReadings": { zh: "我的解读", en: "My Readings" },
  "common.back": { zh: "返回", en: "Back" },
  "common.loading": { zh: "加载中...", en: "Loading..." },
  "common.error": { zh: "出错了", en: "Something went wrong" },
  "common.tryAgain": { zh: "重试", en: "Try Again" },
  "common.free": { zh: "免费", en: "Free" },
  "common.coming": { zh: "即将上线", en: "Coming Soon" },
  "common.new": { zh: "新", en: "NEW" },
  "common.hot": { zh: "热门", en: "HOT" },
  "common.aiCreditNotice": {
    zh: "本次 AI 解读使用 1 次额度；Pro 会员不扣额度。",
    en: "This AI reading uses 1 credit. Pro members are not charged.",
  },
  "help.title": { zh: "需要帮助？联系我们", en: "Need help? Contact us" },
  "help.aria": { zh: "邮件联系我们", en: "Email us" },

  // ----- 顶栏 -----
  "nav.hexagram": { zh: "周易", en: "I Ching" },
  "nav.qian": { zh: "灵签", en: "Fortune" },
  "nav.ziwei": { zh: "紫微", en: "Zi Wei" },
  "nav.bazi": { zh: "八字", en: "Ba Zi" },
  "nav.naming": { zh: "起名", en: "Naming" },
  "nav.yinyuan": { zh: "姻缘", en: "Love" },
  "nav.fengshui": { zh: "风水", en: "Feng Shui" },
  "nav.dream": { zh: "解梦", en: "Dream" },
  "nav.huangli": { zh: "黄历", en: "Almanac" },
  "nav.daily": { zh: "每日", en: "Daily" },
  "nav.my": { zh: "我的", en: "My" },

  // ----- 首页 -----
  "home.hero.eyebrow": { zh: "倪海厦《天纪》体系 · AI 解读", en: "Ni Hai-Xia Tianji Method · AI" },
  "home.hero.titleA": { zh: "问一卦", en: "Ask" },
  "home.hero.titleB": { zh: "知进退", en: "& Decide" },
  "home.hero.subtitle": {
    zh: "周易 · 紫微 · 八字 · 灵签 · 起名\n古典智慧 × 现代 AI,给决策多一份底气",
    en: "I Ching · Zi Wei · Ba Zi · Fortune Sticks · Baby Names\nClassical wisdom × modern AI for your decisions",
  },
  "home.hero.cta1": { zh: "🙏 立即起卦", en: "🙏 Cast Hexagram" },
  "home.hero.cta2": { zh: "👶 为孩子起名", en: "👶 Name a Baby" },
  "home.toolsTitle": { zh: "命理工具矩阵", en: "Metaphysics Tools" },
  "home.whyTitle": { zh: "为什么是问卦", en: "Why Mingli" },
  "home.why1Title": { zh: "权威体系", en: "Authoritative" },
  "home.why1Body": {
    zh: "周易 / 紫微 / 八字,基于倪海厦《天纪》教学体系,与世面泛泛之解不同。",
    en: "Built on Ni Hai-Xia's Tianji method, not the surface-level readings you find elsewhere.",
  },
  "home.why2Title": { zh: "算法 + AI 双引擎", en: "Algorithm + AI" },
  "home.why2Body": {
    zh: "传统排盘算法 + AI 智能解读,引经据典给出可执行建议,而非笼统吉凶。",
    en: "Classical calculation + AI interpretation, with citations and actionable advice — not vague fortune-telling.",
  },
  "home.why3Title": { zh: "海外华人友好", en: "Built for Diaspora" },
  "home.why3Body": {
    zh: "面向懂命理的海外华人,中英双语,邮箱与 Google 登录,本地文化 + 全球视野。",
    en: "Made for overseas Chinese who value tradition — bilingual, email and Google sign-in, global access.",
  },
  "home.pricing": {
    zh: "注册赠送 3 次 AI 解读 · Pro 订阅 $4.99/月无限使用",
    en: "3 free AI readings at sign-up. Pro subscription: $4.99/month unlimited.",
  },

  // ----- 6 工具卡 (在主页) -----
  "tool.hexagram.title": { zh: "周易金钱卦", en: "I Ching Coin Reading" },
  "tool.hexagram.subtitle": { zh: "问事起卦", en: "Cast for Answers" },
  "tool.hexagram.desc": {
    zh: "三枚铜钱自下而上起六爻,结合本卦、动爻、变卦与卦辞爻辞,辅助梳理当下进退取舍。",
    en: "Cast six lines from the bottom up with three coins, then review the primary hexagram, moving lines, changed hexagram, and classical texts.",
  },
  "tool.qian.title": { zh: "灵签", en: "Fortune Sticks" },
  "tool.qian.subtitle": { zh: "心诚则灵", en: "Sincere Heart" },
  "tool.qian.desc": {
    zh: "50 支文化签诗 · 摇签筒 · AI 辅助解签。借签诗意象梳理感情、决定与前程。",
    en: "50 original cultural verses · draw a stick · AI-assisted reflection for relationships, decisions, and plans.",
  },
  "tool.ziwei.title": { zh: "紫微命盘", en: "Zi Wei Chart" },
  "tool.ziwei.subtitle": { zh: "生辰排盘", en: "Birth Chart" },
  "tool.ziwei.desc": {
    zh: "十二宫位 · 十四主星 · 四化飞星。基于生辰排出命盘,看一生命格走势。",
    en: "12 palaces · 14 main stars · 4 transformations. Your birth chart, read by classical method.",
  },
  "tool.bazi.title": { zh: "八字命盘", en: "Ba Zi Chart" },
  "tool.bazi.subtitle": { zh: "四柱推命", en: "Four Pillars" },
  "tool.bazi.desc": {
    zh: "天干地支 · 五行强弱 · 用神喜忌。含大运流年,看先天格局与后天补救之道。",
    en: "Heavenly Stems & Earthly Branches · five elements strength · useful god. With luck cycles.",
  },
  "tool.naming.title": { zh: "智能起名", en: "Baby Naming" },
  "tool.naming.subtitle": { zh: "为新生儿起名", en: "Name Your Baby" },
  "tool.naming.desc": {
    zh: "依据生辰八字时间事实与本站编辑字库生成中文姓名候选，并明确展示字义和分类依据。",
    en: "Generate Chinese name candidates from Ba Zi time facts and Mingli's editorial character library, with transparent meanings and selection reasons.",
  },
  "tool.yinyuan.title": { zh: "姻缘关系参考", en: "Relationship Reference" },
  "tool.yinyuan.subtitle": { zh: "咸池查法与关系自检", en: "Xianchi & Relationship Reflection" },
  "tool.yinyuan.desc": {
    zh: "按年支、日支对照四柱咸池符号与未来五年地支,区分命盘事实、传统约定和现实建议。",
    en: "Compare year and day branch Xianchi symbols with the natal chart and five annual branches, separating facts, convention, and practical reflection.",
  },
  "tool.fengshui.title": { zh: "家居风水", en: "Home Feng Shui" },
  "tool.fengshui.subtitle": { zh: "传统分类与空间核对", en: "Tradition & Space Checks" },
  "tool.fengshui.desc": {
    zh: "区分命卦与历法事实、传统分类和现场观察，不作结果预测或空间处方。",
    en: "Separate life-gua and calendar facts, traditional categories, and site observations without outcome predictions or spatial prescriptions.",
  },
  "tool.dream.title": { zh: "梦境梳理", en: "Dream Reflection" },
  "tool.dream.subtitle": { zh: "文化意象与现实核对", en: "Cultural Motifs & Reflection" },
  "tool.dream.desc": {
    zh: "从梦境场景与文化意象出发，整理感受和现实问题；不作预言、心理诊断或确定性判断。",
    en: "Organize dream details, cultural motifs, and real-world questions without prediction or psychological diagnosis.",
  },
  "tool.huangli.title": { zh: "今日黄历", en: "Daily Almanac" },
  "tool.huangli.subtitle": { zh: "传统历法字段参考", en: "Traditional Calendar Reference" },
  "tool.huangli.desc": {
    zh: "查看宜忌、时辰、冲煞、二十八宿与彭祖百忌等传统历法字段，不构成预测或现实建议。",
    en: "Review traditional Yi/Ji, shichen, clash, lunar-mansion, and Pengzu fields without treating them as predictions or advice.",
  },
  "tool.daily.title": { zh: "每日一签", en: "Daily Reflection" },
  "tool.daily.subtitle": { zh: "免费文化签诗", en: "Free Cultural Verse" },
  "tool.daily.desc": {
    zh: "每天一签,从 50 支文化签诗中获得一则免费的今日思考。",
    en: "One free daily reflection drawn from 50 original cultural verses.",
  },
  "tool.my.title": { zh: "我的解读", en: "My Readings" },
  "tool.my.subtitle": { zh: "历史记录", en: "History" },
  "tool.my.desc": {
    zh: "查看你的所有起卦、解签、排盘记录,登录后可永久保存。",
    en: "All your readings, saved forever once you sign in.",
  },

  // ----- 各工具页头部 -----
  "page.hexagram.title": { zh: "周易金钱卦", en: "I Ching Coin Reading" },
  "page.hexagram.subtitle": {
    zh: "三枚铜钱起卦 · 本卦动爻变卦 · AI 辅助解读",
    en: "Three-coin casting · Primary and changed hexagrams · AI-assisted reading",
  },
  "page.hexagram.questionLabel": { zh: "想问的事", en: "Your question" },
  "page.hexagram.qPlaceholder": {
    zh: "例: 下周该跳槽吗? / 这段感情要不要继续?",
    en: "e.g. Should I switch jobs? / Continue this relationship?",
  },
  "page.hexagram.castBtn": { zh: "🙏 心诚则灵 · 起卦", en: "🙏 Cast Hexagram" },
  "page.hexagram.aiBtn": { zh: "生成 AI 解读", en: "Generate AI Reading" },
  "page.hexagram.aiNote": {
    zh: "起卦结果已保存。AI 解读需主动生成,使用 1 次额度;Pro 会员不扣额度。",
    en: "Your cast is saved. Generating an AI reading uses 1 credit; Pro members are not charged.",
  },
  "page.hexagram.retryAi": { zh: "基于本卦重新生成", en: "Retry This Reading" },

  "page.qian.title": { zh: "灵签", en: "Fortune Sticks" },
  "page.qian.subtitle": {
    zh: "50 支文化签诗 · 随机抽签 · AI 辅助解签",
    en: "50 original cultural verses · random draw · AI-assisted interpretation",
  },
  "page.qian.questionLabel": { zh: "想问的事", en: "Your question" },
  "page.qian.qPlaceholder": {
    zh: "例: 近期事业运势如何? / 这段感情要不要继续?",
    en: "e.g. Career outlook? / Continue this relationship?",
  },
  "page.qian.drawBtn": { zh: "🙏 心诚则灵 · 求签", en: "🙏 Draw Fortune Stick" },
  "page.qian.aiBtn": { zh: "✨ AI 智能解签", en: "✨ AI Interpretation" },
  "page.qian.shaking": { zh: "签筒摇动中...", en: "Shaking the cylinder..." },
  "page.qian.traditional": { zh: "签意参考", en: "Category Guidance" },
  "page.qian.originalVerse": { zh: "签诗原文", en: "Original Chinese verse" },
  "page.qian.libraryNote": {
    zh: "本站签诗为文化创作内容,不对应特定寺庙或历史签谱;仅供文化娱乐与自我反思参考。",
    en: "These are original cultural verses, not a historical temple oracle. For cultural entertainment and personal reflection only.",
  },
  "page.qian.aiLoading": { zh: "解读生成中...", en: "Generating interpretation..." },
  "page.qian.aiTitle": { zh: "AI 解读", en: "AI Interpretation" },
  "page.qian.element": { zh: "五行属", en: "Element" },
  "page.qian.scenarios": { zh: "常见场景", en: "Common uses" },
  "page.qian.cat.topTop": { zh: "上上", en: "Excellent" },
  "page.qian.cat.top": { zh: "上", en: "Good" },
  "page.qian.cat.midTop": { zh: "中上", en: "Moderately Good" },
  "page.qian.cat.mid": { zh: "中", en: "Neutral" },
  "page.qian.cat.midLow": { zh: "中下", en: "Cautious" },
  "page.qian.cat.low": { zh: "下", en: "Difficult" },
  "page.qian.cat.lowLow": { zh: "下下", en: "Very Difficult" },

  "page.ziwei.title": { zh: "紫微命盘", en: "Zi Wei Chart" },
  "page.ziwei.subtitle": {
    zh: "十二宫位 · 十四主星 · 四化飞星",
    en: "12 palaces · 14 main stars · four transformations",
  },
  "page.ziwei.castBtn": { zh: "排出命盘", en: "Cast Chart" },
  "page.ziwei.aiComing": { zh: "AI 深度解读 · 即将上线", en: "AI deep reading — coming soon" },

  "page.bazi.title": { zh: "八字命盘", en: "Ba Zi — Four Pillars" },
  "page.bazi.subtitle": {
    zh: "天干地支 · 五行强弱 · 用神喜忌 · 大运流年",
    en: "Stems & branches · five elements · useful god · luck cycles",
  },
  "page.bazi.castBtn": { zh: "排 四 柱", en: "Cast Four Pillars" },
  "page.bazi.aiBtn": { zh: "✨ AI 智能解盘", en: "✨ AI Reading" },
  "page.bazi.qPlaceholder": {
    zh: "例: 近期财运如何? / 适合换工作吗?",
    en: "e.g. Wealth outlook? / Should I switch jobs?",
  },

  "page.naming.title": { zh: "智能起名", en: "Baby Naming" },
  "page.naming.subtitle": {
    zh: "八字时间事实 + 本站编辑字库 · 不使用五格吉凶分数",
    en: "Ba Zi time facts + Mingli editorial character library · no Five Grids fortune score",
  },
  "page.naming.surnameLabel": { zh: "姓氏", en: "Surname" },
  "page.naming.surnamePh": { zh: "例: 王 / 李 / 张", en: "e.g. Wang / Li / Zhang" },
  "page.naming.suggestBtn": { zh: "起 名", en: "Suggest Names" },
  "page.naming.aiBtn": { zh: "生成候选对比与家庭核对清单", en: "Generate comparison and family checklist" },
  "page.naming.dayMaster": { zh: "命主日主", en: "Day Master" },
  "page.naming.useGod": { zh: "起名用神", en: "Useful Element" },
  "page.naming.candidate": { zh: "候选", en: "Candidate" },
  "page.naming.sancai": { zh: "字库标签", en: "Library tags" },
  "page.naming.totalGrid": { zh: "入选依据", en: "Selection basis" },
  "page.naming.score": { zh: "标签命中", en: "Tag matches" },
  "page.naming.aiLoading": { zh: "点评生成中...", en: "Generating review..." },
  "page.naming.aiTitle": { zh: "AI 点评", en: "AI Review" },
  "page.naming.maleUseCase": { zh: "男孩更佳", en: "Better for boys" },
  "page.naming.femaleUseCase": { zh: "女孩更佳", en: "Better for girls" },
  "page.naming.qPlaceholder": {
    zh: "例: 名字里要有水 / 想避开的字 / 想要 2 个字还是 3 个字",
    en: "e.g. include water element / avoid a character / 2 vs 3 characters",
  },

  "page.daily.title": { zh: "今日一签", en: "Today's Reflection" },
  "page.daily.subtitle": { zh: "问卦 mingli 每日文化签诗", en: "A daily cultural verse from Mingli" },
  "page.daily.viewFull": { zh: "查看今日签诗", en: "View today's verse" },
  "page.daily.drawOwn": { zh: "🎋 自己摇一签", en: "🎋 Draw your own" },
  "page.daily.castHex": { zh: "☰ 起一卦", en: "☰ Cast hexagram" },
  "page.my.title": { zh: "我的解读", en: "My Readings" },
  "page.my.loginHint": {
    zh: "登录后可查看历史记录",
    en: "Sign in to see your history",
  },
  "page.my.empty": { zh: "还没有任何解读记录", en: "No readings yet" },
  "page.my.firstCast": { zh: "开始第一次起卦", en: "Cast your first hexagram" },
  "page.my.unlocked": { zh: "完整解读", en: "Full reading" },
  "page.my.locked": { zh: "已保存", en: "Saved" },
  "page.my.hasReading": { zh: "已生成解读", en: "Reading ready" },
  "page.my.unlockBtn": { zh: "订阅 Pro", en: "Subscribe Pro" },
  "page.my.previewHint": {
    zh: "额度用完后可订阅 Pro 继续使用",
    en: "Subscribe to Pro when your credits run out.",
  },

  // ----- 通用 form -----
  "form.year": { zh: "年", en: "Year" },
  "form.month": { zh: "月", en: "Month" },
  "form.day": { zh: "日", en: "Day" },
  "form.gender": { zh: "性别", en: "Gender" },
  "form.male": { zh: "男", en: "Male" },
  "form.female": { zh: "女", en: "Female" },
  "form.hour": { zh: "出生时辰", en: "Birth Hour" },
  "form.longitude": { zh: "出生经度 (用于真太阳时)", en: "Birth Longitude (for true solar time)" },
  "form.question": { zh: "想问的事 (可选)", en: "Your question (optional)" },
  "form.castBtn": { zh: "排盘", en: "Cast" },

  // ----- footer -----
  "footer.disclaimer": {
    zh: "问卦 mingli · 基于倪海厦《天纪》体系 · 仅供文化研究与娱乐参考",
    en: "Mingli · Built on Ni Hai-Xia Tianji method · For cultural study and entertainment only",
  },
  "footer.terms": { zh: "服务条款", en: "Terms" },
  "footer.privacy": { zh: "隐私政策", en: "Privacy" },
  "footer.support": { zh: "客服邮箱", en: "Support" },
} as const;

export type DictKey = keyof typeof DICT;

const TRADITIONAL_PHRASES: Record<string, string> = {
  周易: "周易",
  紫微: "紫微",
  八字: "八字",
  灵签: "靈籤",
  解签: "解籤",
  求签: "求籤",
  抽签: "抽籤",
  签到: "簽到",
  签诗: "籤詩",
  签筒: "籤筒",
  每日一签: "每日一籤",
  今日一签: "今日一籤",
  智能: "智能",
  AI: "AI",
  起名: "起名",
  风水: "風水",
  黄历: "黃曆",
  传统历法字段: "傳統曆法欄位",
  传统方位字段: "傳統方位欄位",
  这些字段: "這些欄位",
  数据方法: "資料方法",
  自定义: "自訂",
  信息: "資訊",
  邮件联系我们: "電子郵件聯絡我們",
  解梦: "解夢",
  姻缘: "姻緣",
  关系: "關係",
  红线: "紅線",
  命盘: "命盤",
  排盘: "排盤",
  起卦: "起卦",
  铜钱: "銅錢",
  倪海厦: "倪海廈",
  天纪: "天紀",
  海外华人: "海外華人",
  仅供: "僅供",
  娱乐: "娛樂",
  登录: "登入",
  注册: "註冊",
  历史: "歷史",
  退出: "登出",
  加载: "載入",
  历史记录: "歷史紀錄",
  验证码: "驗證碼",
  微信: "微信",
  邮箱: "信箱",
  出错: "出錯",
  重试: "重試",
  即将上线: "即將上線",
};

const TRADITIONAL_CHARS: Record<string, string> = {
  万: "萬", 与: "與", 专: "專", 业: "業", 东: "東", 丝: "絲", 个: "個", 为: "為", 义: "義",
  乐: "樂", 书: "書", 习: "習", 乡: "鄉", 乾: "乾", 争: "爭", 于: "於", 云: "雲",
  亚: "亞", 产: "產", 亩: "畝", 亲: "親", 仅: "僅", 从: "從", 仑: "侖", 仓: "倉",
  仪: "儀", 们: "們", 优: "優", 会: "會", 传: "傳", 伤: "傷", 体: "體", 余: "餘",
  佛: "佛", 侠: "俠", 侧: "側", 侨: "僑", 侦: "偵", 俩: "倆", 债: "債", 值: "值",
  倾: "傾", 偿: "償", 儿: "兒", 兑: "兌", 党: "黨", 兰: "蘭", 关: "關", 兴: "興",
  养: "養", 内: "內", 册: "冊", 写: "寫", 军: "軍", 农: "農", 决: "決", 况: "況",
  冲: "沖", 净: "淨", 准: "準", 几: "幾", 凤: "鳳", 击: "擊", 划: "劃", 则: "則",
  创: "創", 初: "初", 删: "刪", 别: "別", 到: "到", 制: "製", 刹: "剎", 剂: "劑",
  剑: "劍", 剧: "劇", 力: "力", 劝: "勸", 办: "辦", 务: "務", 动: "動", 助: "助",
  势: "勢", 勋: "勳", 勐: "勐", 勤: "勤", 包: "包", 区: "區", 医: "醫", 华: "華", 匮: "匱", 举: "舉",
  协: "協", 单: "單", 卖: "賣", 占: "占", 卢: "盧", 卤: "鹵", 卫: "衛", 历: "曆",
  厉: "厲", 压: "壓", 厌: "厭", 县: "縣", 参: "參", 双: "雙", 发: "發", 变: "變",
  叙: "敘", 叶: "葉", 号: "號", 后: "後", 向: "向", 吓: "嚇", 吕: "呂", 吗: "嗎",
  启: "啟", 吴: "吳", 员: "員", 命: "命", 咏: "詠", 咙: "嚨", 咨: "諮", 咸: "鹹",
  响: "響", 哑: "啞", 哗: "嘩", 哟: "喲", 唤: "喚", 啧: "嘖", 啬: "嗇", 啭: "囀",
  啮: "嚙", 善: "善", 喷: "噴", 嗳: "噯", 嘱: "囑", 器: "器", 园: "園", 围: "圍",
  图: "圖", 圆: "圓", 圣: "聖", 坚: "堅", 坛: "壇", 坏: "壞", 块: "塊", 坠: "墜",
  垄: "壟", 垒: "壘", 垦: "墾", 垫: "墊", 垭: "埡", 垲: "塏", 垴: "堖", 埘: "塒",
  堑: "塹", 墙: "牆", 壮: "壯", 声: "聲", 壳: "殼", 壶: "壺", 处: "處", 备: "備",
  复: "復", 够: "夠", 头: "頭", 夹: "夾", 夺: "奪", 奖: "獎", 奥: "奧", 奸: "姦",
  妆: "妝", 妇: "婦", 妈: "媽", 妩: "嫵", 姗: "姍", 姜: "姜", 娄: "婁", 娅: "婭",
  娇: "嬌", 娈: "孌", 娘: "娘", 娱: "娛", 婴: "嬰", 婵: "嬋", 嫒: "嬡", 嫔: "嬪",
  孙: "孫", 学: "學", 孪: "孿", 宁: "寧", 宝: "寶", 实: "實", 宠: "寵", 审: "審",
  宪: "憲", 宫: "宮", 宽: "寬", 宾: "賓", 寝: "寢", 对: "對", 寻: "尋", 导: "導",
  寿: "壽", 将: "將", 尔: "爾", 尘: "塵", 尝: "嘗", 尧: "堯", 尴: "尷", 尸: "屍",
  层: "層", 屉: "屜", 属: "屬", 岁: "歲", 岂: "豈", 岖: "嶇", 岗: "崗", 岘: "峴",
  岚: "嵐", 岛: "島", 岭: "嶺", 岳: "岳", 峡: "峽", 峦: "巒", 巅: "巔", 巩: "鞏",
  币: "幣", 帅: "帥", 师: "師", 帐: "帳", 带: "帶", 帧: "幀", 帮: "幫", 帱: "幬",
  干: "干", 并: "並", 广: "廣", 庄: "莊", 庆: "慶", 庐: "廬", 庑: "廡", 库: "庫",
  应: "應", 庙: "廟", 庞: "龐", 废: "廢", 开: "開", 异: "異", 弃: "棄", 张: "張",
  弥: "彌", 弯: "彎", 录: "錄", 彦: "彥", 彩: "彩", 彻: "徹", 征: "徵", 径: "徑",
  忆: "憶", 忏: "懺", 忧: "憂", 忾: "愾", 怀: "懷", 态: "態", 怂: "慫", 怜: "憐",
  总: "總", 恋: "戀", 恳: "懇", 恶: "惡", 恸: "慟", 恺: "愷", 恻: "惻", 悦: "悅",
  悬: "懸", 悭: "慳", 惊: "驚", 惧: "懼", 惨: "慘", 惩: "懲", 惫: "憊", 惬: "愜",
  惭: "慚", 惮: "憚", 惯: "慣", 愤: "憤", 愿: "願", 慑: "懾", 懒: "懶", 戏: "戲",
  战: "戰", 户: "戶", 扑: "撲", 执: "執", 扩: "擴", 扫: "掃", 扬: "揚", 扰: "擾",
  抚: "撫", 抛: "拋", 抟: "摶", 抠: "摳", 抡: "掄", 抢: "搶", 护: "護", 报: "報",
  担: "擔", 拟: "擬", 拢: "攏", 拣: "揀", 拥: "擁", 拦: "攔", 拧: "擰", 拨: "撥",
  择: "擇", 挂: "掛", 挚: "摯", 挛: "攣", 挜: "掗", 挝: "撾", 挞: "撻", 挟: "挾",
  挠: "撓", 挡: "擋", 挢: "撟", 挣: "掙", 挤: "擠", 挥: "揮", 挦: "撏", 挨: "挨",
  捞: "撈", 损: "損", 捡: "撿", 换: "換", 捣: "搗", 据: "據", 捻: "撚", 掷: "擲",
  掸: "撣", 掺: "摻", 揽: "攬", 揿: "撳", 搀: "攙", 搁: "擱", 搂: "摟", 搅: "攪",
  携: "攜", 摄: "攝", 摅: "攄", 摆: "擺", 摇: "搖", 摈: "擯", 摊: "攤", 撄: "攖",
  撑: "撐", 撵: "攆", 撷: "擷",撸: "擼", 撺: "攛", 擞: "擻", 攒: "攢", 敌: "敵",
  敛: "斂", 数: "數", 斋: "齋", 斓: "斕", 斗: "鬥", 断: "斷", 无: "無", 旧: "舊",
  时: "時", 昙: "曇", 昼: "晝", 显: "顯", 晋: "晉", 晒: "曬", 晓: "曉", 晕: "暈",
  暂: "暫", 暧: "曖", 术: "術", 机: "機", 杀: "殺", 杂: "雜", 权: "權", 条: "條",
  来: "來", 杨: "楊", 杰: "傑", 极: "極", 构: "構", 枞: "樅", 枢: "樞", 枣: "棗",
  枥: "櫪", 枧: "梘", 枨: "棖", 枪: "槍", 枫: "楓", 枭: "梟", 柜: "櫃", 柠: "檸",
  查: "查", 标: "標", 栈: "棧", 栉: "櫛", 栋: "棟", 栌: "櫨", 栎: "櫟", 栏: "欄",
  树: "樹", 栖: "棲", 样: "樣", 栾: "欒", 桠: "椏", 桡: "橈", 桢: "楨", 档: "檔",
  桤: "榿", 桥: "橋", 桦: "樺", 桧: "檜", 桨: "槳", 桩: "樁", 梦: "夢", 梼: "檮",
  梾: "棶", 检: "檢", 棂: "欞", 椁: "槨", 椟: "櫝", 椠: "槧", 椤: "欏", 椭: "橢",
  楼: "樓", 榄: "欖", 榇: "櫬", 榈: "櫚", 榉: "櫸", 槚: "檟", 槛: "檻", 槟: "檳",
  模: "模", 横: "橫", 樯: "檣", 樱: "櫻", 橥: "櫫", 橱: "櫥", 橼: "櫞", 檩: "檁",
  欢: "歡", 欤: "歟", 欧: "歐", 欲: "欲", 歼: "殲", 殁: "歿", 殇: "殤", 残: "殘",
  殒: "殞", 殓: "殮", 殚: "殫", 殡: "殯", 殴: "毆", 毁: "毀", 毕: "畢", 毙: "斃",
  毡: "氈", 气: "氣", 汇: "匯", 汉: "漢", 汤: "湯", 汹: "洶", 沟: "溝", 没: "沒",
  沣: "灃", 沤: "漚", 沥: "瀝", 沦: "淪", 沧: "滄", 沨: "渢", 沩: "溈", 沪: "滬",
  泞: "濘", 泪: "淚", 泶: "澩", 泷: "瀧", 泸: "瀘", 泺: "濼", 泻: "瀉", 泼: "潑",
  泽: "澤", 泾: "涇", 洁: "潔", 洒: "灑", 洼: "窪", 浅: "淺", 浆: "漿", 浇: "澆",
  浈: "湞", 浊: "濁", 测: "測", 浍: "澮", 济: "濟", 浏: "瀏", 浐: "滻", 浑: "渾",
  浒: "滸", 浓: "濃", 浔: "潯", 涛: "濤", 涝: "澇", 涞: "淶", 涟: "漣", 涠: "潿",
  涡: "渦", 涣: "渙", 涤: "滌", 润: "潤", 涧: "澗", 涨: "漲", 涩: "澀", 淀: "澱",
  渊: "淵", 渌: "淥", 渍: "漬", 渎: "瀆", 渐: "漸", 渑: "澠", 渔: "漁", 渖: "瀋",
  渗: "滲", 温: "溫", 游: "遊", 湾: "灣", 湿: "濕", 溃: "潰", 溅: "濺", 溆: "漵",
  溇: "漊", 滚: "滾", 滞: "滯", 滟: "灩", 滠: "灄", 满: "滿", 滢: "瀅", 滤: "濾",
  滥: "濫", 滦: "灤", 滨: "濱", 滩: "灘", 滪: "澦", 漓: "灕", 漤: "灠", 潆: "瀠",
  潇: "瀟", 潋: "瀲", 潍: "濰", 潜: "潛", 潴: "瀦", 澜: "瀾", 濑: "瀨", 灏: "灝",
  灭: "滅", 灯: "燈", 灵: "靈", 灾: "災", 灿: "燦", 炀: "煬", 炉: "爐", 炖: "燉",
  炜: "煒", 炝: "熗", 点: "點", 炼: "煉", 炽: "熾", 烁: "爍", 烂: "爛", 烃: "烴",
  烛: "燭", 烟: "煙", 烦: "煩", 烧: "燒", 烨: "燁", 烩: "燴", 烫: "燙", 烬: "燼",
  热: "熱", 焕: "煥", 焖: "燜", 焘: "燾", 煅: "煅", 煳: "煳", 熏: "燻", 爱: "愛",
  爷: "爺", 牵: "牽", 牍: "牘", 牦: "犛", 牺: "犧", 犊: "犢", 状: "狀", 犷: "獷",
  犸: "獁", 犹: "猶", 狈: "狽", 狞: "獰", 独: "獨", 狭: "狹", 狮: "獅", 狯: "獪",
  狰: "猙", 狱: "獄", 猃: "獫", 猎: "獵", 猕: "獼", 猡: "玀", 猪: "豬", 猫: "貓",
  献: "獻", 猬: "蝟", 玑: "璣", 玙: "璵", 玛: "瑪", 玮: "瑋", 环: "環", 现: "現",
  玱: "瑲", 玺: "璽", 珐: "琺", 珑: "瓏", 珰: "璫", 琏: "璉", 琐: "瑣", 琼: "瓊",
  瑶: "瑤", 瑷: "璦", 璎: "瓔", 瓒: "瓚", 瓯: "甌", 电: "電", 画: "畫", 畅: "暢",
  畴: "疇", 疖: "癤", 疗: "療", 疟: "瘧", 疠: "癘", 疡: "瘍", 疬: "癧", 疮: "瘡",
  疯: "瘋", 痈: "癰", 痉: "痙", 痒: "癢", 痖: "瘂", 痨: "癆", 痪: "瘓", 痫: "癇",
  瘅: "癉", 瘆: "瘮", 瘗: "瘞", 瘘: "瘺", 瘪: "癟", 瘫: "癱", 瘾: "癮", 瘿: "癭",
  癞: "癩", 癣: "癬", 皑: "皚", 皱: "皺", 皲: "皸", 盏: "盞", 盐: "鹽", 监: "監",
  盖: "蓋", 盗: "盜", 盘: "盤", 着: "著", 睁: "睜", 睐: "睞", 睑: "瞼", 瞒: "瞞",
  瞩: "矚", 矫: "矯", 矶: "磯", 矿: "礦", 码: "碼", 砖: "磚", 砗: "硨", 砚: "硯",
  砜: "碸", 砺: "礪", 砻: "礱", 砾: "礫", 础: "礎", 硕: "碩", 硖: "硤", 硗: "磽",
  硙: "磑", 硚: "礄", 确: "確", 碍: "礙", 碛: "磧", 碜: "磣", 礼: "禮", 祎: "禕",
  祢: "禰", 祯: "禎", 祷: "禱", 祸: "禍", 禀: "稟", 禄: "祿", 禅: "禪", 离: "離",
  秃: "禿", 秆: "稈", 种: "種", 积: "積", 称: "稱", 税: "稅", 稣: "穌", 稳: "穩",
  穑: "穡", 穷: "窮", 窃: "竊", 窍: "竅", 窎: "窵", 窑: "窯", 窜: "竄", 窝: "窩",
  窥: "窺", 窦: "竇", 竖: "豎", 竞: "競", 笃: "篤", 笋: "筍", 笔: "筆", 笕: "筧",
  笺: "箋", 笼: "籠", 签: "籤", 简: "簡", 箓: "籙", 箦: "簀", 箧: "篋", 箨: "籜",
  箩: "籮", 箪: "簞", 箫: "簫", 篑: "簣", 篓: "簍", 篮: "籃", 篱: "籬", 簖: "籪",
  籁: "籟", 籴: "糴", 类: "類", 粜: "糶", 粝: "糲", 粤: "粵", 粪: "糞", 粮: "糧",
  糁: "糝", 糇: "餱", 糖: "糖", 糟: "糟", 糠: "糠", 系: "系", 紧: "緊", 累: "累",
  絷: "縶", 綦: "綦", 纟: "糹", 纠: "糾", 红: "紅", 纣: "紂", 纤: "纖", 约: "約",
  级: "級", 纨: "紈", 纩: "纊", 纪: "紀", 纫: "紉", 纬: "緯", 纭: "紜", 纯: "純",
  纰: "紕", 纱: "紗", 纲: "綱", 纳: "納", 纵: "縱", 纶: "綸", 纷: "紛", 纸: "紙",
  纹: "紋", 纺: "紡", 纽: "紐", 纾: "紓", 线: "線", 绀: "紺", 绁: "紲", 绂: "紱",
  练: "練", 组: "組", 绅: "紳", 细: "細", 织: "織", 终: "終", 绉: "縐", 绊: "絆",
  绋: "紼", 绌: "絀", 绍: "紹", 绎: "繹", 经: "經", 绐: "紿", 绑: "綁", 绒: "絨",
  结: "結", 绔: "絝", 绕: "繞", 绘: "繪", 给: "給", 绚: "絢", 绛: "絳", 络: "絡",
  绝: "絕", 绞: "絞", 统: "統", 绠: "綆", 绡: "綃", 绢: "絹", 绣: "繡", 绥: "綏",
  绦: "絛", 继: "繼", 绨: "綈", 绩: "績", 绪: "緒", 绫: "綾", 绬: "緓", 续: "續",
  绮: "綺", 绯: "緋", 绰: "綽", 绱: "緔", 绲: "緄", 绳: "繩", 维: "維", 绵: "綿",
  绶: "綬", 绷: "繃", 绸: "綢", 绹: "綯", 绺: "綹", 绻: "綣", 综: "綜", 绽: "綻",
  绾: "綰", 绿: "綠", 缀: "綴", 缁: "緇", 缂: "緙", 缃: "緗", 缄: "緘", 缅: "緬",
  缆: "纜", 缇: "緹", 缈: "緲", 缉: "緝", 缊: "縕", 缋: "繢", 缌: "緦", 缍: "綞",
  缎: "緞", 缏: "緶", 缑: "緱", 缒: "縋", 缓: "緩", 缔: "締", 缕: "縷", 编: "編",
  缗: "緡", 缘: "緣", 缙: "縉", 缚: "縛", 缛: "縟", 缜: "縝", 缝: "縫", 缟: "縞",
  缠: "纏", 缡: "縭", 缢: "縊", 缣: "縑", 缤: "繽", 缥: "縹", 缦: "縵", 缧: "縲",
  缨: "纓", 缩: "縮", 缪: "繆", 缫: "繅", 缬: "纈", 缭: "繚", 缮: "繕", 缯: "繒",
  缰: "韁", 缱: "繾", 缲: "繰", 缳: "繯", 缴: "繳", 缵: "纘", 罂: "罌", 网: "網",
  罗: "羅", 罚: "罰", 罢: "罷", 罩: "罩", 罴: "羆", 羁: "羈", 羟: "羥", 羡: "羨",
  翘: "翹", 耢: "耮", 耧: "耬", 耸: "聳", 耻: "恥", 聂: "聶", 聋: "聾", 职: "職",
  联: "聯", 聩: "聵", 聪: "聰", 肃: "肅", 肠: "腸", 肤: "膚", 肮: "骯", 肴: "餚",
  肾: "腎", 肿: "腫", 胀: "脹", 胁: "脅", 胆: "膽", 胜: "勝", 胧: "朧", 胨: "腖",
  胪: "臚", 胫: "脛", 胶: "膠", 脉: "脈", 脍: "膾", 脏: "臟", 脐: "臍", 脑: "腦",
  脓: "膿", 脔: "臠", 脚: "腳", 脱: "脫", 脶: "腡", 脸: "臉", 腊: "臘", 腘: "膕",
  腭: "齶", 腻: "膩", 腾: "騰", 膑: "臏", 臜: "臢", 舆: "輿", 舣: "艤", 舰: "艦",
  舱: "艙", 艰: "艱", 艳: "艷", 艺: "藝", 节: "節", 芈: "羋", 芗: "薌", 芜: "蕪",
  芦: "蘆", 苁: "蓯", 苇: "葦", 苈: "藶", 苋: "莧", 苌: "萇", 苍: "蒼", 苎: "苧",
  苏: "蘇", 苹: "蘋", 范: "範", 茎: "莖", 茏: "蘢", 茑: "蔦", 茔: "塋", 茕: "煢",
  茧: "繭", 荆: "荊", 荐: "薦", 荙: "薘", 荚: "莢", 荛: "蕘", 荜: "蓽", 荞: "蕎",
  荟: "薈", 荠: "薺", 荡: "蕩", 荣: "榮", 荤: "葷", 荥: "滎", 荦: "犖", 荧: "熒",
  荨: "蕁", 荩: "藎", 荪: "蓀", 荫: "蔭", 荬: "蕒", 荭: "葒", 荮: "葤", 药: "藥",
  莅: "蒞", 莲: "蓮", 莳: "蒔", 莴: "萵", 莶: "薟", 获: "獲", 莸: "蕕", 莹: "瑩",
  莺: "鶯", 萝: "蘿", 萤: "螢", 营: "營", 萦: "縈", 萧: "蕭", 萨: "薩", 葱: "蔥",
  蒇: "蕆", 蒉: "蕢", 蒋: "蔣", 蒌: "蔞", 蓝: "藍", 蓟: "薊", 蓠: "蘺", 蓣: "蕷",
  蓦: "驀", 蔷: "薔", 蔹: "蘞", 蔺: "藺", 蕲: "蘄", 蕴: "蘊", 薮: "藪", 藓: "蘚",
  虏: "虜", 虑: "慮", 虚: "虛", 虫: "蟲", 虬: "虯", 虮: "蟣", 虱: "蝨", 虽: "雖",
  虾: "蝦", 虿: "蠆", 蚀: "蝕", 蚁: "蟻", 蚂: "螞", 蚕: "蠶", 蚬: "蜆", 蛊: "蠱",
  蛎: "蠣", 蛏: "蟶", 蛮: "蠻", 蛰: "蟄", 蛱: "蛺", 蛲: "蟯", 蛳: "螄", 蛴: "蠐",
  蜕: "蛻", 蜗: "蝸", 蝇: "蠅", 蝈: "蟈", 蝉: "蟬", 蝎: "蠍", 蝼: "螻", 蝾: "蠑",
  螀: "螿", 螨: "蟎", 蟏: "蠨", 衅: "釁", 衔: "銜", 补: "補", 表: "表", 衬: "襯",
  衮: "袞", 袄: "襖", 袅: "裊", 袜: "襪", 袭: "襲", 袯: "襏", 装: "裝", 裆: "襠",
  裢: "褳", 裣: "襝", 裤: "褲", 褛: "褸", 褴: "襤", 西: "西", 见: "見", 观: "觀",
  规: "規", 觅: "覓", 视: "視", 觇: "覘", 览: "覽", 觉: "覺", 觊: "覬", 觋: "覡",
  觌: "覿", 觎: "覦", 觏: "覯", 觐: "覲", 觑: "覷", 觞: "觴", 触: "觸", 言: "言",
  誉: "譽", 誊: "謄", 讠: "訁", 计: "計", 订: "訂", 讣: "訃", 认: "認", 讥: "譏",
  讦: "訐", 讧: "訌", 讨: "討", 让: "讓", 讪: "訕", 讫: "訖", 训: "訓", 议: "議",
  讯: "訊", 记: "記", 讲: "講", 讳: "諱", 讴: "謳", 讵: "詎", 讶: "訝", 讷: "訥",
  许: "許", 讹: "訛", 论: "論", 讼: "訟", 讽: "諷", 设: "設", 访: "訪", 诀: "訣",
  证: "證", 诂: "詁", 诃: "訶", 评: "評", 诅: "詛", 识: "識", 诈: "詐", 诉: "訴",
  诊: "診", 诋: "詆", 诌: "謅", 词: "詞", 诎: "詘", 诏: "詔", 诐: "詖", 译: "譯",
  诒: "詒", 诓: "誆", 诔: "誄", 试: "試", 诖: "詿", 诗: "詩", 诘: "詰", 诙: "詼",
  诚: "誠", 诛: "誅", 诜: "詵", 话: "話", 诞: "誕", 诟: "詬", 诠: "詮", 诡: "詭",
  询: "詢", 诣: "詣", 诤: "諍", 该: "該", 详: "詳", 诧: "詫", 诨: "諢", 诩: "詡",
  诫: "誡", 诬: "誣", 语: "語", 诮: "誚", 误: "誤", 诰: "誥", 诱: "誘", 诲: "誨",
  诳: "誑", 说: "說", 诵: "誦", 诶: "誒", 请: "請", 诸: "諸", 诹: "諏", 诺: "諾",
  读: "讀", 诼: "諑", 诽: "誹", 课: "課", 诿: "諉", 谀: "諛", 谁: "誰", 谂: "諗",
  调: "調", 谄: "諂", 谅: "諒", 谆: "諄", 谇: "誶", 谈: "談", 谊: "誼", 谋: "謀",
  谌: "諶", 谍: "諜", 谎: "謊", 谏: "諫", 谐: "諧", 谑: "謔", 谒: "謁", 谓: "謂",
  谔: "諤", 谕: "諭", 谖: "諼", 谗: "讒", 谘: "諮", 谙: "諳", 谚: "諺", 谛: "諦",
  谜: "謎", 谝: "諞", 谞: "諝", 谟: "謨", 谠: "讜", 谡: "謖", 谢: "謝", 谣: "謠",
  谤: "謗", 谥: "諡", 谦: "謙", 谧: "謐", 谨: "謹", 谩: "謾", 谪: "謫", 谫: "譾",
  谬: "謬", 谭: "譚", 谮: "譖", 谯: "譙", 谰: "讕", 谱: "譜", 谲: "譎", 谳: "讞",
  谴: "譴", 谵: "譫", 谶: "讖", 贝: "貝", 贞: "貞", 负: "負", 贡: "貢", 财: "財",
  责: "責", 贤: "賢", 败: "敗", 账: "賬", 货: "貨", 质: "質", 贩: "販", 贪: "貪",
  贫: "貧", 贬: "貶", 购: "購", 贮: "貯", 贯: "貫", 贰: "貳", 贱: "賤", 贲: "賁",
  贳: "貰", 贴: "貼", 贵: "貴", 贶: "貺", 贷: "貸", 贸: "貿", 费: "費", 贺: "賀",
  贻: "貽", 贼: "賊", 贽: "贄", 贾: "賈", 贿: "賄", 赀: "貲", 赁: "賃", 赂: "賂",
  赃: "贓", 资: "資", 赅: "賅", 赆: "贐", 赇: "賕", 赈: "賑", 赉: "賚", 赊: "賒",
  赋: "賦", 赌: "賭", 赍: "齎", 赎: "贖", 赏: "賞", 赐: "賜", 赓: "賡", 赔: "賠",
  赕: "賧", 赖: "賴", 赗: "賵", 赘: "贅", 赙: "賻", 赚: "賺", 赛: "賽", 赜: "賾",
  赝: "贗", 赞: "贊", 赠: "贈", 赡: "贍", 赢: "贏", 赣: "贛", 赵: "趙", 赶: "趕",
  趋: "趨", 趱: "趲", 跃: "躍", 跄: "蹌", 跞: "躒", 践: "踐", 跷: "蹺", 跸: "蹕",
  跹: "躚", 跻: "躋", 踊: "踴", 踌: "躊", 踪: "蹤", 踬: "躓", 踯: "躑", 蹑: "躡",
  蹒: "蹣", 蹰: "躕", 蹿: "躥", 躏: "躪", 躜: "躦", 车: "車", 轧: "軋", 轨: "軌",
  轩: "軒", 轪: "軑", 轫: "軔", 转: "轉", 轭: "軛", 轮: "輪", 软: "軟", 轰: "轟",
  轱: "軲", 轲: "軻", 轳: "轤", 轴: "軸", 轵: "軹", 轶: "軼", 轷: "軤", 轸: "軫",
  轹: "轢", 轺: "軺", 轻: "輕", 轼: "軾", 载: "載", 轾: "輊", 轿: "轎", 辁: "輇",
  辂: "輅", 较: "較", 辄: "輒", 辅: "輔", 辆: "輛", 辇: "輦", 辈: "輩", 辉: "輝",
  辊: "輥", 辋: "輞", 辌: "輬", 辍: "輟", 辎: "輜", 辏: "輳", 辐: "輻", 辑: "輯",
  输: "輸", 辔: "轡", 辕: "轅", 辖: "轄", 辗: "輾", 辙: "轍", 辚: "轔", 辞: "辭",
  辟: "闢", 辩: "辯", 辫: "辮", 边: "邊", 辽: "遼", 达: "達", 迁: "遷", 过: "過",
  运: "運", 还: "還", 这: "這", 进: "進", 远: "遠", 违: "違", 连: "連", 迟: "遲",
  适: "適", 选: "選", 逊: "遜", 递: "遞", 逻: "邏", 遗: "遺", 遥: "遙", 邓: "鄧",
  邝: "鄺", 邬: "鄔", 邮: "郵", 邹: "鄒", 邺: "鄴", 邻: "鄰", 郁: "鬱", 郏: "郟",
  郐: "鄶", 郑: "鄭", 郓: "鄆", 郦: "酈", 郧: "鄖", 郸: "鄲", 酝: "醞", 酦: "醱",
  酱: "醬", 酽: "釅", 酾: "釃", 酿: "釀", 释: "釋", 里: "裡", 鉴: "鑒", 钅: "釒",
  钆: "釓", 钇: "釔", 针: "針", 钉: "釘", 钊: "釗", 钋: "釙", 钌: "釕", 钍: "釷",
  钎: "釺", 钏: "釧", 钐: "釤", 钒: "釩", 钓: "釣", 钔: "鍆", 钕: "釹", 钖: "鍚",
  钗: "釵", 钘: "鈃", 钙: "鈣", 钚: "鈈", 钛: "鈦", 钜: "鉅", 钝: "鈍", 钞: "鈔",
  钟: "鐘", 钠: "鈉", 钡: "鋇", 钢: "鋼", 钣: "鈑", 钤: "鈐", 钥: "鑰", 钦: "欽",
  钧: "鈞", 钨: "鎢", 钩: "鉤", 钪: "鈧", 钫: "鈁", 钬: "鈥", 钭: "鈄", 钮: "鈕",
  钯: "鈀", 钰: "鈺", 钱: "錢", 钲: "鉦", 钳: "鉗", 钴: "鈷", 钵: "缽", 钶: "鈳",
  钷: "鉕", 钸: "鈽", 钹: "鈸", 钺: "鉞", 钻: "鑽", 钼: "鉬", 钽: "鉭", 钾: "鉀",
  钿: "鈿", 铀: "鈾", 铁: "鐵", 铂: "鉑", 铃: "鈴", 铄: "鑠", 铅: "鉛", 铆: "鉚",
  铈: "鈰", 铉: "鉉", 铊: "鉈", 铋: "鉍", 铌: "鈮", 铍: "鈹", 铎: "鐸", 铐: "銬",
  铑: "銠", 铒: "鉺", 铕: "銪", 铗: "鋏", 铘: "鋣", 铙: "鐃", 铚: "銍", 铛: "鐺",
  铜: "銅", 铝: "鋁", 铞: "銱", 铟: "銦", 铠: "鎧", 铡: "鍘", 铢: "銖", 铣: "銑",
  铤: "鋌", 铥: "銩", 铦: "銛", 铧: "鏵", 铨: "銓", 铩: "鎩", 铪: "鉿", 铫: "銚",
  铬: "鉻", 铭: "銘", 铮: "錚", 铯: "銫", 铰: "鉸", 铱: "銥", 铲: "鏟", 铳: "銃",
  铴: "鐋", 铵: "銨", 银: "銀", 铷: "銣", 铸: "鑄", 铹: "鐒", 铺: "鋪", 铻: "鋙",
  铼: "錸", 铽: "鋱", 链: "鏈", 铿: "鏗", 销: "銷", 锁: "鎖", 锂: "鋰", 锃: "鋥",
  锄: "鋤", 锅: "鍋", 锆: "鋯", 锇: "鋨", 锈: "鏽", 锉: "銼", 锊: "鋝", 锋: "鋒",
  锌: "鋅", 锍: "鋶", 锎: "鐦", 锏: "鐧", 锐: "銳", 锑: "銻", 锒: "鋃", 锓: "鋟",
  锔: "鋦", 锕: "錒", 锖: "錆", 锗: "鍺", 锘: "鍩", 错: "錯", 锚: "錨", 锛: "錛",
  锜: "錡", 锝: "鍀", 锞: "錁", 锟: "錕", 锠: "錩", 锡: "錫", 锢: "錮", 锣: "鑼",
  锤: "錘", 锥: "錐", 锦: "錦", 锧: "鑕", 锨: "鍁", 锩: "錈", 锫: "錇", 锬: "錟",
  锭: "錠", 键: "鍵", 锯: "鋸", 锰: "錳", 锱: "錙", 锲: "鍥", 锴: "鍇", 锵: "鏘",
  锶: "鍶", 锷: "鍔", 锸: "鍤", 锹: "鍬", 锺: "鍾", 锻: "鍛", 锼: "鎪", 锾: "鍰",
  锿: "鎄", 镀: "鍍", 镁: "鎂", 镂: "鏤", 镄: "鐨", 镅: "鎇", 镆: "鏌", 镇: "鎮",
  镉: "鎘", 镊: "鑷", 镌: "鐫", 镍: "鎳", 镎: "鎿", 镏: "鎦", 镐: "鎬", 镑: "鎊",
  镒: "鎰", 镓: "鎵", 镔: "鑌", 镕: "鎔", 镖: "鏢", 镗: "鏜", 镘: "鏝", 镙: "鏍",
  镚: "鏰", 镛: "鏞", 镜: "鏡", 镝: "鏑", 镞: "鏃", 镟: "鏇", 镡: "鐔", 镢: "鐝",
  镣: "鐐", 镤: "鏷", 镥: "鑥", 镦: "鐓", 镧: "鑭", 镨: "鐠", 镩: "鑹", 镪: "鏹",
  镫: "鐙", 镬: "鑊", 镭: "鐳", 镮: "鐶", 镯: "鐲", 镰: "鐮", 镱: "鐿", 镲: "鑔",
  镳: "鑣", 镴: "鑞", 长: "長", 门: "門", 闩: "閂", 闪: "閃", 闫: "閆", 闭: "閉",
  问: "問", 闯: "闖", 闰: "閏", 闱: "闈", 闲: "閒", 闳: "閎", 间: "間", 闵: "閔",
  闶: "閌", 闷: "悶", 闸: "閘", 闹: "鬧", 闺: "閨", 闻: "聞", 闼: "闥", 闽: "閩",
  闾: "閭", 阀: "閥", 阁: "閣", 阂: "閡", 阃: "閫", 阄: "鬮", 阅: "閱", 阆: "閬",
  阇: "闍", 阈: "閾", 阉: "閹", 阊: "閶", 阋: "鬩", 阌: "閿", 阍: "閽", 阎: "閻",
  阏: "閼", 阐: "闡", 阑: "闌", 阒: "闃", 阔: "闊", 阕: "闋", 阖: "闔", 阗: "闐",
  阘: "闒", 阙: "闕", 阚: "闞", 队: "隊", 阳: "陽", 阴: "陰", 阵: "陣", 阶: "階",
  际: "際", 陆: "陸", 陇: "隴", 陈: "陳", 陉: "陘", 陕: "陝", 陧: "隉", 陨: "隕",
  险: "險", 随: "隨", 隐: "隱", 隶: "隸", 难: "難", 雏: "雛", 雕: "雕", 雾: "霧",
  霁: "霽", 霉: "黴", 靓: "靚", 静: "靜", 靥: "靨", 鞑: "韃", 鞒: "鞽", 鞯: "韉",
  韦: "韋", 韧: "韌", 韩: "韓", 韪: "韙", 韫: "韞", 韬: "韜", 韵: "韻", 页: "頁",
  顶: "頂", 顷: "頃", 顸: "頇", 项: "項", 顺: "順", 须: "須", 顼: "頊", 顽: "頑",
  顾: "顧", 顿: "頓", 颀: "頎", 颁: "頒", 颂: "頌", 颃: "頏", 预: "預", 颅: "顱",
  领: "領", 颇: "頗", 颈: "頸", 颉: "頡", 颊: "頰", 颋: "頲", 颌: "頜", 颍: "潁",
  颎: "熲", 颏: "頦", 颐: "頤", 频: "頻", 颓: "頹", 颔: "頷", 颖: "穎", 颗: "顆",
  题: "題", 颙: "顒", 颚: "顎", 颛: "顓", 颜: "顏", 额: "額", 颞: "顳", 颟: "顢",
  颠: "顛", 颡: "顙", 颢: "顥", 颤: "顫", 颥: "顬", 颦: "顰", 颧: "顴", 风: "風",
  飏: "颺", 飐: "颭", 飑: "颮", 飒: "颯", 飓: "颶", 飔: "颸", 飕: "颼", 飖: "颻",
  飘: "飄", 飙: "飆", 飚: "飆", 飞: "飛", 饣: "飠", 饥: "飢", 饤: "飣", 饧: "餳",
  饨: "飩", 饩: "餼", 饪: "飪", 饫: "飫", 饬: "飭", 饭: "飯", 饮: "飲", 饯: "餞",
  饰: "飾", 饱: "飽", 饲: "飼", 饳: "飿", 饴: "飴", 饵: "餌", 饶: "饒", 饷: "餉",
  饸: "餄", 饹: "餎", 饺: "餃", 饻: "餏", 饼: "餅", 饽: "餑", 饿: "餓", 馁: "餒",
  馂: "餕", 馃: "餜", 馄: "餛", 馅: "餡", 馆: "館", 馇: "餷", 馈: "饋", 馊: "餿",
  馋: "饞", 馍: "饃", 馏: "餾", 馐: "饈", 馑: "饉", 馒: "饅", 马: "馬", 驭: "馭",
  驮: "馱", 驯: "馴", 驰: "馳", 驱: "驅", 驲: "馹", 驳: "駁", 驴: "驢", 驵: "駔",
  驶: "駛", 驷: "駟", 驸: "駙", 驹: "駒", 驺: "騶", 驻: "駐", 驼: "駝", 驽: "駑",
  驾: "駕", 驿: "驛", 骀: "駘", 骁: "驍", 骂: "罵", 骄: "驕", 骅: "驊", 骆: "駱",
  骇: "駭", 骈: "駢", 骉: "驫", 骊: "驪", 骋: "騁", 验: "驗", 骍: "騂", 骎: "駸",
  骏: "駿", 骐: "騏", 骑: "騎", 骒: "騍", 骓: "騅", 骖: "驂", 骗: "騙", 骘: "騭",
  骙: "騤", 骚: "騷", 骛: "騖", 骜: "驁", 骝: "騮", 骞: "騫", 骟: "騸", 骠: "驃",
  骡: "騾", 骢: "驄", 骣: "驏", 骤: "驟", 骥: "驥", 骦: "驦", 骧: "驤", 髅: "髏",
  髋: "髖", 髌: "髕", 鬓: "鬢", 魇: "魘", 鱼: "魚", 鱿: "魷", 鲁: "魯", 鲂: "魴",
  鲃: "䰾", 鲅: "鮁", 鲆: "鮃", 鲇: "鯰", 鲈: "鱸", 鲋: "鮒", 鲍: "鮑", 鲎: "鱟",
  鲐: "鮐", 鲑: "鮭", 鲒: "鮚", 鲔: "鮪", 鲕: "鮞", 鲚: "鱭", 鲛: "鮫", 鲜: "鮮",
  鲞: "鯗", 鲟: "鱘", 鲠: "鯁", 鲡: "鱺", 鲢: "鰱", 鲣: "鰹", 鲤: "鯉", 鲥: "鰣",
  鲦: "鰷", 鲧: "鯀", 鲨: "鯊", 鲩: "鯇", 鲫: "鯽", 鲭: "鯖", 鲮: "鯪", 鲰: "鯫",
  鲱: "鯡", 鲲: "鯤", 鲳: "鯧", 鲴: "鯝", 鲵: "鯢", 鲶: "鯰", 鲷: "鯛", 鲸: "鯨",
  鲻: "鯔", 鲼: "鱝", 鲽: "鰈", 鳃: "鰓", 鳄: "鱷", 鳅: "鰍", 鳆: "鰒", 鳇: "鰉",
  鳊: "鯿", 鳋: "鰠", 鳌: "鰲", 鳍: "鰭", 鳎: "鰨", 鳏: "鰥", 鳐: "鰩", 鳓: "鰳",
  鳔: "鰾", 鳕: "鱈", 鳖: "鱉", 鳗: "鰻", 鳘: "鰵", 鳙: "鱅", 鳜: "鱖", 鳝: "鱔",
  鳞: "鱗", 鳟: "鱒", 鳢: "鱧", 鸟: "鳥", 鸠: "鳩", 鸡: "雞", 鸢: "鳶", 鸣: "鳴",
  鸥: "鷗", 鸦: "鴉", 鸧: "鶬", 鸨: "鴇", 鸩: "鴆", 鸪: "鴣", 鸫: "鶇", 鸬: "鸕",
  鸭: "鴨", 鸮: "鴞", 鸯: "鴦", 鸰: "鴒", 鸱: "鴟", 鸲: "鴝", 鸳: "鴛", 鸴: "鷽",
  鸵: "鴕", 鸶: "鷥", 鸷: "鷙", 鸸: "鴯", 鸹: "鴰", 鸺: "鵂", 鸻: "鴴", 鸼: "鵃",
  鸽: "鴿", 鸾: "鸞", 鹁: "鵓", 鹂: "鸝", 鹄: "鵠", 鹅: "鵝", 鹆: "鵒", 鹇: "鷳",
  鹈: "鵜", 鹉: "鵡", 鹊: "鵲", 鹋: "鶓", 鹌: "鵪", 鹎: "鵯", 鹏: "鵬", 鹑: "鶉",
  鹕: "鶘", 鹗: "鶚", 鹘: "鶻", 鹚: "鷀", 鹛: "鶥", 鹜: "鶩", 鹞: "鷂", 鹟: "鶲",
  鹠: "鶹", 鹡: "鶺", 鹣: "鶼", 鹤: "鶴", 鹥: "鷖", 鹦: "鸚", 鹧: "鷓", 鹨: "鷚",
  鹩: "鷯", 鹪: "鷦", 鹫: "鷲", 鹬: "鷸", 鹭: "鷺", 鹯: "鸇", 鹰: "鷹", 鹱: "鸌",
  鹳: "鸛", 鹾: "鹺", 麦: "麥", 麸: "麩", 黄: "黃", 黉: "黌", 黩: "黷", 黪: "黲",
  黾: "黽", 鼋: "黿", 鼍: "鼉", 鼹: "鼴", 齐: "齊", 齑: "齏", 齿: "齒", 龀: "齔",
  龃: "齟", 龄: "齡", 龅: "齙", 龆: "齠", 龇: "齜", 龈: "齦", 龉: "齬", 龊: "齪",
  龋: "齲", 龌: "齷", 龙: "龍", 龚: "龔", 龛: "龕",
};

export function toTraditional(input: string): string {
  let output = input;
  for (const [from, to] of Object.entries(TRADITIONAL_PHRASES)) {
    output = output.split(from).join(to);
  }
  return Array.from(output).map((char) => TRADITIONAL_CHARS[char] || char).join("");
}

export function t(lang: Lang, key: DictKey): string {
  const entry = DICT[key];
  if (!entry) return key;
  if (lang === "zh-TW") return toTraditional(entry.zh) || key;
  return entry[lang] || entry.zh || key;
}

// ===== Hook =====

const listeners: Set<() => void> = new Set();

function notifyChange() {
  for (const l of listeners) l();
}

export function getStoredLang(): Lang {
  if (typeof window === "undefined") return DEFAULT_LANG;
  const v = window.localStorage.getItem(STORAGE_KEY);
  if (v === "zh" || v === "zh-TW" || v === "en") return v;
  // 探测浏览器语言
  const nav = window.navigator?.language?.toLowerCase() || "";
  if (nav.startsWith("zh-tw") || nav.startsWith("zh-hk") || nav.startsWith("zh-mo")) return "zh-TW";
  if (nav.startsWith("en")) return "en";
  return DEFAULT_LANG;
}

function applyDocumentLang(lang: Lang) {
  document.documentElement.lang = lang === "en" ? "en" : lang === "zh-TW" ? "zh-Hant-TW" : "zh-CN";
  document.documentElement.dataset.lang = lang;
}

export function setStoredLang(lang: Lang) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, lang);
  applyDocumentLang(lang);
  notifyChange();
}

export function useLang(): Lang {
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  useEffect(() => {
    const current = getStoredLang();
    setLang(current);
    applyDocumentLang(current);
    const cb = () => {
      const next = getStoredLang();
      setLang(next);
      applyDocumentLang(next);
    };
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  }, []);
  return lang;
}

export function useSetLang() {
  return useCallback((lang: Lang) => {
    setStoredLang(lang);
  }, []);
}
