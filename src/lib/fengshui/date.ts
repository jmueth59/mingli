// 择日核心引擎 — 入宅/开业/婚嫁/装修 吉日选择
// 源自《协纪辨方书》(择日学权威典籍)
//
// 核心规则:
//   1. 避岁破/月破 (最凶, 任何吉星不能压)
//   2. 避三煞方动土 (按年支查表)
//   3. 避五黄/二黑方位动土
//   4. 选十二建星中的成日/开日 (大吉)
//   5. 月德/天德日优先
//
// P1 v1 简化策略:
//   - 用 lunar-javascript 拿每日干支 + 月建
//   - 查十二建星表 + 三煞方表 + 太岁方位表
//   - 标记每天的吉凶等级 (大吉/吉/平/凶/大凶)
//   - 列出月份内 2-3 个最吉日期 + 1-2 个最凶日期
//   - AI 解读聚焦"哪个日子最合适 + 为什么 + 入宅方向建议"

import type { Gender } from './types';
import * as lunar from 'lunar-javascript';
const { Solar } = lunar as any;

export type EventType = 'moveIn' | 'open' | 'marry' | 'renovate';

export interface DateInput {
  /** 事项类型 */
  eventType: EventType;
  /** 起始日期 (YYYY-MM-DD, 含) */
  startDate: string;
  /** 结束日期 (YYYY-MM-DD, 含) */
  endDate: string;
  /** 居住人/当事人性别 (查本命年/犯太岁) */
  gender?: Gender;
  /** 当事人出生年份 (查本命年) */
  birthYear?: number;
}

/** 十二建星 (按月支 + 日期地支推算) */
const JIAN_12: Record<string, { level: '大吉' | '吉' | '平' | '凶' | '大凶'; yi: string[]; ji: string[] }> = {
  '建': { level: '凶', yi: [], ji: ['动土', '嫁娶'] },
  '除': { level: '吉', yi: ['清扫', '治病'], ji: [] },
  '满': { level: '吉', yi: ['嫁娶', '入宅', '祈福'], ji: [] },
  '平': { level: '平', yi: ['一般事务'], ji: [] },
  '定': { level: '吉', yi: ['签约', '安床', '入宅'], ji: ['诉讼'] },
  '执': { level: '凶', yi: ['破土'], ji: ['嫁娶'] },
  '破': { level: '大凶', yi: ['拆除'], ji: ['嫁娶', '开业', '入宅'] },
  '危': { level: '凶', yi: ['祭祀'], ji: ['开业', '入宅'] },
  '成': { level: '大吉', yi: ['嫁娶', '开业', '入宅', '动土'], ji: [] },
  '收': { level: '吉', yi: ['收款', '入仓'], ji: ['开业'] },
  '开': { level: '大吉', yi: ['开业', '嫁娶', '开工'], ji: ['安葬'] },
  '闭': { level: '凶', yi: ['安葬', '塞穴'], ji: ['开业', '入宅'] },
};

/** 三煞方 (按年支查) */
const SAN_SHA: Record<string, string> = {
  '申': '南方(巳午未)', '子': '南方(巳午未)', '辰': '南方(巳午未)',
  '寅': '北方(亥子丑)', '午': '北方(亥子丑)', '戌': '北方(亥子丑)',
  '亥': '西方(申酉戌)', '卯': '西方(申酉戌)', '未': '西方(申酉戌)',
  '巳': '东方(寅卯辰)', '酉': '东方(寅卯辰)', '丑': '东方(寅卯辰)',
};

/** 太岁方位 (按年支) */
const TAI_SUI: Record<string, string> = {
  '子': '正北', '午': '正南', '卯': '正东', '酉': '正西',
  '寅': '东北', '申': '西南', '巳': '东南', '亥': '西北',
  '辰': '东南', '戌': '西北', '丑': '东北', '未': '西南',
};

/** 月支序号 (0=寅 1=卯 ...), 仅供将来扩展用 */
// const YUE_ZHI_TO_MONTH_GAN: Record<string, number> = {
//   '寅': 1, '卯': 2, '辰': 3, '巳': 4, '午': 5, '未': 6,
//   '申': 7, '酉': 8, '戌': 9, '亥': 10, '子': 11, '丑': 12,
// };

const ZHI_LIST = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

interface DayInfo {
  date: string;            // YYYY-MM-DD
  ganzhi: string;          // e.g. 甲子
  jianXing: string;        // 十二建星
  level: '大吉' | '吉' | '平' | '凶' | '大凶';
  yi: string[];
  ji: string[];
  /** 是否冲煞 (跟用户生肖相冲) */
  clashesUser: boolean;
  /** 是否岁破 */
  isYearBreak: boolean;
  /** 干支纪日的天干是否与用户年柱天干相冲 (简化: 不算) */
}

