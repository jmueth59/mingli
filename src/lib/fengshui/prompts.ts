import type { BaziFengshuiInput, BaziFengshuiResult } from './bazi';
import type { DateInput, DateResult } from './date';
import type { HouseInput, HouseResult } from './house';
import type { ShaInput, ShaResult } from './sha';
import type { BazhaiInput, BazhaiResult } from './types';

type FengshuiMode = 'bazhai' | 'house' | 'date' | 'sha' | 'bazi';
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
};

export const FENGSHUI_BAZHAI_SECTIONS = SECTION_LABELS.bazhai['zh-CN'];
export const FENGSHUI_HOUSE_SECTIONS = SECTION_LABELS.house['zh-CN'];
export const FENGSHUI_DATE_SECTIONS = SECTION_LABELS.date['zh-CN'];
export const FENGSHUI_SHA_SECTIONS = SECTION_LABELS.sha['zh-CN'];
export const FENGSHUI_BAZI_SECTIONS = SECTION_LABELS.bazi['zh-CN'];

export function getFengshuiSections(mode: FengshuiMode, language?: string): readonly FengshuiSection[] {
  const normalized: Language = language === 'en' ? 'en' : language === 'zh-TW' ? 'zh-TW' : 'zh-CN';
  return SECTION_LABELS[mode][normalized];
}

function buildSystem(mode: FengshuiMode, language?: string): string {
  const sections = getFengshuiSections(mode, language).map((section) => section.title).join('、');
  if (language === 'en') {
    return `You explain a traditional Chinese spatial-culture reference tool. Use only the supplied structured facts.\n\nRules:\n- Separate computed facts, named cultural conventions, observation hypotheses, and reality checks.\n- Do not predict health, wealth, relationships, career, safety, or future events.\n- Do not prescribe beds, doors, desks, renovation directions, colors, objects, mirrors, charms, talismans, or ritual cures.\n- Do not invent citations, schools, measurements, dates, directions, or outcomes.\n- State missing evidence plainly.\n- Output exactly four plain-text sections in this order: ${sections}.`;
  }
  if (language === 'zh-TW') {
    return `你負責解釋一項中國傳統空間文化參考工具，只能使用提供的結構化事實。\n\n規則：\n- 區分計算事實、文化名目、觀察假設和現實核對。\n- 不預測健康、財富、婚戀、事業、安全或未來事件。\n- 不指定床、門、書桌、裝修方位、顏色、物件、鏡子、符咒或儀式化解。\n- 不編造引文、流派、測量、日期、方位或結果。\n- 明確說明缺失證據。\n- 嚴格按以下順序輸出四段純文字：${sections}。`;
  }
  return `你负责解释一项中国传统空间文化参考工具，只能使用提供的结构化事实。\n\n规则：\n- 区分计算事实、文化名目、观察假设和现实核对。\n- 不预测健康、财富、婚恋、事业、安全或未来事件。\n- 不指定床、门、书桌、装修方位、颜色、物件、镜子、符咒或仪式化解。\n- 不编造引文、流派、测量、日期、方位或结果。\n- 明确说明缺失证据。\n- 严格按以下顺序输出四段纯文本：${sections}。`;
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
