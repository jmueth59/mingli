// 起名候选字库 — 八字只决定候选字库的五行标签优先级。
// 汉字五行归类并无统一古法标准；这里的 element 是本站编辑字库标签，不能当作康熙字典或姓名学定论。
// v2：启用 250 字池（男 100 + 女 100 + 中性 50）做组合生成，不再只返回 30 组固定搭配。
// 组合由姓氏、生辰细节（四柱/日主/用神）与可选偏好文本做确定性种子排序：
// 同一输入结果可复现，不同姓氏/生辰/偏好得到不同候选。种子排序只是编辑层面的
// 候选组织方式，不构成姓名学结论；仍不使用康熙笔画、三才五格或吉凶评分。

import { calcBazi, type BaziCalcOptions, type BaziTimeAdjustment } from '../bazi/bazi';
import { HOURS_LIST } from '../bazi/bazi';
export { HOURS_LIST };

export const NAMING_METHOD_VERSION = 'curated-character-tags-v2' as const;

export type Element = '木' | '火' | '土' | '金' | '水';
export type Gender = 'male' | 'female';
export type NameChar = { char: string; pinyin: string; meaning: string; element: Element };
export type CandidateCharacter = NameChar & { meaningEn: string };
type CharPool = Record<Element, NameChar[]>;

