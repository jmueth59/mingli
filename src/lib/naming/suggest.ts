// 起名算法 — 不用 LLM,用 (1) 喜用神筛选 (2) 三才五格 (3) 汉字五行库
// 算法: 输入姓氏 + 出生 → 算出喜用神 → 从候选字库筛 → 计算三才五格 → 取 top 3

import { calcBazi } from '../bazi/bazi';
import { HOURS_LIST } from '../bazi/bazi';
export { HOURS_LIST };

// 100 个常用名字字 + 五行 + 拼音 + 寓意
// 字库按"五行"分类
const NAME_CHARS: Record<string, { char: string; pinyin: string; meaning: string; element: '木'|'火'|'土'|'金'|'水' }[]> = {
  '木': [
    { char: '梓', pinyin: 'zǐ', meaning: '梓树, 质朴', element: '木' },
    { char: '林', pinyin: 'lín', meaning: '树林, 茂盛', element: '木' },
    { char: '森', pinyin: 'sēn', meaning: '森林, 广大', element: '木' },
    { char: '楷', pinyin: 'kǎi', meaning: '楷模, 典范', element: '木' },
    { char: '桐', pinyin: 'tóng', meaning: '梧桐, 高洁', element: '木' },
    { char: '柏', pinyin: 'bǎi', meaning: '柏树, 坚毅', element: '木' },
    { char: '松', pinyin: 'sōng', meaning: '松树, 长青', element: '木' },
    { char: '竹', pinyin: 'zhú', meaning: '竹子, 正直', element: '木' },
    { char: '艺', pinyin: 'yì', meaning: '艺术, 多才', element: '木' },
    { char: '芸', pinyin: 'yún', meaning: '芸香, 雅致', element: '木' },
    { char: '若', pinyin: 'ruò', meaning: '如同, 灵动', element: '木' },
    { char: '芊', pinyin: 'qiān', meaning: '草木茂盛', element: '木' },
    { char: '萧', pinyin: 'xiāo', meaning: '艾蒿香, 洒脱', element: '木' },
    { char: '萱', pinyin: 'xuān', meaning: '萱草, 忘忧', element: '木' },
    { char: '茉', pinyin: 'mò', meaning: '茉莉, 清香', element: '木' },
    { char: '梨', pinyin: 'lí', meaning: '梨花, 纯洁', element: '木' },
  ],
  '火': [
    { char: '炎', pinyin: 'yán', meaning: '热烈, 兴旺', element: '火' },
    { char: '焱', pinyin: 'yàn', meaning: '火光, 光明', element: '火' },
    { char: '煜', pinyin: 'yù', meaning: '照耀, 辉煌', element: '火' },
    { char: '昭', pinyin: 'zhāo', meaning: '明亮, 显著', element: '火' },
    { char: '晖', pinyin: 'huī', meaning: '阳光, 温暖', element: '火' },
    { char: '昕', pinyin: 'xīn', meaning: '黎明, 希望', element: '火' },
    { char: '曦', pinyin: 'xī', meaning: '晨光, 阳光', element: '火' },
    { char: '旭', pinyin: 'xù', meaning: '朝阳, 进取', element: '火' },
    { char: '昕', pinyin: 'xīn', meaning: '黎明, 初明', element: '火' },
    { char: '宁', pinyin: 'níng', meaning: '安宁, 平和', element: '火' },
    { char: '彤', pinyin: 'tóng', meaning: '红色, 喜气', element: '火' },
    { char: '丹', pinyin: 'dān', meaning: '丹心, 赤诚', element: '火' },
    { char: '夏', pinyin: 'xià', meaning: '夏日, 热情', element: '火' },
    { char: '亮', pinyin: 'liàng', meaning: '明亮, 显达', element: '火' },
    { char: '辉', pinyin: 'huī', meaning: '光辉, 荣耀', element: '火' },
    { char: '煜', pinyin: 'yù', meaning: '照耀, 辉煌', element: '火' },
  ],
  '土': [
    { char: '坤', pinyin: 'kūn', meaning: '大地, 包容', element: '土' },
    { char: '城', pinyin: 'chéng', meaning: '城池, 稳固', element: '土' },
    { char: '基', pinyin: 'jī', meaning: '根基, 稳固', element: '土' },
    { char: '垣', pinyin: 'yuán', meaning: '垣墙, 守护', element: '土' },
    { char: '岚', pinyin: 'lán', meaning: '山岚, 清雅', element: '土' },
    { char: '岩', pinyin: 'yán', meaning: '岩石, 坚定', element: '土' },
    { char: '峰', pinyin: 'fēng', meaning: '山峰, 高远', element: '土' },
    { char: '岱', pinyin: 'dài', meaning: '泰山, 稳重', element: '土' },
    { char: '安', pinyin: 'ān', meaning: '安宁, 平安', element: '土' },
    { char: '宇', pinyin: 'yǔ', meaning: '宇宙, 广阔', element: '土' },
    { char: '宥', pinyin: 'yòu', meaning: '宽容, 仁厚', element: '土' },
    { char: '羽', pinyin: 'yǔ', meaning: '羽毛, 自由', element: '土' },
    { char: '允', pinyin: 'yǔn', meaning: '允诺, 诚信', element: '土' },
    { char: '益', pinyin: 'yì', meaning: '增益, 利益', element: '土' },
    { char: '逸', pinyin: 'yì', meaning: '飘逸, 闲适', element: '土' },
    { char: '禹', pinyin: 'yǔ', meaning: '大禹, 治水', element: '土' },
  ],
  '金': [
    { char: '钦', pinyin: 'qīn', meaning: '钦敬, 尊重', element: '金' },
    { char: '锐', pinyin: 'ruì', meaning: '锐利, 敏捷', element: '金' },
    { char: '锦', pinyin: 'jǐn', meaning: '锦绣, 华美', element: '金' },
    { char: '铭', pinyin: 'míng', meaning: '铭记, 显著', element: '金' },
    { char: '瑞', pinyin: 'ruì', meaning: '瑞气, 祥瑞', element: '金' },
    { char: '珺', pinyin: 'jùn', meaning: '美玉, 高洁', element: '金' },
    { char: '玥', pinyin: 'yuè', meaning: '神珠, 神秘', element: '金' },
    { char: '玥', pinyin: 'yuè', meaning: '神珠, 神秘', element: '金' },
    { char: '钧', pinyin: 'jūn', meaning: '钧衡, 公正', element: '金' },
    { char: '铮', pinyin: 'zhēng', meaning: '铮铮, 刚正', element: '金' },
    { char: '钰', pinyin: 'yù', meaning: '宝物, 珍贵', element: '金' },
    { char: '鑫', pinyin: 'xīn', meaning: '兴盛, 财富', element: '金' },
    { char: '善', pinyin: 'shàn', meaning: '善良, 美好', element: '金' },
    { char: '爽', pinyin: 'shuǎng', meaning: '爽朗, 率真', element: '金' },
    { char: '靖', pinyin: 'jìng', meaning: '安定, 平安', element: '金' },
    { char: '修', pinyin: 'xiū', meaning: '修身, 美好', element: '金' },
  ],
  '水': [
    { char: '海', pinyin: 'hǎi', meaning: '大海, 广阔', element: '水' },
    { char: '涵', pinyin: 'hán', meaning: '涵养, 包容', element: '水' },
    { char: '浩', pinyin: 'hào', meaning: '浩瀚, 广大', element: '水' },
    { char: '清', pinyin: 'qīng', meaning: '清雅, 纯净', element: '水' },
    { char: '沁', pinyin: 'qìn', meaning: '沁人, 芬芳', element: '水' },
    { char: '溪', pinyin: 'xī', meaning: '溪流, 灵动', element: '水' },
    { char: '泉', pinyin: 'quán', meaning: '泉水, 智慧', element: '水' },
    { char: '泽', pinyin: 'zé', meaning: '恩泽, 润泽', element: '水' },
    { char: '湘', pinyin: 'xiāng', meaning: '湘江, 灵动', element: '水' },
    { char: '滢', pinyin: 'yíng', meaning: '清澈, 晶莹', element: '水' },
    { char: '澜', pinyin: 'lán', meaning: '波澜, 壮阔', element: '水' },
    { char: '雨', pinyin: 'yǔ', meaning: '雨水, 润泽', element: '水' },
    { char: '雪', pinyin: 'xuě', meaning: '白雪, 纯洁', element: '水' },
    { char: '露', pinyin: 'lù', meaning: '露珠, 清新', element: '水' },
    { char: '雯', pinyin: 'wén', meaning: '云纹, 雅致', element: '水' },
    { char: '冰', pinyin: 'bīng', meaning: '冰雪, 纯净', element: '水' },
  ],
};

