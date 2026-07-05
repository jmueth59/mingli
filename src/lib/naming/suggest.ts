// 起名算法 — 按性别分库 + 喜用神筛选 + 三才五格
// 算法: 输入姓氏 + 出生 + 性别 → 算出喜用神 → 从对应性别字库筛 → 计算三才五格 → 取 top 3
// 字库: 100 男 + 100 女 + 50 中性 ≈ 250 字 (去重后约 202), 基础覆盖
// TODO(Codex): 从康熙字典/起名网/词林正韵扩展到 1000+ 字 + 加 5 行笔画精确版

import { calcBazi, type BaziCalcOptions, type BaziTimeAdjustment } from '../bazi/bazi';
import { HOURS_LIST } from '../bazi/bazi';
export { HOURS_LIST };

type Element = '木' | '火' | '土' | '金' | '水';
export type Gender = 'male' | 'female';
type NameChar = { char: string; pinyin: string; meaning: string; element: Element };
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

// 38 个常用姓氏 + 简化康熙笔画 (实际起名应查康熙字典原版)
const SURNAME_STROKE: Record<string, number> = {
  '王': 4, '李': 7, '张': 7, '刘': 6, '陈': 7, '杨': 7, '赵': 9, '黄': 11, '周': 8, '吴': 7,
  '徐': 10, '孙': 6, '胡': 11, '朱': 6, '高': 10, '林': 8, '何': 7, '郭': 15, '马': 10, '罗': 20,
  '梁': 11, '宋': 7, '郑': 8, '谢': 12, '韩': 12, '唐': 10, '冯': 12, '于': 3, '董': 15, '萧': 19,
  '沈': 8, '曹': 11, '彭': 12, '曾': 12, '蒋': 12, '蔡': 14, '余': 7, '杜': 7, '叶': 15, '程': 12,
  '苏': 22, '魏': 18, '吕': 7, '丁': 2, '任': 6, '姚': 9, '卢': 16,
};

// 简化版康熙笔画 — 仅旧 80 字有值, 新 170 字缺数据 (默认 8)
// TODO(Codex): 用康熙字典 API 或词林正韵补完整 250 字笔画
// 康熙字典权威笔画 (2026-07-02)
// - 旧 80 字: Day 4 早期手算 (部分简化笔画不准) - 已用康熙值覆盖
// - 新 170 字: subagent 1 + subagent 2 cross-checked (kxzidian.com 康熙字典)
// - 跨源对比: subagent 1 (98 chars) 与 subagent 2 (82 chars) 在重叠 8 字上 100% 一致
// - Cross-checked: '远' 康熙 17 画 (百度康熙字典原文验证) → 旧手头 7 画 (简体笔画) 错误
// 数据源: https://www.kxzidian.com/?keyword=<字>
const SIMPLIFIED_STROKE: Record<string, number> = {
  '丹': 4, '义': 13, '乔': 12, '亮': 9, '信': 9,
  '修': 10, '允': 4, '兰': 23, '冰': 6, '善': 12,
  '坤': 8, '坦': 8, '垚': 9, '垣': 9, '垦': 9,
  '垲': 13, '城': 9, '基': 11, '堂': 11, '墉': 14,
  '夏': 10, '妍': 7, '娴': 15, '婉': 11, '婧': 11,
  '媛': 12, '媱': 13, '宁': 5, '宇': 6, '安': 6,
  '宥': 9, '尧': 12, '屹': 6, '岚': 12, '岩': 8,
  '岱': 8, '峰': 10, '峻': 10, '庆': 15, '彤': 7,
  '彬': 11, '怡': 9, '悦': 11, '慕': 15, '旭': 6,
  '昀': 8, '昊': 8, '昕': 8, '昭': 9, '晔': 16,
  '晖': 13, '晗': 11, '晟': 11, '晴': 12, '晶': 12,
  '暄': 13, '暖': 13, '曦': 20, '权': 22, '杏': 7,
  '材': 7, '杰': 12, '松': 8, '林': 8, '柏': 9,
  '栋': 12, '树': 16, '桃': 10, '桐': 10, '桓': 10,
  '桢': 13, '桦': 16, '梅': 11, '梓': 11, '梨': 11,
  '森': 12, '楚': 13, '楠': 13, '楷': 13, '榆': 13,
  '榕': 14, '樱': 21, '汐': 7, '沁': 8, '沂': 8,
  '沅': 8, '沛': 8, '泉': 9, '泽': 17, '洁': 10,
  '浚': 11, '浩': 11, '海': 11, '涛': 18, '涟': 15,
  '润': 16, '涵': 12, '淳': 12, '清': 12, '渊': 12,
  '湄': 13, '湘': 13, '源': 14, '溪': 14, '滟': 28,
  '滢': 19, '漪': 15, '漫': 15, '潇': 20, '潍': 18,
  '潜': 16, '潞': 16, '澄': 16, '澎': 16, '澔': 16,
  '澜': 21, '瀚': 20, '瀛': 20, '灏': 25, '灵': 24,
  '灿': 17, '炎': 6, '炜': 13, '炫': 9, '炯': 9,
  '炳': 9, '烁': 19, '烜': 10, '焕': 13, '焱': 12,
  '煜': 13, '煦': 13, '熙': 13, '熹': 16, '爽': 11,
  '玥': 9, '珂': 10, '珊': 10, '珍': 10, '珠': 11,
  '珺': 12, '琢': 13, '琦': 13, '琪': 13, '琬': 13,
  '琳': 13, '瑛': 14, '瑞': 14, '瑶': 15, '瑾': 16,
  '璎': 22, '璐': 17, '盈': 9, '禹': 9, '竹': 6,
  '舒': 12, '舜': 12, '艺': 21, '芊': 9, '芙': 10,
  '芯': 10, '芸': 10, '苒': 11, '苗': 11, '若': 11,
  '茉': 11, '茗': 12, '茜': 12, '荣': 14, '菡': 14,
  '菱': 14, '萧': 19, '萱': 15, '蕊': 18, '蕙': 18,
  '薇': 19, '诚': 14, '谦': 17, '辉': 15, '远': 17,
  '逸': 15, '鑫': 24, '钢': 16, '钦': 12, '钧': 12,
  '钰': 13, '铁': 21, '铭': 14, '铮': 16, '锋': 15,
  '锐': 15, '锦': 16, '锴': 17, '镭': 21, '雅': 12,
  '雨': 8, '雪': 11, '雯': 12, '霓': 16, '霞': 17,
  '露': 20, '靖': 13, '静': 16,
};