/** 计算某日期的十二建星 */
function getJianXing(yearZhi: string, dayZhi: string, monthZhi: string): string {
  // 简化: 用月支 + 日支查表
  // 传统公式: 建除满平定执破危成收开闭 顺序, 从月支起建
  const monthIdx = ZHI_LIST.indexOf(monthZhi);
  const dayIdx = ZHI_LIST.indexOf(dayZhi);
  if (monthIdx === -1 || dayIdx === -1) return '平';
  const diff = (dayIdx - monthIdx + 12) % 12;
  return ['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭'][diff];
}

/** 查用户生肖 */
function getUserZodiac(birthYear: number): string {
  const offset = (birthYear - 4) % 12;
  return ZHI_LIST[offset >= 0 ? offset : offset + 12];
}

/** 计算单个日期信息 */
function analyzeDay(date: string, userZodiac: string | null): DayInfo {
  const [y, m, d] = date.split('-').map(Number);
  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();
  const dayGZ = lunar.getDayInGanZhi();
  const yearGZ = lunar.getYearInGanZhi();
  const yearZhi = yearGZ[1];
  const monthZhi = lunar.getMonthInGanZhi()[1];
  const dayZhi = dayGZ[1];

  const jianXing = getJianXing(yearZhi, dayZhi, monthZhi);
  const jianInfo = JIAN_12[jianXing] || JIAN_12['平'];

  // 冲煞: 日支与用户生肖对冲 (子午/ 丑未/ 寅申/ 卯酉/ 辰戌/ 巳亥)
  let clashesUser = false;
  if (userZodiac) {
    const userIdx = ZHI_LIST.indexOf(userZodiac);
    const dayIdx = ZHI_LIST.indexOf(dayZhi);
    if (userIdx !== -1 && dayIdx !== -1) {
      if (Math.abs(userIdx - dayIdx) === 6) clashesUser = true;
    }
  }

  // 岁破: 日支冲年支
  const isYearBreak = ZHI_LIST.indexOf(dayZhi) === (ZHI_LIST.indexOf(yearZhi) + 6) % 12;

  return {
    date,
    ganzhi: dayGZ,
    jianXing,
    level: jianInfo.level,
    yi: jianInfo.yi,
    ji: jianInfo.ji,
    clashesUser,
    isYearBreak,
  };
}

/** 事件类型 → 适合的建星 */
const EVENT_BEST_JIAN: Record<EventType, string[]> = {
  'moveIn': ['成', '开', '满', '定'],
  'open': ['开', '成', '定'],
  'marry': ['成', '开', '满'],
  'renovate': ['成', '定', '平'],
};

export interface DateResult {
  /** 时间范围 */
  range: { start: string; end: string; days: number };
  /** 当年太岁方位 */
  taiSuiDirection: string;
  /** 当年三煞方 */
  sanShaDirection: string;
  /** 用户生肖 (可选) */
  userZodiac: string | null;
  /** 每日分析 */
  days: DayInfo[];
  /** 事件类型 */
  eventType: EventType;
  /** 推荐吉日 (top 3) */
  topPicks: DayInfo[];
  /** 避开的凶日 (top 2) */
  avoidDays: DayInfo[];
  /** 入宅/开业方向建议 (基于宅主命卦, 简化版用东方 — 标准入宅从东方入) */
  suggestedEntryDirection: string;
}

/** 择日主入口 */
export function calcDate(input: DateInput): DateResult {
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  const days: DayInfo[] = [];
  const userZodiac = input.birthYear ? getUserZodiac(input.birthYear) : null;

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push(analyzeDay(dateStr, userZodiac));
  }

  // 取年份查太岁方位
  const yearZhi = ZHI_LIST[(start.getFullYear() - 4) % 12 >= 0 ? (start.getFullYear() - 4) % 12 : ((start.getFullYear() - 4) % 12 + 12)];
  const taiSuiDirection = TAI_SUI[yearZhi] || '中央';
  const sanShaDirection = SAN_SHA[yearZhi] || '中央';

  // 评分并排序
  const bestJian = EVENT_BEST_JIAN[input.eventType];
  const scored = days.map((d) => {
    let score = 0;
    if (d.level === '大吉') score += 10;
    else if (d.level === '吉') score += 5;
    else if (d.level === '平') score += 0;
    else if (d.level === '凶') score -= 5;
    else if (d.level === '大凶') score -= 10;
    if (bestJian.includes(d.jianXing)) score += 8;
    if (d.isYearBreak) score -= 20;
    if (d.clashesUser) score -= 15;
    return { ...d, score };
  });

  const topPicks = [...scored].sort((a, b) => b.score - a.score).slice(0, 3).map(({ score: _s, ...rest }) => rest);
  const avoidDays = [...scored].sort((a, b) => a.score - b.score).slice(0, 2).map(({ score: _s, ...rest }) => rest);

  return {
    range: {
      start: input.startDate,
      end: input.endDate,
      days: days.length,
    },
    taiSuiDirection,
    sanShaDirection,
    userZodiac,
    days: scored.map(({ score: _s, ...rest }) => rest),
    eventType: input.eventType,
    topPicks,
    avoidDays,
    suggestedEntryDirection: '东方 (生气方)',
  };
}