const SURNAME_STROKE: Record<string, number> = {
  '王': 4, '李': 7, '张': 7, '刘': 6, '陈': 7, '杨': 7, '赵': 9, '黄': 11, '周': 8, '吴': 7,
  '徐': 10, '孙': 6, '胡': 11, '朱': 6, '高': 10, '林': 8, '何': 7, '郭': 15, '马': 10, '罗': 20,
  '梁': 11, '宋': 7, '郑': 8, '谢': 12, '韩': 12, '唐': 10, '冯': 12, '于': 3, '董': 15, '萧': 19,
};

// 简化版康熙笔画 (实际值会更准,但 demo 够用)
const SIMPLIFIED_STROKE: Record<string, number> = {
  '梓': 11, '林': 8, '森': 12, '楷': 13, '桐': 10, '柏': 9, '松': 8, '竹': 6, '艺': 4, '芸': 10,
  '若': 11, '芊': 9, '萧': 19, '萱': 15, '茉': 11, '梨': 11,
  '炎': 6, '焱': 12, '煜': 13, '昭': 9, '晖': 13, '昕': 8, '曦': 20, '旭': 6, '宁': 5, '彤': 7,
  '丹': 4, '夏': 10, '亮': 9, '辉': 15,
  '坤': 8, '城': 9, '基': 11, '垣': 9, '岚': 12, '岩': 8, '峰': 10, '岱': 8, '安': 6, '宇': 6,
  '宥': 9, '羽': 6, '允': 4, '益': 10, '逸': 15, '禹': 9,
  '钦': 12, '锐': 15, '锦': 16, '铭': 14, '瑞': 14, '珺': 12, '玥': 9, '钧': 12, '铮': 16, '钰': 13,
  '鑫': 24, '善': 12, '爽': 11, '靖': 13, '修': 10,
  '海': 11, '涵': 12, '浩': 11, '清': 12, '沁': 8, '溪': 14, '泉': 9, '泽': 17, '湘': 13, '滢': 19,
  '澜': 21, '雨': 8, '雪': 11, '露': 21, '雯': 12, '冰': 6,
};