// 男名常用字 (按五行) — 突出阳刚、博雅、志向
const MALE_CHARS: CharPool = {
  '木': [
    { char: '林', pinyin: 'lín', meaning: '树林, 茂盛', element: '木' },
    { char: '森', pinyin: 'sēn', meaning: '森林, 广大', element: '木' },
    { char: '柏', pinyin: 'bǎi', meaning: '柏树, 坚毅', element: '木' },
    { char: '松', pinyin: 'sōng', meaning: '松树, 长青', element: '木' },
    { char: '榕', pinyin: 'róng', meaning: '榕树, 荫泽', element: '木' },
    { char: '楠', pinyin: 'nán', meaning: '楠木, 栋梁', element: '木' },
    { char: '杰', pinyin: 'jié', meaning: '俊杰, 卓越', element: '木' },
    { char: '栋', pinyin: 'dòng', meaning: '栋梁, 担当', element: '木' },
    { char: '桦', pinyin: 'huà', meaning: '白桦, 挺拔', element: '木' },
    { char: '榆', pinyin: 'yú', meaning: '榆木, 朴实', element: '木' },
    { char: '桢', pinyin: 'zhēn', meaning: '桢干, 骨干', element: '木' },
    { char: '荣', pinyin: 'róng', meaning: '荣华, 光耀', element: '木' },
    { char: '彬', pinyin: 'bīn', meaning: '文质彬彬', element: '木' },
    { char: '楷', pinyin: 'kǎi', meaning: '楷模, 典范', element: '木' },
    { char: '桐', pinyin: 'tóng', meaning: '梧桐, 高洁', element: '木' },
    { char: '桓', pinyin: 'huán', meaning: '桓桓, 威武', element: '木' },
    { char: '梓', pinyin: 'zǐ', meaning: '梓树, 质朴', element: '木' },
    { char: '材', pinyin: 'cái', meaning: '栋梁材', element: '木' },
    { char: '树', pinyin: 'shù', meaning: '建树, 立业', element: '木' },
    { char: '权', pinyin: 'quán', meaning: '权衡, 担当', element: '木' },
  ],

  '火': [
    { char: '炎', pinyin: 'yán', meaning: '热烈, 兴旺', element: '火' },
    { char: '焱', pinyin: 'yàn', meaning: '火光, 炽热', element: '火' },
    { char: '煜', pinyin: 'yù', meaning: '照耀, 辉煌', element: '火' },
    { char: '昭', pinyin: 'zhāo', meaning: '明亮, 显著', element: '火' },
    { char: '晖', pinyin: 'huī', meaning: '阳光, 温暖', element: '火' },
    { char: '旭', pinyin: 'xù', meaning: '朝阳, 进取', element: '火' },
    { char: '亮', pinyin: 'liàng', meaning: '明亮, 显达', element: '火' },
    { char: '辉', pinyin: 'huī', meaning: '光辉, 荣耀', element: '火' },
    { char: '炜', pinyin: 'wěi', meaning: '光明, 炜煌', element: '火' },
    { char: '炯', pinyin: 'jiǒng', meaning: '明亮, 炯炯', element: '火' },
    { char: '炫', pinyin: 'xuàn', meaning: '光彩, 显耀', element: '火' },
    { char: '晗', pinyin: 'hán', meaning: '天将明, 希望', element: '火' },
    { char: '晟', pinyin: 'shèng', meaning: '光明炽盛', element: '火' },
    { char: '昊', pinyin: 'hào', meaning: '苍天, 广大', element: '火' },
    { char: '晔', pinyin: 'yè', meaning: '光明, 美盛', element: '火' },
    { char: '煦', pinyin: 'xù', meaning: '温暖, 阳光', element: '火' },
    { char: '焕', pinyin: 'huàn', meaning: '焕发, 鲜明', element: '火' },
    { char: '熹', pinyin: 'xī', meaning: '光明, 兴盛', element: '火' },
    { char: '灿', pinyin: 'càn', meaning: '灿烂, 光明', element: '火' },
    { char: '炳', pinyin: 'bǐng', meaning: '炳耀, 显著', element: '火' },
  ],

  '土': [
    { char: '坤', pinyin: 'kūn', meaning: '大地, 包容', element: '土' },
    { char: '城', pinyin: 'chéng', meaning: '城池, 稳固', element: '土' },
    { char: '基', pinyin: 'jī', meaning: '根基, 稳固', element: '土' },
    { char: '岚', pinyin: 'lán', meaning: '山岚, 清雅', element: '土' },
    { char: '岩', pinyin: 'yán', meaning: '岩石, 坚定', element: '土' },
    { char: '峰', pinyin: 'fēng', meaning: '山峰, 高远', element: '土' },
    { char: '岱', pinyin: 'dài', meaning: '泰山, 稳重', element: '土' },
    { char: '宇', pinyin: 'yǔ', meaning: '宇宙, 广阔', element: '土' },
    { char: '宥', pinyin: 'yòu', meaning: '宽容, 仁厚', element: '土' },
    { char: '羽', pinyin: 'yǔ', meaning: '羽毛, 自由', element: '土' },
    { char: '允', pinyin: 'yǔn', meaning: '允诺, 诚信', element: '土' },
    { char: '益', pinyin: 'yì', meaning: '增益, 利益', element: '土' },
    { char: '逸', pinyin: 'yì', meaning: '飘逸, 闲适', element: '土' },
    { char: '禹', pinyin: 'yǔ', meaning: '大禹, 治水', element: '土' },
    { char: '坦', pinyin: 'tǎn', meaning: '坦荡, 磊落', element: '土' },
    { char: '堂', pinyin: 'táng', meaning: '堂堂, 正大', element: '土' },
    { char: '尧', pinyin: 'yáo', meaning: '尧舜, 圣明', element: '土' },
    { char: '舜', pinyin: 'shùn', meaning: '大舜, 德行', element: '土' },
    { char: '垚', pinyin: 'yáo', meaning: '土高, 稳如山', element: '土' },
    { char: '远', pinyin: 'yuǎn', meaning: '远大, 深邃', element: '土' },
  ],

  '金': [
    { char: '锐', pinyin: 'ruì', meaning: '锐利, 敏捷', element: '金' },
    { char: '钧', pinyin: 'jūn', meaning: '钧衡, 公正', element: '金' },
    { char: '铮', pinyin: 'zhēng', meaning: '铮铮, 刚正', element: '金' },
    { char: '鑫', pinyin: 'xīn', meaning: '兴盛, 财富', element: '金' },
    { char: '靖', pinyin: 'jìng', meaning: '安定, 平安', element: '金' },
    { char: '修', pinyin: 'xiū', meaning: '修身, 美好', element: '金' },
    { char: '瑾', pinyin: 'jǐn', meaning: '美玉, 怀瑾', element: '金' },
    { char: '锋', pinyin: 'fēng', meaning: '锋锐, 勇决', element: '金' },
    { char: '镭', pinyin: 'léi', meaning: '雷厉, 果敢', element: '金' },
    { char: '锴', pinyin: 'kǎi', meaning: '刚正不阿', element: '金' },
    { char: '钦', pinyin: 'qīn', meaning: '钦敬, 尊重', element: '金' },
    { char: '铭', pinyin: 'míng', meaning: '铭记, 显著', element: '金' },
    { char: '瑞', pinyin: 'ruì', meaning: '瑞气, 祥瑞', element: '金' },
    { char: '锦', pinyin: 'jǐn', meaning: '锦绣, 华美', element: '金' },
    { char: '珺', pinyin: 'jùn', meaning: '美玉, 高洁', element: '金' },
    { char: '玥', pinyin: 'yuè', meaning: '神珠, 神秘', element: '金' },
    { char: '钰', pinyin: 'yù', meaning: '宝物, 珍贵', element: '金' },
    { char: '善', pinyin: 'shàn', meaning: '善良, 美好', element: '金' },
    { char: '钢', pinyin: 'gāng', meaning: '坚强, 不屈', element: '金' },
    { char: '铁', pinyin: 'tiě', meaning: '铁骨铮铮', element: '金' },
  ],

  '水': [
    { char: '海', pinyin: 'hǎi', meaning: '大海, 广阔', element: '水' },
    { char: '浩', pinyin: 'hào', meaning: '浩瀚, 广大', element: '水' },
    { char: '清', pinyin: 'qīng', meaning: '清雅, 纯净', element: '水' },
    { char: '泉', pinyin: 'quán', meaning: '泉水, 智慧', element: '水' },
    { char: '泽', pinyin: 'zé', meaning: '恩泽, 润泽', element: '水' },
    { char: '瀚', pinyin: 'hàn', meaning: '浩瀚, 广大', element: '水' },
    { char: '涛', pinyin: 'tāo', meaning: '波涛, 壮阔', element: '水' },
    { char: '潇', pinyin: 'xiāo', meaning: '潇洒, 豁达', element: '水' },
    { char: '潜', pinyin: 'qián', meaning: '潜力, 蓄势', element: '水' },
    { char: '瀛', pinyin: 'yíng', meaning: '瀛洲, 广远', element: '水' },
    { char: '沛', pinyin: 'pèi', meaning: '充沛, 盛大', element: '水' },
    { char: '沂', pinyin: 'yí', meaning: '沂水, 源远', element: '水' },
    { char: '沅', pinyin: 'yuán', meaning: '沅江, 源远', element: '水' },
    { char: '浚', pinyin: 'jùn', meaning: '浚深, 疏通', element: '水' },
    { char: '澎', pinyin: 'péng', meaning: '磅礴, 雄浑', element: '水' },
    { char: '潍', pinyin: 'wéi', meaning: '潍水, 涓涓', element: '水' },
    { char: '灏', pinyin: 'hào', meaning: '灏大, 广远', element: '水' },
    { char: '澔', pinyin: 'hào', meaning: '澔渺, 广大', element: '水' },
    { char: '滟', pinyin: 'yàn', meaning: '滟潋, 水光', element: '水' },
    { char: '渊', pinyin: 'yuān', meaning: '深渊, 深厚', element: '水' },
  ],

};

