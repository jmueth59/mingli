import type { BaziFengshuiInput, BaziFengshuiResult } from './bazi';
import type { DateInput, DateResult } from './date';
import type { FlyingStarInput, FlyingStarResult } from './flying-star';
import type { HouseInput, HouseResult } from './house';
import type { ShaInput, ShaResult } from './sha';
import type { BazhaiInput, BazhaiResult } from './types';

type FengshuiMode = 'bazhai' | 'house' | 'date' | 'sha' | 'bazi' | 'flying-star';
type Language = 'zh-CN' | 'zh-TW' | 'en';

export interface FengshuiSection {
  key: 'overview' | 'master' | 'targeted' | 'action';
  title: string;
  label: string;
}

const SECTION_LABELS: Record<FengshuiMode, Record<Language, readonly FengshuiSection[]>> = {
  bazhai: {
    'zh-CN': [
      { key: 'overview', title: '【计算口径】', label: '计算口径' },
      { key: 'master', title: '【同组参考】', label: '同组参考' },
      { key: 'targeted', title: '【所选宅盘】', label: '所选宅盘' },
      { key: 'action', title: '【现场核对】', label: '现场核对' },
    ],
    'zh-TW': [
      { key: 'overview', title: '【計算口徑】', label: '計算口徑' },
      { key: 'master', title: '【同組參考】', label: '同組參考' },
      { key: 'targeted', title: '【所選宅盤】', label: '所選宅盤' },
      { key: 'action', title: '【現場核對】', label: '現場核對' },
    ],
    en: [
      { key: 'overview', title: '【Calculation Convention】', label: 'Calculation Convention' },
      { key: 'master', title: '【Same-Group Reference】', label: 'Same-Group Reference' },
      { key: 'targeted', title: '【Selected Residence】', label: 'Selected Residence' },
      { key: 'action', title: '【On-Site Checks】', label: 'On-Site Checks' },
    ],
  },
  house: {
    'zh-CN': [
      { key: 'overview', title: '【输入事实】', label: '输入事实' },
      { key: 'master', title: '【坐向核对】', label: '坐向核对' },
      { key: 'targeted', title: '【缺失证据】', label: '缺失证据' },
      { key: 'action', title: '【下一步核对】', label: '下一步核对' },
    ],
    'zh-TW': [
      { key: 'overview', title: '【輸入事實】', label: '輸入事實' },
      { key: 'master', title: '【坐向核對】', label: '坐向核對' },
      { key: 'targeted', title: '【缺失證據】', label: '缺失證據' },
      { key: 'action', title: '【下一步核對】', label: '下一步核對' },
    ],
    en: [
      { key: 'overview', title: '【Input Facts】', label: 'Input Facts' },
      { key: 'master', title: '【Orientation Check】', label: 'Orientation Check' },
      { key: 'targeted', title: '【Missing Evidence】', label: 'Missing Evidence' },
      { key: 'action', title: '【Next Checks】', label: 'Next Checks' },
    ],
  },
  date: {
    'zh-CN': [
      { key: 'overview', title: '【历法事实】', label: '历法事实' },
      { key: 'master', title: '【建星分布】', label: '建星分布' },
      { key: 'targeted', title: '【冲支标记】', label: '冲支标记' },
      { key: 'action', title: '【实际安排清单】', label: '实际安排清单' },
    ],
    'zh-TW': [
      { key: 'overview', title: '【曆法事實】', label: '曆法事實' },
      { key: 'master', title: '【建星分布】', label: '建星分布' },
      { key: 'targeted', title: '【沖支標記】', label: '沖支標記' },
      { key: 'action', title: '【實際安排清單】', label: '實際安排清單' },
    ],
    en: [
      { key: 'overview', title: '【Calendar Facts】', label: 'Calendar Facts' },
      { key: 'master', title: '【Officer Distribution】', label: 'Officer Distribution' },
      { key: 'targeted', title: '【Branch Markers】', label: 'Branch Markers' },
      { key: 'action', title: '【Practical Schedule Checks】', label: 'Practical Schedule Checks' },
    ],
  },
  sha: {
    'zh-CN': [
      { key: 'overview', title: '【命中文本】', label: '命中文本' },
      { key: 'master', title: '【观察假设】', label: '观察假设' },
      { key: 'targeted', title: '【现场核对】', label: '现场核对' },
      { key: 'action', title: '【专业边界】', label: '专业边界' },
    ],
    'zh-TW': [
      { key: 'overview', title: '【命中文字】', label: '命中文字' },
      { key: 'master', title: '【觀察假設】', label: '觀察假設' },
      { key: 'targeted', title: '【現場核對】', label: '現場核對' },
      { key: 'action', title: '【專業邊界】', label: '專業邊界' },
    ],
    en: [
      { key: 'overview', title: '【Matched Text】', label: 'Matched Text' },
      { key: 'master', title: '【Observation Hypotheses】', label: 'Observation Hypotheses' },
      { key: 'targeted', title: '【On-Site Checks】', label: 'On-Site Checks' },
      { key: 'action', title: '【Professional Boundaries】', label: 'Professional Boundaries' },
    ],
  },
  bazi: {
    'zh-CN': [
      { key: 'overview', title: '【八字事实】', label: '八字事实' },
      { key: 'master', title: '【对应口径】', label: '对应口径' },
      { key: 'targeted', title: '【空间主题】', label: '空间主题' },
      { key: 'action', title: '【实际核对】', label: '实际核对' },
    ],
    'zh-TW': [
      { key: 'overview', title: '【八字事實】', label: '八字事實' },
      { key: 'master', title: '【對應口徑】', label: '對應口徑' },
      { key: 'targeted', title: '【空間主題】', label: '空間主題' },
      { key: 'action', title: '【實際核對】', label: '實際核對' },
    ],
    en: [
      { key: 'overview', title: '【Ba Zi Facts】', label: 'Ba Zi Facts' },
      { key: 'master', title: '【Mapping Convention】', label: 'Mapping Convention' },
      { key: 'targeted', title: '【Space Theme】', label: 'Space Theme' },
      { key: 'action', title: '【Practical Checks】', label: 'Practical Checks' },
    ],
  },
  'flying-star': {
    'zh-CN': [
      { key: 'overview', title: '【年界与算法】', label: '年界与算法' },
      { key: 'master', title: '【中宫与飞布】', label: '中宫与飞布' },
      { key: 'targeted', title: '【九宫盘面】', label: '九宫盘面' },
      { key: 'action', title: '【使用边界】', label: '使用边界' },
    ],
    'zh-TW': [
      { key: 'overview', title: '【年界與算法】', label: '年界與算法' },
      { key: 'master', title: '【中宮與飛布】', label: '中宮與飛布' },
      { key: 'targeted', title: '【九宮盤面】', label: '九宮盤面' },
      { key: 'action', title: '【使用邊界】', label: '使用邊界' },
    ],
    en: [
      { key: 'overview', title: '【Year Boundary and Method】', label: 'Year Boundary and Method' },
      { key: 'master', title: '【Center Star and Flight】', label: 'Center Star and Flight' },
      { key: 'targeted', title: '【Nine-Palace Board】', label: 'Nine-Palace Board' },
      { key: 'action', title: '【Use Boundaries】', label: 'Use Boundaries' },
    ],
  },
};

