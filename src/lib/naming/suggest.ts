// 起名候选字库 — 八字只决定候选字库的五行标签优先级。
// 汉字五行归类并无统一古法标准；这里的 element 是本站编辑字库标签，不能当作康熙字典或姓名学定论。

import { calcBazi, type BaziCalcOptions, type BaziTimeAdjustment } from '../bazi/bazi';
import { HOURS_LIST } from '../bazi/bazi';
export { HOURS_LIST };

export const NAMING_METHOD_VERSION = 'curated-character-tags-v1' as const;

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
  selectionBasis: ('use-god-tag' | 'curated-gender-pool' | 'curated-neutral-pool')[];
}

export interface NamingTimeOptions extends BaziCalcOptions {
  minute?: number;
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

function dedupeCharacters(chars: NameChar[]) {
  const seen = new Set<string>();
  return chars.filter((entry) => {
    if (seen.has(entry.char)) return false;
    seen.add(entry.char);
    return true;
  });
}

function buildCandidates(bazi: ReturnType<typeof calcBazi>, gender: Gender): NameCandidate[] {
  const useGodEl = parseUseGodElement(bazi.useGod);
  const primaryPool = gender === 'male' ? MALE_CHARS : FEMALE_CHARS;
  const characterIndex = new Map(dedupeCharacters([
    ...Object.values(primaryPool).flat(),
    ...Object.values(NEUTRAL_CHARS).flat(),
  ]).map((entry) => [entry.char, entry]));

  return CURATED_PAIRS[gender][useGodEl].map(([first, second]) => {
    const firstFacts = characterIndex.get(first);
    const secondFacts = characterIndex.get(second);
    const firstMeaningEn = CURATED_ENGLISH_MEANINGS[first];
    const secondMeaningEn = CURATED_ENGLISH_MEANINGS[second];
    if (!firstFacts || !secondFacts || !firstMeaningEn || !secondMeaningEn) {
      throw new Error(`Naming dictionary is missing ${first}${second}`);
    }
    const firstCharacter = { ...firstFacts, meaningEn: firstMeaningEn };
    const secondCharacter = { ...secondFacts, meaningEn: secondMeaningEn };
    return {
      name: first + second,
      pinyin: `${firstFacts.pinyin} ${secondFacts.pinyin}`,
      meaning: `${firstFacts.meaning} · ${secondFacts.meaning}`,
      meaningEn: `${firstMeaningEn} · ${secondMeaningEn}`,
      characters: [firstCharacter, secondCharacter],
      elements: [firstFacts.element, secondFacts.element],
      matchedUseGodCount: Number(firstFacts.element === useGodEl) + Number(secondFacts.element === useGodEl),
      selectionBasis: ['use-god-tag', 'curated-gender-pool'],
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
  const candidates = dedupe(buildCandidates(bazi, gender)).slice(0, count);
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