// 女名常用字 (按五行) — 突出柔美、灵秀、雅致
const FEMALE_CHARS: CharPool = {
  '木': [
    { char: '梓', pinyin: 'zǐ', meaning: '梓树, 柔美', element: '木' },
    { char: '芸', pinyin: 'yún', meaning: '芸香, 雅致', element: '木' },
    { char: '芊', pinyin: 'qiān', meaning: '芊芊, 柔美', element: '木' },
    { char: '萱', pinyin: 'xuān', meaning: '萱草, 忘忧', element: '木' },
    { char: '茉', pinyin: 'mò', meaning: '茉莉, 清香', element: '木' },
    { char: '梨', pinyin: 'lí', meaning: '梨花, 纯洁', element: '木' },
    { char: '桃', pinyin: 'táo', meaning: '桃花, 娇艳', element: '木' },
    { char: '梅', pinyin: 'méi', meaning: '梅花, 高洁', element: '木' },
    { char: '兰', pinyin: 'lán', meaning: '兰花, 高雅', element: '木' },
    { char: '蕙', pinyin: 'huì', meaning: '蕙质兰心', element: '木' },
    { char: '薇', pinyin: 'wēi', meaning: '蔷薇, 美丽', element: '木' },
    { char: '茗', pinyin: 'míng', meaning: '茗香, 清雅', element: '木' },
    { char: '苒', pinyin: 'rǎn', meaning: '苒苒, 柔美', element: '木' },
    { char: '茜', pinyin: 'qiàn', meaning: '茜色, 鲜艳', element: '木' },
    { char: '菡', pinyin: 'hàn', meaning: '菡萏, 荷花', element: '木' },
    { char: '菱', pinyin: 'líng', meaning: '菱花, 秀丽', element: '木' },
    { char: '芙', pinyin: 'fú', meaning: '芙蓉, 清丽', element: '木' },
    { char: '蕊', pinyin: 'ruǐ', meaning: '花蕊, 娇嫩', element: '木' },
    { char: '杏', pinyin: 'xìng', meaning: '杏花, 温润', element: '木' },
    { char: '樱', pinyin: 'yīng', meaning: '樱花, 绚烂', element: '木' },
  ],

  '火': [
    { char: '宁', pinyin: 'níng', meaning: '安宁, 平和', element: '火' },
    { char: '彤', pinyin: 'tóng', meaning: '红色, 喜气', element: '火' },
    { char: '丹', pinyin: 'dān', meaning: '丹心, 赤诚', element: '火' },
    { char: '夏', pinyin: 'xià', meaning: '夏日, 热情', element: '火' },
    { char: '晴', pinyin: 'qíng', meaning: '晴朗, 明亮', element: '火' },
    { char: '晗', pinyin: 'hán', meaning: '天将明, 希望', element: '火' },
    { char: '昕', pinyin: 'xīn', meaning: '黎明, 希望', element: '火' },
    { char: '曦', pinyin: 'xī', meaning: '晨光, 阳光', element: '火' },
    { char: '昭', pinyin: 'zhāo', meaning: '明亮, 显著', element: '火' },
    { char: '暖', pinyin: 'nuǎn', meaning: '温暖, 亲切', element: '火' },
    { char: '盈', pinyin: 'yíng', meaning: '丰盈, 圆满', element: '火' },
    { char: '璐', pinyin: 'lù', meaning: '美玉, 珍贵', element: '火' },
    { char: '煜', pinyin: 'yù', meaning: '照耀, 辉煌', element: '火' },
    { char: '晶', pinyin: 'jīng', meaning: '水晶, 晶莹', element: '火' },
    { char: '焕', pinyin: 'huàn', meaning: '焕发, 鲜明', element: '火' },
    { char: '烁', pinyin: 'shuò', meaning: '闪烁, 明亮', element: '火' },
    { char: '霓', pinyin: 'ní', meaning: '霓裳, 美丽', element: '火' },
    { char: '霞', pinyin: 'xiá', meaning: '云霞, 绚丽', element: '火' },
    { char: '灵', pinyin: 'líng', meaning: '灵秀, 聪慧', element: '火' },
    { char: '灿', pinyin: 'càn', meaning: '灿烂, 光明', element: '火' },
  ],

  '土': [
    { char: '安', pinyin: 'ān', meaning: '安宁, 平安', element: '土' },
    { char: '宇', pinyin: 'yǔ', meaning: '宇宙, 广阔', element: '土' },
    { char: '宥', pinyin: 'yòu', meaning: '宽容, 仁厚', element: '土' },
    { char: '羽', pinyin: 'yǔ', meaning: '羽毛, 自由', element: '土' },
    { char: '岚', pinyin: 'lán', meaning: '山岚, 清雅', element: '土' },
    { char: '婉', pinyin: 'wǎn', meaning: '婉约, 柔美', element: '土' },
    { char: '娴', pinyin: 'xián', meaning: '娴静, 文雅', element: '土' },
    { char: '静', pinyin: 'jìng', meaning: '静美, 安宁', element: '土' },
    { char: '怡', pinyin: 'yí', meaning: '怡然, 喜悦', element: '土' },
    { char: '悦', pinyin: 'yuè', meaning: '愉悦, 欢喜', element: '土' },
    { char: '妍', pinyin: 'yán', meaning: '妍丽, 美丽', element: '土' },
    { char: '雯', pinyin: 'wén', meaning: '云纹, 雅致', element: '土' },
    { char: '琦', pinyin: 'qí', meaning: '美玉, 珍奇', element: '土' },
    { char: '珂', pinyin: 'kē', meaning: '珂玉, 洁白', element: '土' },
    { char: '琢', pinyin: 'zhuó', meaning: '琢磨, 精进', element: '土' },
    { char: '雅', pinyin: 'yǎ', meaning: '雅致, 高尚', element: '土' },
    { char: '媛', pinyin: 'yuàn', meaning: '婀娜, 美好', element: '土' },
    { char: '宛', pinyin: 'wǎn', meaning: '宛转, 柔美', element: '土' },
    { char: '婧', pinyin: 'jìng', meaning: '婧秀, 美好', element: '土' },
    { char: '媱', pinyin: 'yáo', meaning: '美好, 轻盈', element: '土' },
  ],

  '金': [
    { char: '锦', pinyin: 'jǐn', meaning: '锦绣, 华美', element: '金' },
    { char: '铭', pinyin: 'míng', meaning: '铭记, 显著', element: '金' },
    { char: '瑞', pinyin: 'ruì', meaning: '瑞气, 祥瑞', element: '金' },
    { char: '珺', pinyin: 'jùn', meaning: '美玉, 高洁', element: '金' },
    { char: '玥', pinyin: 'yuè', meaning: '神珠, 神秘', element: '金' },
    { char: '钰', pinyin: 'yù', meaning: '宝物, 珍贵', element: '金' },
    { char: '善', pinyin: 'shàn', meaning: '善良, 美好', element: '金' },
    { char: '瑾', pinyin: 'jǐn', meaning: '美玉, 怀瑾', element: '金' },
    { char: '瑶', pinyin: 'yáo', meaning: '美玉, 珍贵', element: '金' },
    { char: '瑛', pinyin: 'yīng', meaning: '美玉, 晶莹', element: '金' },
    { char: '珍', pinyin: 'zhēn', meaning: '珍贵, 宝贝', element: '金' },
    { char: '珠', pinyin: 'zhū', meaning: '明珠, 圆润', element: '金' },
    { char: '珊', pinyin: 'shān', meaning: '珊瑚, 美丽', element: '金' },
    { char: '琬', pinyin: 'wǎn', meaning: '美玉, 温润', element: '金' },
    { char: '琪', pinyin: 'qí', meaning: '美玉, 珍异', element: '金' },
    { char: '琳', pinyin: 'lín', meaning: '美玉, 琳琅', element: '金' },
    { char: '璎', pinyin: 'yīng', meaning: '璎珞, 珠翠', element: '金' },
    { char: '钧', pinyin: 'jūn', meaning: '钧衡, 公正', element: '金' },
    { char: '钦', pinyin: 'qīn', meaning: '钦敬, 尊重', element: '金' },
    { char: '铮', pinyin: 'zhēng', meaning: '铮铮, 刚正', element: '金' },
  ],

  '水': [
    { char: '涵', pinyin: 'hán', meaning: '涵养, 包容', element: '水' },
    { char: '沁', pinyin: 'qìn', meaning: '沁人, 芬芳', element: '水' },
    { char: '溪', pinyin: 'xī', meaning: '溪流, 灵动', element: '水' },
    { char: '湘', pinyin: 'xiāng', meaning: '湘江, 灵动', element: '水' },
    { char: '滢', pinyin: 'yíng', meaning: '清澈, 晶莹', element: '水' },
    { char: '雨', pinyin: 'yǔ', meaning: '雨水, 润泽', element: '水' },
    { char: '雪', pinyin: 'xuě', meaning: '白雪, 纯洁', element: '水' },
    { char: '露', pinyin: 'lù', meaning: '露珠, 清新', element: '水' },
    { char: '冰', pinyin: 'bīng', meaning: '冰雪, 纯净', element: '水' },
    { char: '汐', pinyin: 'xī', meaning: '晚潮, 美丽', element: '水' },
    { char: '澜', pinyin: 'lán', meaning: '波澜, 壮阔', element: '水' },
    { char: '潇', pinyin: 'xiāo', meaning: '潇洒, 美丽', element: '水' },
    { char: '潞', pinyin: 'lù', meaning: '潞水, 涓涓', element: '水' },
    { char: '淳', pinyin: 'chún', meaning: '淳美, 质朴', element: '水' },
    { char: '润', pinyin: 'rùn', meaning: '润泽, 温润', element: '水' },
    { char: '澄', pinyin: 'chéng', meaning: '澄澈, 清朗', element: '水' },
    { char: '洁', pinyin: 'jié', meaning: '洁白, 纯粹', element: '水' },
    { char: '湄', pinyin: 'méi', meaning: '湄洲, 秀丽', element: '水' },
    { char: '涟', pinyin: 'lián', meaning: '涟漪, 柔美', element: '水' },
    { char: '漪', pinyin: 'yī', meaning: '涟漪, 美丽', element: '水' },
  ],

};

