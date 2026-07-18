// mingli 50 支文化签诗库 — 灵签
// 类别: 上上 / 上 / 中上 / 中 / 中下 / 下 / 下下
// 本库为文化创作内容，不对应特定寺庙、古籍或传统签谱。

export const QIAN_LIBRARY_VERSION = 'mingli-cultural-50-v1';

export type QianCategory = '上上' | '上' | '中上' | '中' | '中下' | '下' | '下下';

export interface Qian {
  id: number;                    // 1-50
  number: string;                // 签号 (中文)
  category: QianCategory;
  title: string;                 // 签题
  poem: string;                  // 签诗 (4 句或 2 句)
  interpretation: string;        // 旧版编辑签意 (当前生产 UI 不直接作为事实展示)
  /** 现代场景关键词,用于 AI 解签上下文 */
  scenarios: string[];
  element: '金' | '木' | '水' | '火' | '土'; // 五行归属
}

export const QIAN_LIST: Qian[] = [
  {
    id: 1, number: '第一签', category: '上上',
    title: '开天辟地',
    poem: '盘古开天辟地新,阴阳初判判分明。\n万物生从此中出,大吉大利万事兴。',
    interpretation: '此签大吉,诸事顺遂。但凡有所求,皆可成就,正所谓天时地利人和之时。',
    scenarios: ['求职', '创业', '求财', '姻缘'],
    element: '土',
  },
  {
    id: 2, number: '第二签', category: '上',
    title: '潜龙勿用',
    poem: '潜龙勿用待时飞,养晦藏光莫妄为。\n直待春雷惊蛰起,一朝变化上云梯。',
    interpretation: '时机未到,宜静守待时。不宜冒进,修养自身,待时机成熟方有大成。',
    scenarios: ['事业', '升职', '决策'],
    element: '水',
  },
  {
    id: 3, number: '第三签', category: '中上',
    title: '行云施雨',
    poem: '行云施雨润苍生,君子施恩泽被深。\n莫道此时无所用,机缘一到自然成。',
    interpretation: '积善之家必有余庆,行仁布施自有福报。虽是劳心劳力,终有所成。',
    scenarios: ['求财', '助人', '求医'],
    element: '水',
  },
  {
    id: 4, number: '第四签', category: '中',
    title: '风云际会',
    poem: '风云际会贵人和,得遇君子助无多。\n莫笑今朝贫且贱,回头看是富家翁。',
    interpretation: '贵人相助,但需自身努力方能转机。守正不阿,自有出头之日。',
    scenarios: ['求职', '求财', '合作'],
    element: '金',
  },
  {
    id: 5, number: '第五签', category: '上上',
    title: '独占鳌头',
    poem: '十年窗下苦功深,一朝金榜题名时。\n独占鳌头人共羡,锦衣还乡喜上眉。',
    interpretation: '大器晚成,功名有望。前期努力终有回报,此时收获满满。',
    scenarios: ['考试', '升职', '名声'],
    element: '火',
  },
  {
    id: 6, number: '第六签', category: '中下',
    title: '守株待兔',
    poem: '守株待兔笑痴人,妄想不劳自有成。\n劝君早醒回头看,辛勤耕耘方是真。',
    interpretation: '不可坐等机缘,需主动出击。守株待兔终成空,徒劳无功。',
    scenarios: ['求财', '事业'],
    element: '木',
  },
  {
    id: 7, number: '第七签', category: '上',
    title: '枯木逢春',
    poem: '枯木逢春再发芽,久旱甘雨润田家。\n沉疴得遇良医手,否极泰来转盛华。',
    interpretation: '困境将解,否极泰来。虽是久困,终有转机,但需耐心等待。',
    scenarios: ['健康', '困境', '转机'],
    element: '木',
  },
  {
    id: 8, number: '第八签', category: '中上',
    title: '月到天心',
    poem: '月到天心分外明,清风入户送凉生。\n举头不见云遮眼,一片冰心在玉壶。',
    interpretation: '心明如月,事有洞察。适合静心思过,审慎决策,自有明路。',
    scenarios: ['决策', '求学', '反思'],
    element: '金',
  },
  {
    id: 9, number: '第九签', category: '下下',
    title: '落井下石',
    poem: '落井下石小人为,劝君退步早抽身。\n莫贪眼前小便宜,免得灾祸及本身。',
    interpretation: '小人当道,是非缠身。宜退守不争,待小人势去方可行事。',
    scenarios: ['小人', '口舌', '诉讼'],
    element: '水',
  },
  {
    id: 10, number: '第十签', category: '上',
    title: '金榜题名',
    poem: '金榜题名喜气新,十年寒窗不负人。\n马前贵客相扶助,从此青云得路行。',
    interpretation: '功名可期,贵人相助。多年的付出将有所回报,前景光明。',
    scenarios: ['考试', '升职', '求职'],
    element: '金',
  },
  {
    id: 11, number: '第十一签', category: '中上',
    title: '雁过衡阳',
    poem: '雁过衡阳不再回,离人此去几时归。\n劝君莫怨天涯远,终有重逢一日期。',
    interpretation: '离别相思之苦,但终有重逢之日。宜寄托思念,耐心等待。',
    scenarios: ['出行', '离别', '感情'],
    element: '土',
  },
  {
    id: 12, number: '第十二签', category: '上上',
    title: '紫气东来',
    poem: '紫气东来三万里,圣人出函谷关时。\n今日相逢非偶然,万事如意尽相宜。',
    interpretation: '大吉之兆,万事顺心。圣贤之气庇护,所言所行皆得正果。',
    scenarios: ['事业', '求财', '姻缘', '出行'],
    element: '火',
  },
  {
    id: 13, number: '第十三签', category: '中',
    title: '孤舟漂泊',
    poem: '孤舟漂泊浪滔滔,风急水深不可操。\n劝君早把船头转,回头便是太平潮。',
    interpretation: '前路艰难,不宜前行。此时退守为上,改弦更张方有转机。',
    scenarios: ['事业', '决策', '转变'],
    element: '水',
  },
  {
    id: 14, number: '第十四签', category: '上',
    title: '龙跃在渊',
    poem: '龙跃在渊待时飞,一朝雷动九霄归。\n莫笑此时身屈伏,风云际会即光辉。',
    interpretation: '怀才不遇,时机未到。一旦风云际会,必当一飞冲天。',
    scenarios: ['事业', '才华', '等待'],
    element: '水',
  },
  {
    id: 15, number: '第十五签', category: '中上',
    title: '枯井生泉',
    poem: '枯井生泉香气清,枯木逢春叶重生。\n否极泰来天理在,一阳来复自亨通。',
    interpretation: '困境已过,生机萌发。此时重整旗鼓,必有新气象。',
    scenarios: ['转机', '复苏', '事业'],
    element: '水',
  },
  {
    id: 16, number: '第十六签', category: '中',
    title: '路遇险途',
    poem: '路遇险途行不通,劝君退步觅他踪。\n莫贪险路风光好,免得临头一场空。',
    interpretation: '前路多阻,不宜强求。改道而行,或有新天地。',
    scenarios: ['事业', '决策'],
    element: '土',
  },
  {
    id: 17, number: '第十七签', category: '上上',
    title: '青出于蓝',
    poem: '青出于蓝胜于蓝,冰寒于水寒于水。\n名师门下出高徒,后来居上无人比。',
    interpretation: '青出于蓝,后生可畏。学识日益精进,后辈胜过前人。',
    scenarios: ['求学', '后辈', '进步'],
    element: '木',
  },
  {
    id: 18, number: '第十八签', category: '下',
    title: '天降横祸',
    poem: '天降横祸不由人,劝君守分莫妄行。\n少管闲事多修己,免得灾祸及本身。',
    interpretation: '运势低迷,是非缠身。此时宜守不妄动,修身养性避祸。',
    scenarios: ['小人', '是非', '健康'],
    element: '火',
  },
  {
    id: 19, number: '第十九签', category: '上',
    title: '独占花魁',
    poem: '独占花魁独占春,百花丛里独超群。\n莫言今日风光好,要看来年更十分。',
    interpretation: '独占鳌头,出类拔萃。但需保持谦逊,来年更上一层楼。',
    scenarios: ['事业', '名声', '姻缘'],
    element: '木',
  },
  {
    id: 20, number: '第二十签', category: '中上',
    title: '鱼跃龙门',
    poem: '鱼跃龙门身价高,化龙飞去上青霄。\n劝君莫作等闲看,从此风雷助一毫。',
    interpretation: '关键时刻,飞龙在天。多年的努力将得回报,贵气十足。',
    scenarios: ['升职', '考试', '求财'],
    element: '水',
  },
  {
    id: 21, number: '第二十一签', category: '上',
    title: '日出东方',
    poem: '日出东方照大江,光辉万物尽辉煌。\n劝君莫负春光好,趁此时机大发祥。',
    interpretation: '万事兴隆,正逢其时。宜乘势而上,把握机遇,大展宏图。',
    scenarios: ['创业', '求财', '事业'],
    element: '火',
  },
  {
    id: 22, number: '第二十二签', category: '中下',
    title: '孤灯独守',
    poem: '孤灯独守夜深沉,劝君守志莫外寻。\n待得一阳来复日,自然枯木再逢春。',
    interpretation: '孤独寂寞,但需坚守。等待时机,枯木逢春自有日。',
    scenarios: ['守候', '孤独', '坚持'],
    element: '火',
  },
  {
    id: 23, number: '第二十三签', category: '上上',
    title: '凤凰于飞',
    poem: '凤凰于飞在岐山,锵锵和鸣声自闲。\n劝君莫失此时节,夫妻和合共百年。',
    interpretation: '佳偶天成,和合圆满。姻缘天定,夫妇和美,白头偕老。',
    scenarios: ['姻缘', '婚姻', '家庭'],
    element: '火',
  },
  {
    id: 24, number: '第二十四签', category: '中',
    title: '夜雨敲窗',
    poem: '夜雨敲窗梦不成,孤灯独坐到天明。\n劝君莫作愁眉事,且把闲愁付一觥。',
    interpretation: '忧思难忘,事有难言。但不宜沉溺,以酒消愁愁更愁,需另寻解脱。',
    scenarios: ['忧愁', '失眠', '思虑'],
    element: '水',
  },
  {
    id: 25, number: '第二十五签', category: '上',
    title: '拨云见日',
    poem: '拨云见日月光华,前路崎岖已无涯。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '阴霾散去,前景光明。之前的辛苦已过,新机遇在前方。',
    scenarios: ['转机', '事业', '决策'],
    element: '火',
  },
  {
    id: 26, number: '第二十六签', category: '中上',
    title: '雁归衡阳',
    poem: '雁归衡阳又一秋,行人路上得无忧。\n虽然别久终须见,静待佳音莫远求。',
    interpretation: '有归期,不远求。安心等待,好消息自来。',
    scenarios: ['等待', '回归', '团圆'],
    element: '金',
  },
  {
    id: 27, number: '第二十七签', category: '下下',
    title: '月被云遮',
    poem: '月被云遮不见明,前途暗淡路难行。\n劝君退守休前进,免得灾祸及本身。',
    interpretation: '形势不利,前路多阻。宜退守静观,切忌冒进,免遭损失。',
    scenarios: ['事业', '决策', '投资'],
    element: '水',
  },
  {
    id: 28, number: '第二十八签', category: '上',
    title: '枯木生花',
    poem: '枯木生花古来稀,今日逢之实可期。\n劝君莫失此时节,努力向前莫迟疑。',
    interpretation: '否极泰来,大器晚成。多年的努力此时结果,莫失良机。',
    scenarios: ['转机', '成功', '等待'],
    element: '木',
  },
  {
    id: 29, number: '第二十九签', category: '中',
    title: '高山仰止',
    poem: '高山仰止景无穷,劝君立志莫辞穷。\n他年若得登高望,一览众山小其中。',
    interpretation: '目标高远,需持之以恒。立志要坚,必有大成。',
    scenarios: ['志向', '事业', '追求'],
    element: '土',
  },
  {
    id: 30, number: '第三十签', category: '上上',
    title: '天降甘霖',
    poem: '天降甘霖润万物,大地回春尽芳菲。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '天时地利,大吉大利。前期所求皆有所成,把握当前机遇。',
    scenarios: ['求财', '事业', '求医'],
    element: '水',
  },
  {
    id: 31, number: '第三十一签', category: '中上',
    title: '良禽择木',
    poem: '良禽择木而栖之,贤士择主而事之。\n劝君莫失此时节,择善而从最相宜。',
    interpretation: '选择重要,跟对人做对事。择善而从,自有光明前程。',
    scenarios: ['求职', '择业', '选择'],
    element: '木',
  },
  {
    id: 32, number: '第三十二签', category: '中下',
    title: '孤雁离群',
    poem: '孤雁离群独自飞,凄风苦雨任相欺。\n劝君且把愁眉展,自有知音相伴归。',
    interpretation: '孤独寂寞,但终有知音。失群之痛只是暂时,勿过忧愁。',
    scenarios: ['孤独', '求友', '合作'],
    element: '金',
  },
  {
    id: 33, number: '第三十三签', category: '上',
    title: '松柏长青',
    poem: '松柏长青岁月深,岁寒然后知松柏。\n劝君守志坚如铁,风雨不动安如山。',
    interpretation: '志坚如松柏,任凭风雨不动摇。坚持到底,必有所成。',
    scenarios: ['坚持', '守志', '长寿'],
    element: '木',
  },
  {
    id: 34, number: '第三十四签', category: '中上',
    title: '花好月圆',
    poem: '花好月圆人共欢,良宵一刻值千金。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '圆满美好,珍惜当下。诸事和合,正逢其时。',
    scenarios: ['姻缘', '家庭', '团圆'],
    element: '金',
  },
  {
    id: 35, number: '第三十五签', category: '上上',
    title: '三阳开泰',
    poem: '三阳开泰喜气新,万物生从此中春。\n劝君莫负春光好,大展宏图万象新。',
    interpretation: '大吉大利,万象更新。运势极佳,大展宏图的最好时机。',
    scenarios: ['创业', '升职', '求财'],
    element: '火',
  },
  {
    id: 36, number: '第三十六签', category: '中',
    title: '风起云涌',
    poem: '风起云涌势难当,君子居之自有方。\n劝君守正心莫乱,安如磐石保安康。',
    interpretation: '风云变幻,守正为要。不为所动,稳如磐石方保安康。',
    scenarios: ['动荡', '决策', '守正'],
    element: '木',
  },
  {
    id: 37, number: '第三十七签', category: '上',
    title: '五谷丰登',
    poem: '五谷丰登大有年,仓箱满户自安然。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '丰收在望,诸事顺遂。前期努力终有回报,前景光明。',
    scenarios: ['求财', '事业', '收成'],
    element: '土',
  },
  {
    id: 38, number: '第三十八签', category: '中下',
    title: '月缺难圆',
    poem: '月缺难圆自古嗟,劝君莫作等闲看。\n待到云开月明夜,自然光景一时圆。',
    interpretation: '暂时缺憾,终有圆满。耐心等待,云开月明自有日。',
    scenarios: ['等待', '失意', '感情'],
    element: '金',
  },
  {
    id: 39, number: '第三十九签', category: '上',
    title: '一箭中鹄',
    poem: '一箭中鹄的无疑,百发百中自有奇。\n劝君莫失此时节,趁此良机大展为。',
    interpretation: '所求必得,正是好时机。目标明确,一击即中。',
    scenarios: ['考试', '求财', '升职'],
    element: '金',
  },
  {
    id: 40, number: '第四十签', category: '中上',
    title: '月挂中天',
    poem: '月挂中天分外明,举头望月最关情。\n劝君莫失此时节,稳坐钓鱼万事成。',
    interpretation: '心明如月,坐享其成。安守本分,自有成全。',
    scenarios: ['等待', '稳定', '成功'],
    element: '金',
  },
  {
    id: 41, number: '第四十一签', category: '上上',
    title: '福禄双全',
    poem: '福禄双全到君家,富贵荣华莫浪夸。\n劝君守分休妄动,自然天赐福无涯。',
    interpretation: '福禄寿喜,样样齐全。但需守分,不可妄为,天赐之福当惜。',
    scenarios: ['福气', '富贵', '家庭'],
    element: '土',
  },
  {
    id: 42, number: '第四十二签', category: '中',
    title: '半途而废',
    poem: '半途而废可惜哉,前功尽弃实堪哀。\n劝君莫作等闲看,坚持到底福自来。',
    interpretation: '前功尽弃之象。坚持到底方有成果,半途而废终成空。',
    scenarios: ['坚持', '事业', '学业'],
    element: '火',
  },
  {
    id: 43, number: '第四十三签', category: '上',
    title: '龙飞凤舞',
    poem: '龙飞凤舞喜气新,事业文章两相宜。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '大吉大利,事业文章皆顺。前景一片光明,把握当前机遇。',
    scenarios: ['事业', '名声', '姻缘'],
    element: '火',
  },
  {
    id: 44, number: '第四十四签', category: '中下',
    title: '雾失楼台',
    poem: '雾失楼台月失明,前途暗淡路难行。\n劝君退守休前进,免得灾祸及本身。',
    interpretation: '形势不明,前路难行。宜退守观望,不可冒进。',
    scenarios: ['决策', '事业', '等待'],
    element: '水',
  },
  {
    id: 45, number: '第四十五签', category: '上上',
    title: '三星高照',
    poem: '三星高照福星临,吉星高照喜气临。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '福禄寿三吉星高照,大吉大利。把握当前机遇,百事可成。',
    scenarios: ['事业', '求财', '姻缘'],
    element: '金',
  },
  {
    id: 46, number: '第四十六签', category: '中',
    title: '守口如瓶',
    poem: '守口如瓶莫妄言,言多必失古人传。\n劝君慎言又慎行,免得灾祸及本身。',
    interpretation: '慎言慎行,谨防口舌。守口如瓶,免招是非。',
    scenarios: ['口舌', '是非', '人际关系'],
    element: '金',
  },
  {
    id: 47, number: '第四十七签', category: '上',
    title: '锦上添花',
    poem: '锦上添花喜气新,好事临头更增荣。\n劝君莫失此时节,大展宏图万象新。',
    interpretation: '好事连连,大吉大利。原本顺遂之事更添喜气,把握良机。',
    scenarios: ['事业', '姻缘', '求财'],
    element: '火',
  },
  {
    id: 48, number: '第四十八签', category: '中上',
    title: '春风化雨',
    poem: '春风化雨润如酥,万物生从此中苏。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '润物细无声,潜移默化。春风化雨,事业有成,诸事顺遂。',
    scenarios: ['事业', '教学', '感化'],
    element: '木',
  },
  {
    id: 49, number: '第四十九签', category: '下',
    title: '风云突变',
    poem: '风云突变起波澜,劝君退守莫向前。\n免得临头一场空,悔之晚矣泪涟涟。',
    interpretation: '突变之时,守为上策。形势急转直下,退守静观方为明智。',
    scenarios: ['决策', '小人', '转变'],
    element: '水',
  },
  {
    id: 50, number: '第五十签', category: '上上',
    title: '否极泰来',
    poem: '否极泰来运转新,苦尽甘来喜事临。\n劝君莫作愁眉事,且看来春景最佳。',
    interpretation: '苦尽甘来,大吉之时。多年的辛苦终有回报,把握当前机遇。',
    scenarios: ['转机', '成功', '转危为安'],
    element: '火',
  },
];