export const FENGSHUI_BAZHAI_SECTIONS = SECTION_LABELS.bazhai['zh-CN'];
export const FENGSHUI_HOUSE_SECTIONS = SECTION_LABELS.house['zh-CN'];
export const FENGSHUI_DATE_SECTIONS = SECTION_LABELS.date['zh-CN'];
export const FENGSHUI_SHA_SECTIONS = SECTION_LABELS.sha['zh-CN'];
export const FENGSHUI_BAZI_SECTIONS = SECTION_LABELS.bazi['zh-CN'];
export const FENGSHUI_FLYING_STAR_SECTIONS = SECTION_LABELS['flying-star']['zh-CN'];

export function getFengshuiSections(mode: FengshuiMode, language?: string): readonly FengshuiSection[] {
  const normalized: Language = language === 'en' ? 'en' : language === 'zh-TW' ? 'zh-TW' : 'zh-CN';
  return SECTION_LABELS[mode][normalized];
}

// 统一免责行（三语原生，与 interpret/prompts.ts 的 INTERPRET_DISCLAIMER 同口径）
const FENGSHUI_DISCLAIMER: Record<Language, string> = {
  'zh-CN': '以上为传统文化参考，不构成医疗、法律、财务等专业建议。',
  'zh-TW': '以上為傳統文化參考，不構成醫療、法律、財務等專業建議。',
  en: 'The above is provided for traditional cultural reference only and does not constitute medical, legal, financial, or other professional advice.',
};