// 男女通用字 (按五行) — 不带明显性别色彩
const NEUTRAL_CHARS: CharPool = {
  '木': [
    { char: '艺', pinyin: 'yì', meaning: '艺术, 多才', element: '木' },
    { char: '若', pinyin: 'ruò', meaning: '如同, 灵动', element: '木' },
    { char: '萱', pinyin: 'xuān', meaning: '萱草, 忘忧', element: '木' },
    { char: '茉', pinyin: 'mò', meaning: '茉莉, 清香', element: '木' },
    { char: '芸', pinyin: 'yún', meaning: '芸香, 雅致', element: '木' },
    { char: '楚', pinyin: 'chǔ', meaning: '清楚, 爽朗', element: '木' },
    { char: '慕', pinyin: 'mù', meaning: '羡慕, 向往', element: '木' },
    { char: '乔', pinyin: 'qiáo', meaning: '乔木, 高大', element: '木' },
    { char: '苗', pinyin: 'miáo', meaning: '禾苗, 茁壮', element: '木' },
    { char: '芯', pinyin: 'xīn', meaning: '灯芯, 玲珑', element: '木' },
  ],

  '火': [
    { char: '晗', pinyin: 'hán', meaning: '天将明, 希望', element: '火' },
    { char: '煦', pinyin: 'xù', meaning: '温暖, 阳光', element: '火' },
    { char: '昊', pinyin: 'hào', meaning: '苍天, 广大', element: '火' },
    { char: '暄', pinyin: 'xuān', meaning: '温暖, 春日', element: '火' },
    { char: '熙', pinyin: 'xī', meaning: '光明, 兴盛', element: '火' },
    { char: '昀', pinyin: 'yún', meaning: '日光, 温暖', element: '火' },
    { char: '炳', pinyin: 'bǐng', meaning: '炳耀, 显著', element: '火' },
    { char: '炫', pinyin: 'xuàn', meaning: '光彩, 显耀', element: '火' },
    { char: '晔', pinyin: 'yè', meaning: '光明, 美盛', element: '火' },
    { char: '烜', pinyin: 'xuǎn', meaning: '显赫, 盛大', element: '火' },
  ],

  '土': [
    { char: '安', pinyin: 'ān', meaning: '安宁, 平安', element: '土' },
    { char: '屹', pinyin: 'yì', meaning: '屹立, 坚定', element: '土' },
    { char: '峻', pinyin: 'jùn', meaning: '高峻, 挺拔', element: '土' },
    { char: '远', pinyin: 'yuǎn', meaning: '远大, 深邃', element: '土' },
    { char: '坦', pinyin: 'tǎn', meaning: '坦荡, 磊落', element: '土' },
    { char: '垚', pinyin: 'yáo', meaning: '土高, 稳如山', element: '土' },
    { char: '岩', pinyin: 'yán', meaning: '岩石, 坚定', element: '土' },
    { char: '垲', pinyin: 'kǎi', meaning: '高敞, 明朗', element: '土' },
    { char: '墉', pinyin: 'yōng', meaning: '城墙, 坚固', element: '土' },
    { char: '垦', pinyin: 'kěn', meaning: '垦拓, 开创', element: '土' },
  ],

  '金': [
    { char: '瑞', pinyin: 'ruì', meaning: '瑞气, 祥瑞', element: '金' },
    { char: '善', pinyin: 'shàn', meaning: '善良, 美好', element: '金' },
    { char: '诚', pinyin: 'chéng', meaning: '诚实, 真挚', element: '金' },
    { char: '信', pinyin: 'xìn', meaning: '诚信, 守诺', element: '金' },
    { char: '义', pinyin: 'yì', meaning: '正义, 仁义', element: '金' },
    { char: '谦', pinyin: 'qiān', meaning: '谦逊, 虚心', element: '金' },
    { char: '靖', pinyin: 'jìng', meaning: '安定, 平安', element: '金' },
    { char: '修', pinyin: 'xiū', meaning: '修身, 美好', element: '金' },
    { char: '庆', pinyin: 'qìng', meaning: '庆贺, 喜乐', element: '金' },
    { char: '舒', pinyin: 'shū', meaning: '舒展, 舒适', element: '金' },
  ],

  '水': [
    { char: '洁', pinyin: 'jié', meaning: '洁白, 纯粹', element: '水' },
    { char: '淳', pinyin: 'chún', meaning: '淳美, 质朴', element: '水' },
    { char: '润', pinyin: 'rùn', meaning: '润泽, 温润', element: '水' },
    { char: '澄', pinyin: 'chéng', meaning: '澄澈, 清朗', element: '水' },
    { char: '清', pinyin: 'qīng', meaning: '清雅, 纯净', element: '水' },
    { char: '渊', pinyin: 'yuān', meaning: '深渊, 深厚', element: '水' },
    { char: '源', pinyin: 'yuán', meaning: '源泉, 根本', element: '水' },
    { char: '溪', pinyin: 'xī', meaning: '溪流, 灵动', element: '水' },
    { char: '雨', pinyin: 'yǔ', meaning: '雨水, 润泽', element: '水' },
    { char: '漫', pinyin: 'màn', meaning: '漫漫, 悠长', element: '水' },
  ],

};

