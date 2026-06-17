// 统一入口 — mingli 命理算法聚合
// 周易 (I Ching) — 64 卦 + 八字 + 旺衰
// 紫微 (Zi Wei) — 命盘 + 四化 + 格局
// 倪海厦 (Ni Hai-Xia) — 天纪/地纪/人纪 知识库

export * as ZHOUYI from './zhouyi/hexagram';
export * as WANG_SHUAI from './zhouyi/wangshuai';
export * as TIME_FACTOR from './zhouyi/time-factor';

// 紫微排盘核心
export { getLunarInfo, generateChart } from './ziwei/algorithm';
export {
  STEMS, BRANCHES, SHICHEN, PALACE_NAMES_ORDER, NAYIN_ELEMENTS,
  ELEMENT_TO_JU, JU_NAMES, SI_HUA_TABLE, TIANKUI_TABLE,
  LUCUN_TABLE, TIANMA_TABLE, STAR_BRIGHTNESS, STAR_DESCRIPTIONS,
} from './ziwei/constants';
// 四化飞星
export {
  getSiHuaByStem, buildStarSiHuaMap, getDaXianSiHua, getLiuNianSiHua,
  getLiuYueSiHua, detectSelfSihua, findIncomingPalaces, buildAllSelfSihua,
  buildOverlayForStar,
} from './ziwei/sihua';
// 紫微类型
export type { BirthInfo, LunarInfo, SiHua, Star, Palace, DaXian, ZiweiChart } from './ziwei/types';

// 倪海厦天纪 (紫微 + 面相 + 风水)
export { TIANJI_MODULES, HEXAGRAMS as NIHAI_HEXAGRAMS, FENGSHUI_ENTRIES, TIANJI_EPISODES, TIANJI_QUOTES, TIANJI_STATS } from './nihai/tianji';
// 倪海厦地纪 (地理/风水)
export { DIJI_MODULES, DIJI_STATS } from './nihai/diji';
// 倪海厦人纪 (中医)
export { RENJI_MODULES, ACU_EXPERIENCES, TRANS_NEEDLING, HANTANG_FORMULAS, CLASSIC_FORMULAS, RENJI_STATS } from './nihai/renji';
// 倪海厦三纪聚合
export { NI_HAIXIA_BIO, SANJI_CATEGORIES } from './nihai';

// 古籍原文 (骨髓赋 / 紫微全书 / 全书)
export { ALL_BOOKS, TOTAL_PARAGRAPHS, getBookBySlug, getChapter, getParagraphById, searchClassics } from './classics';

// 表单工具
export { formToSearchParams, searchParamsToForm } from './ziwei/share';
export type { BirthFormState } from './ziwei/share';