function buildSystem(mode: FengshuiMode, language?: string): string {
  const sections = getFengshuiSections(mode, language).map((section) => section.title).join('、');
  if (language === 'en') {
    return `You explain a traditional Chinese spatial-culture reference tool. Use only the supplied structured facts.\n\nRules:\n- Separate computed facts, named cultural conventions, observation hypotheses, and reality checks.\n- Do not predict health, wealth, relationships, career, safety, or future events.\n- Do not prescribe beds, doors, desks, renovation directions, colors, objects, mirrors, charms, talismans, or ritual cures.\n- Do not invent citations, schools, measurements, dates, directions, or outcomes.\n- State missing evidence plainly.\n- Output exactly four plain-text sections in this order: ${sections}.\n- End the report with the following disclaimer as its own final line after the fourth section (not a fifth section, no heading, do not reword it): ${FENGSHUI_DISCLAIMER.en}`;
  }
  if (language === 'zh-TW') {
    return `你負責解釋一項中國傳統空間文化參考工具，只能使用提供的結構化事實。\n\n規則：\n- 區分計算事實、文化名目、觀察假設和現實核對。\n- 不預測健康、財富、婚戀、事業、安全或未來事件。\n- 不指定床、門、書桌、裝修方位、顏色、物件、鏡子、符咒或儀式化解。\n- 不編造引文、流派、測量、日期、方位或結果。\n- 明確說明缺失證據。\n- 嚴格按以下順序輸出四段純文字：${sections}。\n- 報告正文末尾（第四段之後，不另設第五段、不加標題）另起一行，原樣帶上這一行免責聲明，不要改寫：${FENGSHUI_DISCLAIMER['zh-TW']}`;
  }
  return `你负责解释一项中国传统空间文化参考工具，只能使用提供的结构化事实。\n\n规则：\n- 区分计算事实、文化名目、观察假设和现实核对。\n- 不预测健康、财富、婚恋、事业、安全或未来事件。\n- 不指定床、门、书桌、装修方位、颜色、物件、镜子、符咒或仪式化解。\n- 不编造引文、流派、测量、日期、方位或结果。\n- 明确说明缺失证据。\n- 严格按以下顺序输出四段纯文本：${sections}。\n- 报告正文末尾（第四段之后，不另设第五段、不加标题）另起一行，原样带上这一行免责声明，不要改写：${FENGSHUI_DISCLAIMER['zh-CN']}`;
}

function dataPrompt(label: string, data: unknown, question?: string): string {
  return `${label}\n${JSON.stringify(data, null, 2)}${question ? `\n\nUSER_QUESTION\n${question}` : ''}`;
}

export interface FengshuiBazhaiContext {
  mode: 'fengshui-bazhai';
  input: BazhaiInput;
  result: BazhaiResult;
  question?: string;
}

export function buildBazhaiPrompt(ctx: FengshuiBazhaiContext, language?: string) {
  return {
    system: buildSystem('bazhai', language),
    user: dataPrompt('BAZHAI_FACTS', {
      method: ctx.result.method,
      input: { gender: ctx.input.gender, year: ctx.input.year, sittingMountain: ctx.input.sittingMountain || null },
      minggua: ctx.result.minggua,
      mingguaName: ctx.result.mingguaName,
      group: ctx.result.group,
      sameGroupHouses: ctx.result.sameGroupHouses,
      otherGroupHouses: ctx.result.otherGroupHouses,
      selectedHouse: ctx.result.selectedHouse,
      limitations: ctx.result.limitations,
      interpretationBoundary: 'The eight named categories are traditional labels, not outcome guarantees or room prescriptions.',
    }, ctx.question),
  };
}