const CURATED_PAIRS: Record<Gender, Record<Element, Array<[string, string]>>> = {
  male: {
    木: [['梓', '楷'], ['柏', '森'], ['楠', '松']],
    火: [['煜', '昭'], ['昊', '晖'], ['炜', '煦']],
    土: [['宇', '坤'], ['峻', '峰'], ['远', '城']],
    金: [['铭', '钧'], ['锐', '锦'], ['靖', '铮']],
    水: [['浩', '泽'], ['清', '源'], ['瀚', '涛']],
  },
  female: {
    木: [['梓', '萱'], ['芸', '薇'], ['芊', '蕙']],
    火: [['昕', '彤'], ['晴', '曦'], ['丹', '宁']],
    土: [['婉', '岚'], ['怡', '安'], ['雅', '宛']],
    金: [['锦', '瑶'], ['珺', '玥'], ['瑞', '琳']],
    水: [['沁', '涵'], ['汐', '澜'], ['雨', '洁']],
  },
};

const CURATED_ENGLISH_MEANINGS: Record<string, string> = {
  梓: 'catalpa tree', 楷: 'model and standard', 柏: 'cypress', 森: 'forest', 楠: 'nanmu tree', 松: 'pine',
  煜: 'radiant light', 昭: 'bright and clear', 昊: 'vast sky', 晖: 'sunlight', 炜: 'brilliant light', 煦: 'warm sunlight',
  宇: 'space and bearing', 坤: 'earth and receptiveness', 峻: 'lofty and rigorous', 峰: 'mountain peak', 远: 'far-reaching', 城: 'city wall and steadfastness',
  铭: 'engraved remembrance', 钧: 'balance and weight', 锐: 'sharp and keen', 锦: 'brocade and splendor', 靖: 'calm and peaceful', 铮: 'resonance and integrity',
  浩: 'vast and abundant', 泽: 'grace and beneficence', 清: 'clear and pure', 源: 'source and origin', 瀚: 'vast and expansive', 涛: 'great waves',
  萱: 'daylily', 芸: 'fragrant herb', 薇: 'fern', 芊: 'lush greenery', 蕙: 'fragrant orchid',
  昕: 'dawn light', 彤: 'radiant red', 晴: 'clear sky', 曦: 'morning sunlight', 丹: 'cinnabar red', 宁: 'peace and tranquility',
  婉: 'gentle and graceful', 岚: 'mountain mist', 怡: 'harmony and joy', 安: 'peace and security', 雅: 'elegance and refinement', 宛: 'gentle and graceful',
  瑶: 'precious jade', 珺: 'fine jade', 玥: 'legendary pearl', 瑞: 'jade emblem', 琳: 'beautiful jade',
  沁: 'refreshing and permeating', 涵: 'contain and cultivate', 汐: 'evening tide', 澜: 'great waves', 雨: 'rain', 洁: 'clean and pure',
};