function strokeOf(c: string): number {
  return SIMPLIFIED_STROKE[c] || 8;
}

/** 三才五格计算 (简体简化版) */
function wuge(surname: string, char1: string, char2: string) {
  const sStroke = SURNAME_STROKE[surname] || 8;
  const c1Stroke = strokeOf(char1);
  const c2Stroke = strokeOf(char2);
  // 单姓
  const tianGe = sStroke + 1;  // 单姓天格 = 姓+1
  const renGe = sStroke + c1Stroke;  // 人格
  const diGe = c1Stroke + c2Stroke;  // 地格
  const waiGe = tianGe + diGe - renGe;  // 外格
  const zongGe = sStroke + c1Stroke + c2Stroke;  // 总格

  // 三才: 天格人格地格对应的五行
  const elMap: Record<number, string> = { 1: '木', 2: '木', 3: '火', 4: '火', 5: '土', 6: '土', 7: '金', 8: '金', 9: '水', 0: '水' };
  function elOf(n: number): string { return elMap[((n - 1) % 10 + 10) % 10 + 1] || elMap[((n - 1) % 10 + 10) % 10] || '木'; }
  // 简化: 取个位
  const tianEl = elMap[(tianGe) % 10] || '木';
  const renEl = elMap[(renGe) % 10] || '木';
  const diEl = elMap[(diGe) % 10] || '木';
  return {
    tianGe, renGe, diGe, waiGe, zongGe,
    tianEl, renEl, diEl,
    sancai: `${tianEl}${renEl}${diEl}`,
  };
}