// 当前 50 签基础库
export function getQian(id: number): Qian | null {
  return QIAN_LIST.find((q) => q.id === id) || null;
}

export function getRandomQian(seed?: number): Qian {
  // 用确定算法: 1-50 签循环
  // 简化: 从 50 签中按权重抽
  // 权重视觉: 上上 1, 上 3, 中上 5, 中 8, 中下 5, 下 3, 下下 1 → 总 26
  // 不加权,均匀抽
  const all = QIAN_LIST;
  if (seed !== undefined && !Number.isFinite(seed)) {
    throw new Error('seed 必须是有限数字');
  }
  const idx = seed !== undefined
    ? Math.abs(Math.trunc(seed)) % all.length
    : Math.floor(Math.random() * all.length);
  return all[idx];
}

/** 50 签中按 category 统计 */
export const QIAN_CATEGORY_COUNT = QIAN_LIST.reduce((acc, q) => {
  acc[q.category] = (acc[q.category] || 0) + 1;
  return acc;
}, {} as Record<string, number>);

/** 根据日期取一签 (同一天固定) — 用日期字符串 hash */
export function getQianByDate(dateStr: string): Qian {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) throw new Error('日期必须是 YYYY-MM-DD');
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('日期无效');
  }
  // 简单 hash: charCode 累加 mod length
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return QIAN_LIST[hash % QIAN_LIST.length];
}

/** 指定时区的 YYYY-MM-DD, 避免 Vercel/本地时区不同导致每日签错日 */
export function getDateKeyInTimeZone(date: Date = new Date(), timeZone = 'Asia/Shanghai'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new Error('failed to format date key');
  }
  return `${year}-${month}-${day}`;
}

/** 今日签 */
export function getTodayQian(): Qian {
  return getQianByDate(getDateKeyInTimeZone());
}