const POOL_ENGLISH_MEANINGS: Record<string, string> = {
  林: 'forest and flourishing', 榕: 'banyan tree and shelter', 杰: 'outstanding talent', 栋: 'ridgepole and responsibility',
  桦: 'birch and uprightness', 榆: 'elm and simplicity', 桢: 'pillar and backbone', 荣: 'glory and radiance',
  彬: 'refined and well-mannered', 桐: 'phoenix tree and nobility', 桓: 'majestic and mighty', 材: 'timber and capability',
  树: 'tree and achievement', 权: 'balance and responsibility', 炎: 'flame and flourishing', 焱: 'blazing flames',
  旭: 'rising sun and ambition', 亮: 'bright and distinguished', 辉: 'radiance and glory', 炯: 'bright and piercing',
  炫: 'dazzling brilliance', 晗: 'daybreak and hope', 晟: 'bright and flourishing', 晔: 'bright and splendid',
  焕: 'radiant and renewed', 熹: 'bright and flourishing', 灿: 'splendid and bright', 炳: 'bright and notable',
  基: 'foundation and stability', 岩: 'rock and steadfastness', 岱: 'Mount Tai and steadiness', 宥: 'tolerance and kindness',
  羽: 'feather and freedom', 允: 'promise and integrity', 益: 'benefit and increase', 逸: 'ease and elegance',
  禹: 'Yu the Great, tamer of floods', 坦: 'open and upright', 堂: 'hall and dignity', 尧: 'Sage-king Yao',
  舜: 'Sage-king Shun and virtue', 垚: 'high earth, steady as a mountain', 鑫: 'prosperity and wealth', 修: 'self-cultivation and grace',
  瑾: 'fine jade and inner virtue', 锋: 'edge and decisiveness', 镭: 'radium; swift and resolute', 锴: 'upright and incorruptible',
  钦: 'respect and admiration', 钰: 'treasure and preciousness', 善: 'goodness and kindness', 钢: 'steel and resilience',
  铁: 'iron and unyielding integrity', 海: 'sea and vastness', 泉: 'spring and wisdom', 潇: 'free and unrestrained',
  潜: 'potential and quiet depth', 瀛: 'ocean isles and vastness', 沛: 'abundance and fullness', 沂: 'Yi River and long source',
  沅: 'Yuan River and long source', 浚: 'dredging and clearing the way', 澎: 'surging and majestic', 潍: 'Wei River and gentle flow',
  灏: 'vast and far-reaching', 澔: 'vast and expansive', 滟: 'shimmering water light', 渊: 'deep pool and depth',
  茉: 'jasmine and fragrance', 梨: 'pear blossom and purity', 桃: 'peach blossom and charm', 梅: 'plum blossom and nobility',
  兰: 'orchid and elegance', 茗: 'tea fragrance and refinement', 苒: 'lush and gentle growth', 茜: 'madder red and vividness',
  菡: 'lotus bud', 菱: 'water caltrop flower and grace', 芙: 'lotus and purity', 蕊: 'flower stamen and delicacy',
  杏: 'apricot blossom and warmth', 樱: 'cherry blossom and splendor', 夏: 'summer and warmth', 暖: 'warmth and kindness',
  盈: 'fullness and completeness', 璐: 'fine jade and preciousness', 晶: 'crystal and clarity', 烁: 'sparkling and bright',
  霓: 'secondary rainbow and beauty', 霞: 'rosy clouds and splendor', 灵: 'spirit and cleverness', 娴: 'quiet grace and refinement',
  静: 'serenity and peace', 悦: 'joy and delight', 妍: 'beauty and grace', 雯: 'cloud patterns and elegance',
  琦: 'fine jade and rarity', 珂: 'jade-like stone and purity', 琢: 'carving jade and refinement', 媛: 'grace and beauty',
  婧: 'grace and beauty', 媱: 'beauty and lightness', 瑛: 'jade luster and clarity', 珍: 'preciousness and treasure',
  珠: 'pearl and roundness', 珊: 'coral and beauty', 琬: 'fine jade and gentleness', 琪: 'fine jade and rarity',
  璎: 'jade necklace and ornament', 溪: 'stream and liveliness', 湘: 'Xiang River and liveliness', 滢: 'clear and sparkling water',
  雪: 'snow and purity', 露: 'dew and freshness', 冰: 'ice and purity', 潞: 'Lu River and gentle flow',
  淳: 'simplicity and purity', 润: 'moistening and gentleness', 澄: 'clarity and brightness', 湄: 'Meizhou isle and grace',
  涟: 'ripples and gentleness', 漪: 'ripples and beauty', 艺: 'art and versatility', 若: 'likeness and liveliness',
  楚: 'clarity and forthrightness', 慕: 'admiration and longing', 乔: 'tall tree and stature', 苗: 'seedling and vigor',
  芯: 'wick and delicacy', 暄: 'warmth and spring sun', 熙: 'brightness and flourishing', 昀: 'sunlight and warmth',
  烜: 'splendor and grandeur', 屹: 'towering and steadfast', 垲: 'high, open ground and brightness', 墉: 'city wall and solidity',
  垦: 'land reclamation and pioneering', 诚: 'honesty and sincerity', 信: 'trust and keeping one\'s word', 义: 'righteousness and justice',
  谦: 'humility and modesty', 庆: 'celebration and joy', 舒: 'ease and comfort', 漫: 'boundless and leisurely',
};