/** 起名入口 */
export interface NameCandidate {
  name: string;
  pinyin: string;
  meaning: string;
  wuge: ReturnType<typeof wuge>;
  useCase: string;
  score: number;
}

export function suggestNames(
  surname: string,
  year: number, month: number, day: number, hour: number,
  count = 3
): NameCandidate[] {
  const bazi = calcBazi(year, month, day, hour);
  // 解析用神 -> 五行
  const useGodEl = parseUseGodElement(bazi.useGod);
  const candidates: NameCandidate[] = [];

  // 从用神五行取 3 个字, 配合同五行或生用神
  const mainChars = NAME_CHARS[useGodEl] || NAME_CHARS['木'];
  const secondEl = shengElement(useGodEl);
  const secondChars = NAME_CHARS[secondEl] || [];

  // 单名 + 双名 各取
  // 双字名: 用神字 + 生用神字
  for (let i = 0; i < mainChars.length && candidates.length < count * 3; i++) {
    for (let j = 0; j < secondChars.length && candidates.length < count * 3; j++) {
      const c1 = mainChars[i];
      const c2 = secondChars[j];
      const wg = wuge(surname, c1.char, c2.char);
      const score = scoreWuge(wg, bazi.useGod, bazi.avoidGod);
      candidates.push({
        name: c1.char + c2.char,
        pinyin: c1.pinyin + ' ' + c2.pinyin,
        meaning: `${c1.meaning} · ${c2.meaning}`,
        wuge: wg,
        useCase: i % 3 === 0 ? '男孩/女孩通用' : i % 3 === 1 ? '女孩更佳' : '男孩更佳',
        score,
      });
    }
  }

  // 排序 + 把 dayMaster/useGod 挂到每个 candidate 上 (前端用)
  candidates.sort((a, b) => b.score - a.score);
  for (const c of candidates) {
    (c as any).dayMaster = bazi.dayMaster;
    (c as any).dayMasterElement = bazi.dayMasterElement;
    (c as any).useGod = bazi.useGod;
  }
  return candidates.slice(0, count);
}

function parseUseGodElement(useGod: string): '木'|'火'|'土'|'金'|'水' {
  if (useGod.includes('木')) return '木';
  if (useGod.includes('火')) return '火';
  if (useGod.includes('土')) return '土';
  if (useGod.includes('金')) return '金';
  return '水';
}

function shengElement(el: string): '木'|'火'|'土'|'金'|'水' {
  const m: Record<string, any> = { '木': '水', '火': '木', '土': '火', '金': '土', '水': '金' };
  return m[el] || '木';
}

function scoreWuge(wg: any, useGod: string, avoidGod: string): number {
  let score = 100;
  // 1. 避开忌神
  if (avoidGod && wg.sancai.includes(parseUseGodElement(avoidGod))) score -= 30;
  // 2. 人格/地格 是吉数 (简化: 笔画数 mod 9)
  if ([1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 21, 23, 24, 25, 31, 32, 33, 35].includes(wg.renGe)) score += 10;
  if ([1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 21, 23, 24, 25, 31, 32, 33, 35].includes(wg.diGe)) score += 10;
  // 3. 总格 笔画 落在 1-81 范围内的"吉数"
  if (wg.zongGe >= 21 && wg.zongGe <= 30) score += 5;
  if (wg.zongGe >= 32 && wg.zongGe <= 40) score += 5;
  return Math.max(0, score);
}
