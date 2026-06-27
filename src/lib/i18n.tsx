"use client";

// 轻量中英双语切换
// - 不改路由 (用 localStorage 持久化,默认 zh)
// - 字典集中,各页 import 用
// - 解读不强求翻译 (英文 UI 调 mock,内容仍中文,提示用户)
//
// 用法:
//   import { useLang, t } from "@/lib/i18n";
//   const lang = useLang();
//   return <h1>{t(lang, "home.hero.title")}</h1>;

import { useEffect, useState, useCallback } from "react";

export type Lang = "zh" | "en";

const STORAGE_KEY = "mingli_lang";
const DEFAULT_LANG: Lang = "zh";

export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: "zh", label: "中文", short: "中" },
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
    zh: "面向懂命理的海外华人,中英双语,微信扫码登录,本地文化 + 全球视野。",
    en: "Made for overseas Chinese who value tradition — bilingual, WeChat login, global access.",
  },
  "home.pricing": {
    zh: "起卦免费,试读前 30% 解读 · 解锁完整解读 ¥29.9 起",
    en: "Casting is free. Preview 30% of the AI reading. Unlock full reading from ¥29.9",
  },

  // ----- 6 工具卡 (在主页) -----
  "tool.hexagram.title": { zh: "周易六爻", en: "I Ching" },
  "tool.hexagram.subtitle": { zh: "问事起卦", en: "Cast for Answers" },
  "tool.hexagram.desc": {
    zh: "三枚铜钱问吉凶,六爻排盘定乾坤。结合卦辞爻辞与倪海厦注解,看当下进退取舍。",
    en: "Three coins, six lines, full judgement. Combines hexagram text with Ni Hai-Xia's commentary.",
  },
  "tool.qian.title": { zh: "灵签", en: "Fortune Sticks" },
  "tool.qian.subtitle": { zh: "心诚则灵", en: "Sincere Heart" },
  "tool.qian.desc": {
    zh: "50 经典签诗 · 摇签筒 · AI 解签。问一段感情、问一个决定、问一段前程。",
    en: "50 classic stick poems · shake the cylinder · AI interpretation. For love, decisions, future.",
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
    zh: "基于生辰八字喜用神 + 三才五格 + 汉字五行库,给新生儿起一个有根的名字。",
    en: "Based on baby's Ba Zi + three talents & five grids + five-element character database.",
  },
  "tool.yinyuan.title": { zh: "红线测算", en: "Red Line Reading" },
  "tool.yinyuan.subtitle": { zh: "你的正缘画像", en: "Your Destined Match" },
  "tool.yinyuan.desc": {
    zh: "八字 + 五行 + 流年 → AI 解读你的正缘长什么样、何时相遇、如何把握。",
    en: "Bazi + Five Element + yearly fortune → AI reads your destined match, when you'll meet, how to invite luck.",
  },
  "tool.fengshui.title": { zh: "家居风水", en: "Home Feng Shui" },
  "tool.fengshui.subtitle": { zh: "八宅命卦", en: "Bazhai Ming Gua" },
  "tool.fengshui.desc": {
    zh: "你的命卦 + 宜居方位 + 四吉四凶方。基于传统八宅明镜 + AI 堪舆解读。",
    en: "Your ming gua + ideal home orientation + 4 auspicious + 4 inauspicious directions. Based on Bazhai Mirror + AI reading.",
  },
  "tool.dream.title": { zh: "周公解梦", en: "Dream Interpretation" },
  "tool.dream.subtitle": { zh: "AI 梦境解读", en: "AI Dream Analysis" },
  "tool.dream.desc": {
    zh: "传统周公解梦 + 现代心理学 AI 解读。输入梦境,获取 800-1200 字深度解读。",
    en: "Traditional Zhou Gong + modern psychology. Type your dream, get 800-1200 word deep reading.",
  },
  "tool.huangli.title": { zh: "今日黄历", en: "Daily Almanac" },
  "tool.huangli.subtitle": { zh: "免费查宜忌", en: "Free Daily Lookup" },
  "tool.huangli.desc": {
    zh: "今日黄历查询 · 宜忌 + 时辰 + 冲煞 + 28 宿 + 彭祖百忌。",
    en: "Today's Chinese almanac. Yiji, time luck, clashes, 28 lunar mansions, Pengzu taboos.",
  },
  "tool.daily.title": { zh: "每日一签", en: "Daily Fortune" },
  "tool.daily.subtitle": { zh: "免费每日运势", en: "Free Daily Reading" },
  "tool.daily.desc": {
    zh: "每天一签,问卦 mingli 给你今日的运势。50 经典签诗 + 每日解读,免费查看。",
    en: "A new stick every day. Free daily reading from 50 classic stick poems.",
  },
  "tool.my.title": { zh: "我的解读", en: "My Readings" },
  "tool.my.subtitle": { zh: "历史记录", en: "History" },
  "tool.my.desc": {
    zh: "查看你的所有起卦、解签、排盘记录,登录后可永久保存。",
    en: "All your readings, saved forever once you sign in.",
  },

  // ----- 各工具页头部 -----
  "page.hexagram.title": { zh: "周易六爻", en: "I Ching — Six Lines" },
  "page.hexagram.subtitle": {
    zh: "三枚铜钱起卦 · AI 智能解读 · 倪海厦注解",
    en: "Three-coin cast · AI reading · Ni Hai-Xia commentary",
  },
  "page.hexagram.qPlaceholder": {
    zh: "例: 下周该跳槽吗? / 这段感情要不要继续?",
    en: "e.g. Should I switch jobs? / Continue this relationship?",
  },
  "page.hexagram.castBtn": { zh: "🙏 心诚则灵 · 起卦", en: "🙏 Cast Hexagram" },
  "page.hexagram.aiBtn": { zh: "✨ AI 智能解读", en: "✨ AI Reading" },
  "page.hexagram.aiNote": {
    zh: "AI 解读为中文 (英文 UI 暂不翻译解读内容)",
    en: "AI readings are in Chinese. UI is bilingual but reading content is currently Chinese-only.",
  },

  "page.qian.title": { zh: "灵签", en: "Fortune Sticks" },
  "page.qian.subtitle": {
    zh: "50 经典签诗 · 摇签筒 · AI 解签",
    en: "50 classic stick poems · shake · AI interpretation",
  },
  "page.qian.qPlaceholder": {
    zh: "例: 近期事业运势如何? / 这段感情要不要继续?",
    en: "e.g. Career outlook? / Continue this relationship?",
  },
  "page.qian.drawBtn": { zh: "🙏 心诚则灵 · 求签", en: "🙏 Draw Fortune Stick" },
  "page.qian.aiBtn": { zh: "✨ AI 智能解签", en: "✨ AI Interpretation" },
  "page.qian.shaking": { zh: "签筒摇动中...", en: "Shaking the cylinder..." },

  "page.ziwei.title": { zh: "紫微命盘", en: "Zi Wei Chart" },
  "page.ziwei.subtitle": {
    zh: "十二宫位 · 十四主星 · 四化飞星",
    en: "12 palaces · 14 main stars · four transformations",
  },
  "page.ziwei.castBtn": { zh: "☷ 排出命盘", en: "☷ Cast Chart" },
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
    zh: "基于生辰八字喜用神 + 三才五格 + 汉字五行",
    en: "Ba Zi + three talents & five grids + five-element characters",
  },
  "page.naming.surnameLabel": { zh: "姓氏", en: "Surname" },
  "page.naming.surnamePh": { zh: "例: 王 / 李 / 张", en: "e.g. Wang / Li / Zhang" },
  "page.naming.suggestBtn": { zh: "起 名", en: "Suggest Names" },
  "page.naming.aiBtn": { zh: "✨ AI 深度点评", en: "✨ AI Review" },
  "page.naming.qPlaceholder": {
    zh: "例: 名字里要有水 / 想避开的字 / 想要 2 个字还是 3 个字",
    en: "e.g. include water element / avoid a character / 2 vs 3 characters",
  },

  "page.daily.title": { zh: "今日一签", en: "Today's Fortune" },
  "page.daily.subtitle": { zh: "问卦 mingli 每日运势", en: "Your daily luck from the Mingli oracle" },
  "page.daily.viewFull": { zh: "查看完整解读", en: "View full reading" },
  "page.daily.drawOwn": { zh: "🎋 自己摇一签", en: "🎋 Draw your own" },
  "page.daily.castHex": { zh: "☰ 起一卦", en: "☰ Cast hexagram" },
  "page.my.title": { zh: "我的解读", en: "My Readings" },
  "page.my.loginHint": {
    zh: "登录后可查看历史记录",
    en: "Sign in to see your history",
  },
  "page.my.empty": { zh: "还没有任何解读记录", en: "No readings yet" },
  "page.my.firstCast": { zh: "开始第一次起卦", en: "Cast your first hexagram" },
  "page.my.unlocked": { zh: "已解锁", en: "Unlocked" },
  "page.my.locked": { zh: "未解锁", en: "Locked" },
  "page.my.hasReading": { zh: "已生成解读", en: "Reading ready" },
  "page.my.unlockBtn": { zh: "解锁 ¥29.9", en: "Unlock ¥29.9" },
  "page.my.previewHint": {
    zh: "完整解读已生成 · 解锁后查看全部内容",
    en: "Full reading generated. Unlock to see all.",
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
} as const;

export type DictKey = keyof typeof DICT;

export function t(lang: Lang, key: DictKey): string {
  const entry = DICT[key];
  if (!entry) return key;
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
  if (v === "zh" || v === "en") return v;
  // 探测浏览器语言
  const nav = window.navigator?.language?.toLowerCase() || "";
  if (nav.startsWith("en")) return "en";
  return DEFAULT_LANG;
}

export function setStoredLang(lang: Lang) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, lang);
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  notifyChange();
}

export function useLang(): Lang {
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  useEffect(() => {
    setLang(getStoredLang());
    const cb = () => setLang(getStoredLang());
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