function englishMeaningOf(char: string): string {
  // 全池 202 个不重复字均有英文义；此回退仅作防御，诚实标注而非编造释义。
  return CURATED_ENGLISH_MEANINGS[char] ?? POOL_ENGLISH_MEANINGS[char] ?? 'English gloss pending';
}

function parseUseGodElement(useGod: string): Element {
  if (useGod.includes('木')) return '木';
  if (useGod.includes('火')) return '火';
  if (useGod.includes('土')) return '土';
  if (useGod.includes('金')) return '金';
  return '水';
}

export interface NameCandidate {
  name: string;
  pinyin: string;
  meaning: string;
  meaningEn: string;
  characters: [CandidateCharacter, CandidateCharacter];
  elements: [Element, Element];
  matchedUseGodCount: number;
  selectionBasis: ('use-god-tag' | 'curated-gender-pool' | 'curated-neutral-pool' | 'seeded-pool-combination')[];
}

export interface NamingTimeOptions extends BaziCalcOptions {
  minute?: number;
  /**
   * 可选偏好文本（如点评重点/关注点）。参与候选种子排序，
   * 且与字义关键词命中的字会被优先考虑。调用方未传时不影响既有行为。
   */
  preference?: string;
}

export interface NamingSuggestionResult {
  method: {
    id: typeof NAMING_METHOD_VERSION;
    evidenceGrade: 'product-convention';
    characterElementBasis: 'editorial-tags-not-universal-fact';
    fiveGridUsed: false;
  };
  surname: string;
  gender: Gender;
  bazi: {
    dayMaster: string;
    dayMasterElement: string;
    useGod: string;
    avoidGod: string;
    useGodElement: Element;
  };
  candidates: NameCandidate[];
  inputSolar: { year: number; month: number; day: number; hour: number; minute: number };
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  timeAdjustment?: BaziTimeAdjustment;
}

type PoolEntry = NameChar & { source: 'curated-gender-pool' | 'curated-neutral-pool' };

/** 确定性种子哈希（FNV-1a + 雪崩），返回 [0, 1)。仅用于候选排序组织。 */
function seededUnit(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  return (hash >>> 0) / 0x100000000;
}

const TONE_MARKS: Record<string, number> = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1,
  á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2,
  ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3,
  à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4,
};

function pinyinTone(pinyin: string): number {
  for (const char of pinyin) {
    if (TONE_MARKS[char]) return TONE_MARKS[char];
  }
  return 0;
}

function pinyinBase(pinyin: string): string {
  return pinyin
    .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i').replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔùǖǘǚǜ]/g, 'u');
}