function strokeOf(c: string): number {
  return SIMPLIFIED_STROKE[c] || 8;
}

/** 三才五格计算 (简体简化版) */
function wuge(surname: string, char1: string, char2: string) {
  const sStroke = SURNAME_STROKE[surname] || 8;
  const c1Stroke = strokeOf(char1);
  const c2Stroke = strokeOf(char2);
  const tianGe = sStroke + 1;
  const renGe = sStroke + c1Stroke;
  const diGe = c1Stroke + c2Stroke;
  const waiGe = tianGe + diGe - renGe;
  const zongGe = sStroke + c1Stroke + c2Stroke;
  const elMap: Record<number, string> = { 1: '木', 2: '木', 3: '火', 4: '火', 5: '土', 6: '土', 7: '金', 8: '金', 9: '水', 0: '水' };
  const tianEl = elMap[tianGe % 10] || '木';
  const renEl = elMap[renGe % 10] || '木';
  const diEl = elMap[diGe % 10] || '木';
  return {
    tianGe, renGe, diGe, waiGe, zongGe,
    tianEl, renEl, diEl,
    sancai: `${tianEl}${renEl}${diEl}`,
  };
}

function parseUseGodElement(useGod: string): Element {
  if (useGod.includes('木')) return '木';
  if (useGod.includes('火')) return '火';
  if (useGod.includes('土')) return '土';
  if (useGod.includes('金')) return '金';
  return '水';
}

function scoreWuge(wg: ReturnType<typeof wuge>, useGodEl: Element, avoidGod: string): number {
  let score = 50;
  if (wg.sancai.split('').every(el => el === useGodEl)) score += 30;
  else if (wg.sancai.split('').filter(el => el === useGodEl).length === 2) score += 15;
  if (avoidGod && wg.sancai.split('').some(el => avoidGod.includes(el))) score -= 20;
  if ([1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 17, 18, 21, 23, 24, 25, 31, 32, 33, 35].includes(wg.zongGe)) score += 10;
  if ([2, 4, 9, 10, 12, 14, 19, 20, 22, 26, 27, 28, 29, 30, 34, 36].includes(wg.zongGe)) score -= 10;
  return score;
}

export interface NameCandidate {
  name: string;
  pinyin: string;
  meaning: string;
  wuge: ReturnType<typeof wuge>;
  useCase: string;
  score: number;
  inputSolar?: { year: number; month: number; day: number; hour: number; minute: number };
  solar?: { year: number; month: number; day: number; hour: number; minute: number };
  timeAdjustment?: BaziTimeAdjustment;
}

export interface NamingTimeOptions extends BaziCalcOptions {
  minute?: number;
}

function buildCandidates(surname: string, bazi: ReturnType<typeof calcBazi>, gender: Gender): NameCandidate[] {
  const useGodEl = parseUseGodElement(bazi.useGod);
  const primaryPool = gender === 'male' ? MALE_CHARS : FEMALE_CHARS;
  const mainChars: NameChar[] = [];
  for (const [el, chars] of Object.entries(primaryPool) as [Element, NameChar[]][]) {
    const weight = el === useGodEl ? 3 : 1;
    for (let i = 0; i < weight; i++) mainChars.push(...chars);
  }
  const secondaryPool: NameChar[] = [
    ...(gender === 'male' ? MALE_CHARS : FEMALE_CHARS)[useGodEl],
    ...NEUTRAL_CHARS[useGodEl],
  ];
  const avoidGod = bazi.avoidGod;
  const candidates: NameCandidate[] = [];
  for (const c1 of mainChars) {
    for (const c2 of secondaryPool) {
      if (c1.char === c2.char) continue;
      const wg = wuge(surname, c1.char, c2.char);
      const score = scoreWuge(wg, useGodEl, avoidGod);
      candidates.push({
        name: c1.char + c2.char,
        pinyin: c1.pinyin + ' ' + c2.pinyin,
        meaning: `${c1.meaning} · ${c2.meaning}`,
        wuge: wg,
        useCase: gender === 'male' ? '男孩更佳' : '女孩更佳',
        score,
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 50);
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
): NameCandidate[] {
  const minute = options?.minute ?? 0;
  const bazi = calcBazi(year, month, day, hour, minute, gender, 'clock', options);
  const candidates = dedupe(buildCandidates(surname, bazi, gender));
  const sliced = candidates.slice(0, count);
  // 把 bazi.dayMaster / useGod / dayMasterElement 附加到每个 candidate
  // route.ts line 89-91 读 (candidates[0] as any).dayMaster,
  // 之前 freemium 重构时丢了, 这里补回
  for (const c of sliced) {
    (c as any).dayMaster = bazi.dayMaster;
    (c as any).dayMasterElement = bazi.dayMasterElement;
    (c as any).useGod = bazi.useGod;
    c.inputSolar = bazi.inputSolar;
    c.solar = bazi.solar;
    c.timeAdjustment = bazi.timeAdjustment;
  }
  return sliced;
}