export interface FengshuiHouseContext {
  mode: 'fengshui-house';
  input: HouseInput;
  result: HouseResult;
  question?: string;
}

export function buildHousePrompt(ctx: FengshuiHouseContext, language?: string) {
  return {
    system: buildSystem('house', language),
    user: dataPrompt('HOUSE_ORIENTATION_FACTS', {
      method: ctx.result.method,
      sittingMountain: ctx.result.sittingMountain,
      expectedFacing: ctx.result.expectedFacing,
      reportedFacing: ctx.result.reportedFacing,
      orientationConsistency: ctx.result.orientationConsistency,
      zhaiGua: ctx.result.zhaiGua,
      residentMinggua: ctx.result.residentMinggua,
      checklist: ctx.result.checklist,
      layoutDescription: ctx.input.layoutDescription || null,
      limitations: ctx.result.limitations,
      interpretationBoundary: 'No flying-star board was computed because 24-mountain compass degrees and verified building period are missing.',
    }, ctx.question),
  };
}

export interface FengshuiDateContext {
  mode: 'fengshui-date';
  input: DateInput;
  result: DateResult;
  question?: string;
}

export function buildDatePrompt(ctx: FengshuiDateContext, language?: string) {
  return {
    system: `${buildSystem('date', language)}\n- Do not recommend, prohibit, rank, score, or call any date auspicious or inauspicious.`,
    user: dataPrompt('CALENDAR_REFERENCE_FACTS', {
      method: ctx.result.method,
      eventType: ctx.result.eventType,
      range: ctx.result.range,
      userZodiac: ctx.result.userZodiac,
      officerCounts: ctx.result.officerCounts,
      days: ctx.result.days,
      flaggedDates: ctx.result.flaggedDates,
      limitations: ctx.result.limitations,
      interpretationBoundary: 'Clash and year-break are branch-comparison markers only, not proof that an event will succeed or fail.',
    }, ctx.question),
  };
}

export interface FengshuiShaContext {
  mode: 'fengshui-sha';
  input: ShaInput;
  result: ShaResult;
  question?: string;
}

export function buildShaPrompt(ctx: FengshuiShaContext, language?: string) {
  return {
    system: `${buildSystem('sha', language)}\n- Keyword matches are not a diagnosis and cannot confirm the actual site condition.`,
    user: dataPrompt('SPACE_OBSERVATION_FACTS', {
      method: ctx.result.method,
      description: ctx.result.description,
      hitCount: ctx.result.hitCount,
      overallReviewPriority: ctx.result.overallReviewPriority,
      hits: ctx.result.hits,
      limitations: ctx.result.limitations,
      interpretationBoundary: 'Traditional labels only organize user-supplied text; safety, structure, moisture, traffic, and light require direct inspection.',
    }, ctx.question),
  };
}

export interface FengshuiBaziContext {
  mode: 'fengshui-bazi';
  input: BaziFengshuiInput;
  result: BaziFengshuiResult;
  question?: string;
}

export interface FengshuiFlyingStarContext {
  mode: 'fengshui-flying-star';
  input: FlyingStarInput;
  result: FlyingStarResult;
  question?: string;
}

const FLYING_STAR_EN: Record<number, string> = {
  1: 'One White Tan Lang', 2: 'Two Black Ju Men', 3: 'Three Jade Lu Cun',
  4: 'Four Green Wen Qu', 5: 'Five Yellow Lian Zhen', 6: 'Six White Wu Qu',
  7: 'Seven Red Po Jun', 8: 'Eight White Zuo Fu', 9: 'Nine Purple You Bi',
};