function buildCandidates(
  bazi: ReturnType<typeof calcBazi>,
  gender: Gender,
  surname: string,
  preference: string,
  wanted: number,
): NameCandidate[] {
  const useGodEl = parseUseGodElement(bazi.useGod);
  const primaryPool = gender === 'male' ? MALE_CHARS : FEMALE_CHARS;
  // 用神标签字池：性别池 20 字 + 中性池 10 字（去重后约 28 字），两字均命中用神标签。
  const pool: PoolEntry[] = [];
  const seenChars = new Set<string>();
  for (const entry of primaryPool[useGodEl]) {
    if (seenChars.has(entry.char)) continue;
    seenChars.add(entry.char);
    pool.push({ ...entry, source: 'curated-gender-pool' });
  }
  for (const entry of NEUTRAL_CHARS[useGodEl]) {
    if (seenChars.has(entry.char)) continue;
    seenChars.add(entry.char);
    pool.push({ ...entry, source: 'curated-neutral-pool' });
  }

  const curatedPairs = CURATED_PAIRS[gender][useGodEl];
  const curatedPairKeys = new Set(curatedPairs.map(([a, b]) => a + b));
  const curatedChars = new Set(curatedPairs.flat());
  const surnameChars = new Set(Array.from(surname));
  const seed = [
    surname,
    gender,
    bazi.fourPillars.year.ganzhi,
    bazi.fourPillars.month.ganzhi,
    bazi.fourPillars.day.ganzhi,
    bazi.fourPillars.hour.ganzhi,
    bazi.dayMaster,
    bazi.useGod,
    bazi.inputSolar.year, bazi.inputSolar.month, bazi.inputSolar.day,
    bazi.inputSolar.hour, bazi.inputSolar.minute,
    preference,
  ].join('|');

  type Scored = { first: PoolEntry; second: PoolEntry; score: number };
  const scored: Scored[] = [];
  for (const first of pool) {
    if (surnameChars.has(first.char)) continue;
    for (const second of pool) {
      if (first.char === second.char || surnameChars.has(second.char)) continue;
      // 同音节（去声调同拼音）组合读起来易混，直接排除。
      if (pinyinBase(first.pinyin) === pinyinBase(second.pinyin)) continue;
      let score = seededUnit(`${seed}|${first.char}${second.char}`) * 100;
      if (curatedPairKeys.has(first.char + second.char)) score += 18;
      if (curatedChars.has(first.char)) score += 4;
      if (curatedChars.has(second.char)) score += 4;
      if (first.source === 'curated-neutral-pool') score -= 6;
      if (second.source === 'curated-neutral-pool') score -= 6;
      // 声调错落是普通话读音层面的编辑偏好，非姓名学结论。
      score += pinyinTone(first.pinyin) !== pinyinTone(second.pinyin) ? 6 : -4;
      if (preference) {
        for (const entry of [first, second]) {
          if (preference.includes(entry.char)) score += 25;
          const keywords = entry.meaning.split(/[,，\s]+/).filter((word) => word.length >= 2);
          if (keywords.some((word) => preference.includes(word))) score += 8;
        }
      }
      scored.push({ first, second, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  // 贪心选取：候选之间不重复用字，保证 3 个候选彼此有区分度。
  const picked: Scored[] = [];
  const usedChars = new Set<string>();
  for (const item of scored) {
    if (picked.length >= wanted) break;
    if (usedChars.has(item.first.char) || usedChars.has(item.second.char)) continue;
    picked.push(item);
    usedChars.add(item.first.char);
    usedChars.add(item.second.char);
  }
  for (const item of scored) {
    if (picked.length >= wanted) break;
    if (!picked.includes(item)) picked.push(item);
  }

  return picked.map(({ first, second }) => {
    const firstCharacter = { char: first.char, pinyin: first.pinyin, meaning: first.meaning, element: first.element, meaningEn: englishMeaningOf(first.char) };
    const secondCharacter = { char: second.char, pinyin: second.pinyin, meaning: second.meaning, meaningEn: englishMeaningOf(second.char), element: second.element };
    const basis = new Set<NameCandidate['selectionBasis'][number]>([
      'use-god-tag',
      first.source,
      second.source,
      'seeded-pool-combination',
    ]);
    return {
      name: first.char + second.char,
      pinyin: `${first.pinyin} ${second.pinyin}`,
      meaning: `${first.meaning} · ${second.meaning}`,
      meaningEn: `${firstCharacter.meaningEn} · ${secondCharacter.meaningEn}`,
      characters: [firstCharacter, secondCharacter] as [CandidateCharacter, CandidateCharacter],
      elements: [first.element, second.element] as [Element, Element],
      matchedUseGodCount: Number(first.element === useGodEl) + Number(second.element === useGodEl),
      selectionBasis: Array.from(basis),
    };
  });
}

function dedupe(candidates: NameCandidate[]): NameCandidate[] {
  const seen = new Set<string>();
  const out: NameCandidate[] = [];
  for (const c of candidates) {
    if (seen.has(c.name)) continue;
    seen.add(c.name);
    out.push(c);
  }
  return out;
}

export function suggestNames(
  surname: string,
  year: number, month: number, day: number, hour: number,
  gender: Gender = 'male',
  count = 3,
  options?: NamingTimeOptions
): NamingSuggestionResult {
  const minute = options?.minute ?? 0;
  const bazi = calcBazi(year, month, day, hour, minute, gender, 'clock', options);
  const wanted = Math.min(Math.max(count, 3), 9);
  const candidates = dedupe(buildCandidates(bazi, gender, surname, options?.preference?.trim() ?? '', wanted)).slice(0, count);
  return {
    method: {
      id: NAMING_METHOD_VERSION,
      evidenceGrade: 'product-convention',
      characterElementBasis: 'editorial-tags-not-universal-fact',
      fiveGridUsed: false,
    },
    surname,
    gender,
    bazi: {
      dayMaster: bazi.dayMaster,
      dayMasterElement: bazi.dayMasterElement,
      useGod: bazi.useGod,
      avoidGod: bazi.avoidGod,
      useGodElement: parseUseGodElement(bazi.useGod),
    },
    candidates,
    inputSolar: bazi.inputSolar,
    solar: bazi.solar,
    timeAdjustment: bazi.timeAdjustment,
  };
}