const FLYING_STAR_TW: Record<number, string> = {
  1: '一白貪狼', 2: '二黑巨門', 3: '三碧祿存', 4: '四綠文曲', 5: '五黃廉貞',
  6: '六白武曲', 7: '七赤破軍', 8: '八白左輔', 9: '九紫右弼',
};

const FLYING_STAR_DIRECTION_EN: Record<string, string> = {
  中: 'center', 西北: 'northwest', 西: 'west', 东北: 'northeast', 南: 'south',
  北: 'north', 西南: 'southwest', 东: 'east', 东南: 'southeast',
};

const FLYING_STAR_DIRECTION_TW: Record<string, string> = {
  中: '中', 西北: '西北', 西: '西', 东北: '東北', 南: '南',
  北: '北', 西南: '西南', 东: '東', 东南: '東南',
};

const FLYING_STAR_PALACE_EN: Record<string, string> = {
  中: 'Center Palace', 西北: 'Qian Palace', 西: 'Dui Palace', 东北: 'Gen Palace', 南: 'Li Palace',
  北: 'Kan Palace', 西南: 'Kun Palace', 东: 'Zhen Palace', 东南: 'Xun Palace',
};

const FLYING_STAR_PALACE_TW: Record<string, string> = {
  中: '中宮', 西北: '乾宮', 西: '兌宮', 东北: '艮宮', 南: '離宮',
  北: '坎宮', 西南: '坤宮', 东: '震宮', 东南: '巽宮',
};

const FLYING_STAR_ELEMENT_EN: Record<string, string> = { 水: 'Water', 土: 'Earth', 木: 'Wood', 金: 'Metal', 火: 'Fire' };

function flyingStarPromptLabels(language?: string) {
  if (language === 'en') {
    return {
      star: FLYING_STAR_EN,
      direction: FLYING_STAR_DIRECTION_EN,
      palace: FLYING_STAR_PALACE_EN,
      element: FLYING_STAR_ELEMENT_EN,
    };
  }
  if (language === 'zh-TW') {
    return {
      star: FLYING_STAR_TW,
      direction: FLYING_STAR_DIRECTION_TW,
      palace: FLYING_STAR_PALACE_TW,
      element: {} as Record<string, string>,
    };
  }
  return null;
}

export function buildFlyingStarPrompt(ctx: FengshuiFlyingStarContext, language?: string) {
  const labels = flyingStarPromptLabels(language);
  const text = language === 'en' ? {
    dataLabel: 'ANNUAL_NINE_PALACE_FLYING_STAR_FACTS',
    systemBoundary: '- Explain only the annual time board supplied by the server.\n- Do not call any star or sector auspicious, inauspicious, healthy, harmful, wealthy, unlucky, or prescribe remedies.\n- Never present this annual board as a dwelling natal, mountain, or facing chart.',
    evidenceGrade: 'named cultural method',
    yearBoundary: 'exact Li Chun time in China Standard Time; a date-only input is evaluated at noon',
    centerRule: 'eleven minus the Gregorian-year digital root, wrapped to one through nine',
    flightDirection: 'forward',
    displayOrientation: 'traditional view with south at the top and north at the bottom',
    limitations: [
      'annual time board only',
      'not a dwelling natal, mountain, or facing chart',
      'no favorable or unfavorable, health, wealth, safety, room-use, or remedy claims',
      'a dwelling-level chart requires a verified building period, exact 24-mountain bearing, floor plan, and site survey',
    ],
    boundary: 'This is an annual time board only. A dwelling natal or facing chart requires a verified building period, exact 24-mountain bearing, floor plan, and site survey.',
  } : language === 'zh-TW' ? {
    dataLabel: '流年九宮飛星事實',
    systemBoundary: '- 只解釋服務端提供的流年時間盤。\n- 不把任何星或宮位稱為吉、凶、健康、有害、招財、破財，也不提供化解方法。\n- 不得把流年盤寫成住宅本命、山星或向星盤。',
    evidenceGrade: '具名文化方法',
    yearBoundary: '以北京時間精確立春時刻分年；僅有日期時按當天中午核對',
    centerRule: '公曆年份各位數相加化為個位，以十一減之後循環至一至九',
    flightDirection: '順飛',
    displayOrientation: '傳統上南下北視圖',
    limitations: [
      '僅生成流年時間盤',
      '不是住宅本命、山星或向星盤',
      '不推斷吉凶、健康、財富、安全、房間用途或化解方法',
      '住宅層級排盤仍需可核實的建成或大修運期、二十四山精確度數、平面圖與現場勘查',
    ],
    boundary: '本結果僅為流年時間盤。住宅本命、山星或向星盤仍需可核實的建成或大修運期、二十四山精確度數、平面圖與現場勘查。',
  } : {
    dataLabel: '流年九宫飞星事实',
    systemBoundary: '- 只解释服务端提供的流年时间盘。\n- 不把任何星或宫位称为吉、凶、健康、有害、招财、破财，也不提供化解方法。\n- 不得把流年盘写成住宅本命、山星或向星盘。',
    evidenceGrade: '具名文化方法',
    yearBoundary: '以北京时间精确立春时刻分年；仅有日期时按当天中午核对',
    centerRule: '公历年份各位数相加化为个位，以十一减去后循环至一至九',
    flightDirection: '顺飞',
    displayOrientation: '传统上南下北视图',
    limitations: [
      '仅生成流年时间盘',
      '不是住宅本命、山星或向星盘',
      '不推断吉凶、健康、财富、安全、房间用途或化解方法',
      '住宅层级排盘仍需可核实的建成或大修运期、二十四山精确度数、平面图与现场勘查',
    ],
    boundary: '本结果仅为流年时间盘。住宅本命、山星或向星盘仍需可核实的建成或大修运期、二十四山精确度数、平面图与现场勘查。',
  };
  const localizeStar = (star: FlyingStarResult['centerStar']) => labels ? {
    number: star.number,
    name: labels.star[star.number],
    element: labels.element[star.element] || star.element,
  } : star;
  const palaces = ctx.result.palaces.map((palace) => labels ? {
    flightOrder: palace.flightOrder,
    direction: labels.direction[palace.direction],
    palaceNumber: palace.palaceNumber,
    palaceName: labels.palace[palace.direction],
    star: localizeStar(palace.star),
  } : palace);
  return {
    system: `${buildSystem('flying-star', language)}\n${text.systemBoundary}`,
    user: dataPrompt(text.dataLabel, {
      method: {
        version: ctx.result.method.id,
        evidenceGrade: text.evidenceGrade,
        yearBoundary: text.yearBoundary,
        centerRule: text.centerRule,
        flightDirection: text.flightDirection,
        annualBoardOnly: true,
        outcomeClaims: false,
      },
      inputDate: ctx.result.inputDate,
      boundary: ctx.result.boundary,
      period: ctx.result.period,
      centerStar: localizeStar(ctx.result.centerStar),
      palaces,
      flightPath: ctx.result.flightPath.map((direction) => labels?.direction[direction] || direction),
      displayOrientation: text.displayOrientation,
      limitations: text.limitations,
      interpretationBoundary: text.boundary,
    }, ctx.question),
  };
}

export function buildBaziFengshuiPrompt(ctx: FengshuiBaziContext, language?: string) {
  return {
    system: `${buildSystem('bazi', language)}\n- Treat element-direction-color-material links as an optional visual theme only, never as a spatial prescription.`,
    user: dataPrompt('BAZI_SPACE_THEME_FACTS', {
      method: ctx.result.method,
      bazi: ctx.result.bazi,
      primaryElement: ctx.result.primaryElement,
      secondaryElement: ctx.result.secondaryElement,
      theme: ctx.result.theme,
      inputSolar: ctx.result.inputSolar,
      solar: ctx.result.solar,
      timeAdjustment: ctx.result.timeAdjustment || null,
      limitations: ctx.result.limitations,
      interpretationBoundary: 'The theme is editorial and does not determine where beds, doors, desks, or rooms should be placed.',
    }, ctx.question),
  };
}
