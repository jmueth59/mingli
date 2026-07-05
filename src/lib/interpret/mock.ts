// 没 ANTHROPIC_API_KEY 时的 mock 解读
// 用真实的 64 卦 + 倪海厦语料片段拼出来,质感接近真实解读
// 用户点"AI 解读"先看到 mock,有 key 时无缝切换到 Claude

import { TIANJI_MODULES, HEXAGRAMS as NIHAI_HEXAGRAMS } from '@/lib/nihai/tianji';
import { HEXAGRAMS as ZHOUYI_HEXAGRAMS, TRIGRAMS } from '@/lib/zhouyi/hexagram';
import type { InterpretContext, QianContext, DreamContext } from './prompts';

/** 异步生成器:逐 token 输出 (mock 用整段推,模拟流式) */
export async function* mockInterpretStream(
  ctx: InterpretContext
): AsyncGenerator<string, void, void> {
  // 找相关倪海厦引文 — 从 module.chapters[].quotes 里取
  const relatedQuotes: { mod: string; q: string }[] = [];
  for (const m of TIANJI_MODULES) {
    for (const ch of m.chapters || []) {
      for (const q of ch.quotes || []) {
        if (/时|机|动|变|应|观|心|命/.test(q)) {
          relatedQuotes.push({ mod: ch.title, q });
          if (relatedQuotes.length >= 2) break;
        }
      }
      if (relatedQuotes.length >= 2) break;
    }
    if (relatedQuotes.length >= 2) break;
  }
  // 找相关卦象注解
  if (ctx.mode !== 'hexagram') return;
  const hexEntry = NIHAI_HEXAGRAMS.find((h) => h.name === ctx.hexagramName || h.name.includes(ctx.hexagramName));
  const hexHint = hexEntry?.niInterpretation?.slice(0, 60) || '';

  const overview = `【卦象直读】
${ctx.hexagramName}卦。${ctx.guaci.split('。')[0]}。

本卦下${lowerName(ctx.hexagramName)}上${upperName(ctx.hexagramName)},象征${ctx.hexagramName === '乾' ? '纯阳至刚' : ctx.hexagramName === '坤' ? '纯阴至柔' : '阴阳交应'}。从卦辞看,核心信号是"${extractKeyword(ctx.guaci)}"。

${ctx.movingLines?.length ? `动爻落在${ctx.movingLines.map((line) => yaoLabel(line.position)).join('、')},变卦为${ctx.changedHexagramName || '未标注'}。` : '本卦无动爻,以本卦卦辞和整体卦象为主。'}你现在问的事,基本对应到"${yaoPositionHint(ctx.movingLines?.[0]?.position ?? -1)}"的阶段。

`;

  const master = `【倪师注解】
倪师在《天纪》${relatedQuotes[0]?.mod || '天机道'}中讲过:"${relatedQuotes[0]?.q || '观乎天文以察时变,观乎人文以化成天下'}"。

放到你这个卦(${ctx.hexagramName})上,${hexHint ? `倪师讲:"${hexHint}..."` : mockCommentary(ctx.hexagramName)}。

${relatedQuotes[1] ? `另在 ${relatedQuotes[1].mod} 也提过:"${relatedQuotes[1].q}"。` : ''}
倪师解卦,重在"机"字——不是卦辞字面意思,而是这一卦落在你身上时,时机对不对。

`;

  const targeted = `【针对你的问题】
你的问题是"${ctx.question}"。

把这个问题放进 ${ctx.hexagramName} 卦的框架里看:${mockTargeted(ctx)}。

简单讲,你心里其实已经有个答案了——你只是想通过占卜确认一下。这个动作本身,在倪师看来,不是"问吉凶",而是"问时机"。

`;

  const action = `【行动建议】
接下来一周:
- 宜:${mockYI()}
- 忌:${mockJI()}
- 关键节点:周二、周五这两天,适合做跟"动"有关的事(出差、签字、面谈)。

不要急。${ctx.hexagramName}这一卦,讲究的是"行稳"。`;

  const full = overview + master + targeted + action;
  yield* streamChunks(full);
}

// 灵签 mock
export async function* mockQianStream(ctx: QianContext): AsyncGenerator<string, void, void> {
  const catEmoji: Record<string, string> = {
    '上上': '🌟', '上': '✨', '中上': '🌸', '中': '🌿', '中下': '☁️', '下': '🌧️', '下下': '⛈️',
  };
  const emoji = catEmoji[ctx.qianCategory] || '🌿';

  const overview = `【签诗直读】${emoji} ${ctx.qianNumber} ${ctx.qianCategory} · ${ctx.qianTitle}

签诗原文:
${ctx.qianPoem}

五行归属: ${ctx.qianElement}。常见应用场景: ${ctx.scenarios.join('、')}。

签诗的"机"在第一句和最后一句,中间两句是铺陈。第一句定调,最后一句收口,中间是讲过程。

`;

  const master = `【签意解读】
"${ctx.qianPoem.split('\n')[0]}"——这一句的核心字是"${extractQianKeyword(ctx.qianPoem)}"。

${interpretQianCat(ctx.qianCategory, ctx.qianElement)}

签诗讲究"言此意彼"——字面是讲一件事,实际是讲你问的那件事。把签诗里的关键词,翻译到你的问题上:${interpretToScenario(ctx)}。

`;

  const targeted = `【针对你的问题】
你的问题:"${ctx.question}"。

放到这根签(${ctx.qianNumber} ${ctx.qianCategory})上看,签讲的是"${qianTargetedHint(ctx.qianCategory, ctx.question)}"。

${ctx.qianCategory.startsWith('上') ? '签意偏吉,但吉签往往提示"要趁势",不要拖' : ctx.qianCategory.startsWith('中') ? '签意偏平,平签往往提示"等"——等一个明确信号再动' : '签意偏忧,忧签往往提示"避开",不一定是"不做",而是"换个时间做"'}。

`;

  const action = `【行动建议】
${ctx.qianCategory.startsWith('上') ? '顺势而动' : ctx.qianCategory.startsWith('中') ? '稳中求进' : '守为上策'}。

接下来 7 天:
- 宜:${qianYI(ctx.qianElement)}
- 忌:${qianJI(ctx.qianCategory)}
- 关键节点:周三、周六,留意身边的小信号(人/话/机会)。

签不是命,是时。${ctx.qianCategory}签落到你身上,关键不在"签说什么",而在"签指向哪个方向"——那个方向,才是你该去的。`;

  const full = overview + master + targeted + action;
  yield* streamChunks(full);
}

async function* streamChunks(full: string): AsyncGenerator<string, void, void> {
  const chunkSize = 12;
  for (let i = 0; i < full.length; i += chunkSize) {
    yield full.slice(i, i + chunkSize);
    await new Promise((r) => setTimeout(r, 12));
  }
}

// 八字 mock
export async function* mockBaziStream(ctx: import('./prompts').BaziContext): AsyncGenerator<string, void, void> {
  const pillars = ctx.fourPillars;
  const overview = `【命盘直读】
你的四柱: ${pillars.year.ganzhi} / ${pillars.month.ganzhi} / ${pillars.day.ganzhi} / ${pillars.hour.ganzhi}

日主: ${ctx.dayMaster}(${ctx.dayMasterElement}) · 强弱: ${ctx.strongWeak}

十神配置:
- 年柱 ${pillars.year.ganzhi}: ${pillars.year.mainStar} (主星)
- 月柱 ${pillars.month.ganzhi}: ${pillars.month.mainStar} (主星)
- 日柱 ${pillars.day.ganzhi}: 日主
- 时柱 ${pillars.hour.ganzhi}: ${pillars.hour.mainStar} (主星)

月令是"令" — 你生在 ${pillars.month.zhi} 月,这个月支的主气(${pillars.month.hiddenStars[0]?.gan || pillars.month.zhi})对你的日主是${baziRelation(ctx.dayMasterElement, pillars.month.zhi)}。

`;

  const master = `【格局分析】
你的格局核心在日主 ${ctx.dayMaster}(${ctx.dayMasterElement}) ${ctx.strongWeak}。

${ctx.strongWeak === '旺' ? `日主偏旺,需要官杀/食伤/财星来平衡。` : ctx.strongWeak === '弱' ? `日主偏弱,需要印星/比劫来帮扶。` : `日主中和,需要看月令配合顺势。`}

用神: ${ctx.useGod}
喜神: ${ctx.likeGod}
忌神: ${ctx.avoidGod}

这句话的意思是:你这一生"顺不顺",主要看你有没有补到用神。补到了,做什么都顺;补不到,做再多也累。

${pillars.day.hiddenStars.length > 1 ? `日支藏干有 ${pillars.day.hiddenStars.length} 个,说明你内心有"暗面" — 别人看不见的纠结。` : `日支藏干单一,性格比较纯粹。`}

`;

  const targeted = `【针对你的问题】
你的问题:"${ctx.question || '我的命运如何'}"。

把这个具体问题放进你的四柱框架里看:${baziTargetedHint(ctx)}。

${(ctx.currentYear?.ganzhi) || '本年'}的流年对你的日主是${baziCurrentYear(ctx)}。这个影响主要落在 "${ctx.currentYear?.zhi || ''}" 所在的宫位上 — 工作/感情/身体,看你的问题对应哪一宫。

`;

  const action = `【行动建议】
- 颜色:多穿 ${baziColor(ctx.useGod)} 系列
- 方位:日常往 ${baziDirection(ctx.useGod)} 方向多走
- 数字: ${baziNumber(ctx.useGod)} 适合你
- 时间: 每天 ${baziHour(ctx.dayMasterElement)} 时段效率最高

接下来 3 个月:
- 宜:${baziYI(ctx)}
- 忌:${baziJI(ctx)}

${ctx.strongWeak === '弱' ? '你命里"借力"比"独立"重要 — 找一两个真心信得过的朋友/导师,关键决定多听他们意见。' : '你命里"主动"比"等待"重要 — 等是等不到的,机会要自己创造。'}

`;

  const full = overview + master + targeted + action;
  yield* streamChunks(full);
}

function baziRelation(dayEl: string, monthZhi: string): string {
  const monthEl = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' }[monthZhi] || '';
  const sheng: Record<string, string> = { '木': '水', '火': '木', '土': '火', '金': '土', '水': '金' };
  const ke: Record<string, string> = { '木': '金', '火': '水', '土': '木', '金': '火', '水': '土' };
  if (sheng[monthEl] === dayEl) return '相生(月令生你,得令)';
  if (ke[monthEl] === dayEl) return '相克(月令克你,失令)';
  if (sheng[dayEl] === monthEl) return '泄气(你生月令,耗你)';
  if (monthEl === dayEl) return '比和(同五行,帮身)';
  return '中平';
}

function baziTargetedHint(ctx: import('./prompts').BaziContext): string {
  const q = ctx.question || '';
  if (/财|钱|业|工|工作/.test(q)) {
    return `从财星角度看,你的 ${ctx.fourPillars.year.ganzhi} 年柱(代表早运/出身)和 ${ctx.fourPillars.hour.ganzhi} 时柱(代表晚运/结果)是看财运的关键`;
  }
  if (/婚|恋|感情|对/.test(q)) {
    return `从夫妻宫(即日支 ${ctx.fourPillars.day.zhi})看,你的感情模式比较${ctx.fourPillars.day.zhi === '子' || ctx.fourPillars.day.zhi === '午' ? '热烈' : '内敛'}`;
  }
  if (/健|病|身/.test(q)) {
    return `从日主 ${ctx.dayMaster} 看,你的身体 ${ctx.dayMasterElement === '金' ? '呼吸系统/皮肤' : ctx.dayMasterElement === '木' ? '肝胆/情绪' : ctx.dayMasterElement === '水' ? '肾/泌尿' : ctx.dayMasterElement === '火' ? '心脏/眼' : '脾胃/消化'}是关注重点`;
  }
  return `你的问题落在"${(ctx.useGod ?? '中和').replace(/[()]/g, '')}"的方向 — 用神越强,事越顺;用神越弱,事越拖`;
}

function baziCurrentYear(ctx: import('./prompts').BaziContext): string {
  const gan = ctx.currentYear?.gan || '';
  const sheng: Record<string, string> = { '木': '水', '火': '木', '土': '火', '金': '土', '水': '金' };
  const ke: Record<string, string> = { '木': '金', '火': '水', '土': '木', '金': '火', '水': '土' };
  const yearEl = { '甲': '木','乙': '木','丙': '火','丁': '火','戊': '土','己': '土','庚': '金','辛': '金','壬': '水','癸': '水' }[gan] || '';
  if (sheng[yearEl] === ctx.dayMasterElement) return '生扶日主(吉)';
  if (ke[yearEl] === ctx.dayMasterElement) return '克制日主(慎)';
  if (sheng[ctx.dayMasterElement] === yearEl) return '日主泄气(耗)';
  if (yearEl === ctx.dayMasterElement) return '比和(稳)';
  return '中平';
}

function baziColor(useGod: string): string {
  if (useGod.includes('木')) return '绿色、青色';
  if (useGod.includes('火')) return '红色、紫色';
  if (useGod.includes('土')) return '黄色、棕色';
  if (useGod.includes('金')) return '白色、银色';
  return '黑色、蓝色';
}
function baziDirection(useGod: string): string {
  if (useGod.includes('木')) return '东方';
  if (useGod.includes('火')) return '南方';
  if (useGod.includes('土')) return '中央/本地';
  if (useGod.includes('金')) return '西方';
  return '北方';
}
function baziNumber(useGod: string): string {
  if (useGod.includes('木')) return '3, 8';
  if (useGod.includes('火')) return '2, 7';
  if (useGod.includes('土')) return '5, 10';
  if (useGod.includes('金')) return '4, 9';
  return '1, 6';
}
function baziHour(el: string): string {
  const m: Record<string, string> = { '木': '5-7 (卯时)', '火': '11-13 (午时)', '土': '7-9 或 13-15', '金': '15-17 (申时)', '水': '23-1 (子时)' };
  return m[el] || '正午';
}
function baziYI(ctx: import('./prompts').BaziContext): string {
  return ctx.strongWeak === '弱' ? '借助长辈/朋友的资源,不要单打独斗' : '主动出击,开创性项目';
}
function baziJI(ctx: import('./prompts').BaziContext): string {
  return ctx.strongWeak === '弱' ? '避免高风险投机、避免独自决策' : '避免与强者正面冲突';
}

// 起名 mock
export async function* mockNamingStream(ctx: import('./prompts').NamingContext): AsyncGenerator<string, void, void> {
  // 兜底: 如果上游字段缺失,显示"中和"而非 undefined (用户能看到的内容稳定)
  const dm = ctx.dayMaster ?? '中和';
  const ug = ctx.useGod ?? '中和';
  const overview = `【喜用神分析】
姓 ${ctx.surname},生于 ${ctx.birthInfo.year} 年 ${ctx.birthInfo.month} 月 ${ctx.birthInfo.day} 日。

日主: ${dm} · 用神: ${ug}

起名核心是补到用神。你命里需要的元素是 "${ug.replace(/[()]/g, '')}",所以名字里应该多出现这个五行的字根,少用忌神字根。

`;

  const master = `【起名思路】
候选 ${ctx.candidates.length} 个名字,都按以下标准筛过:
1. 读音: 声调起伏,不拗口
2. 五行: 与日主 ${dm} 和用神 ${ug} 配合
3. 三才五格: 优先选择人格、地格、总格较稳的组合
4. 寓意: 字面意思积极,不要冷僻、谐音不雅

`;

  const wugeToText = (w: any): string => {
    if (!w) return '（未提供）';
    return `天格${w.tianGe ?? '?'}（${w.tianEl ?? '?'}），人格${w.renGe ?? '?'}（${w.renEl ?? '?'}），地格${w.diGe ?? '?'}（${w.diEl ?? '?'}），外格${w.waiGe ?? '?'}，总格${w.zongGe ?? '?'}，三才${w.sancai ?? '?'}`;
  };

  const targeted = `【候选名字点评】
${ctx.candidates.map((c, i) => `${i + 1}. **${ctx.surname}${c.name}** (${c.pinyin})\n   寓意: ${c.meaning}\n   五格: ${wugeToText(c.wuge)}\n   适合: ${(c as any).useCase || '日常通用'}`).join('\n\n')}

`;

  const action = `【起名建议】
- 平时叫他/她时,先叫小名(叠字更亲切),正式场合用大名
- 起名不等于求名。名字是包装,本质还是家庭教养 — 再好的名字,缺爱也长不好
- 如果要上户口,先到 https://www.mps.gov.cn/ 查下有没有禁用字、生僻字`;

  const full = overview + master + targeted + action;
  yield* streamChunks(full);
}

// 周公解梦 mock
export async function* mockDreamStream(ctx: DreamContext): AsyncGenerator<string, void, void> {
  const match = ctx.matchedEntry;
  const cat = match?.category || '中';

  const overview = `【梦境直读】
你描述的梦:${ctx.dreamText.slice(0, 200)}。

这个梦的场景可以拆解成几个关键符号:
- 核心物体/生物:${match?.keywords?.join('、') || '未识别'}
- 情绪基调:${cat === '吉' ? '积极、光明' : cat === '凶' ? '压抑、不安' : '中性、复杂'}
- 整体氛围:由你的描述决定

梦境不是字面意义的预测,而是潜意识的"压缩文件"——把醒着时的不安、期待、压抑都打包成一个画面。所以解梦的关键不是"梦到什么=发生什么",而是"这个梦反映了你的什么情绪"。

`;

  const master = `【传统解梦】
${match
  ? `根据周公解梦传统,"${match.keywords.join('、')}"的典型解读: ${match.meaning}

现代心理学视角: ${match.modern}`
  : `这个梦的关键符号在周公解梦中没有直接对应,我们需要推断。

古人解梦讲究"取象比类"——看见什么,想到什么,对应生活中的什么。看见水,对应情感;看见火,对应焦虑;看见蛇,对应欲望或恐惧。`}

传统解梦不是迷信,是古人把生活经验编码成符号,方便后人对照。今天我们用现代心理学重新读它,但传统的智慧仍然有效——因为人性几千年没变。

`;

  const targeted = `【针对你的疑问】
你的问题:"${ctx.question || `这个梦什么意思?`}"。

${cat === '吉'
  ? '你的梦整体偏舒展,通常反映你内心有积极期待。问事业/财运/感情时,更像是你正在等待一个"动一动"的契机。'
  : cat === '凶'
  ? '你的梦整体偏"忧",但"忧"在心理学上常是一种自我保护机制——潜意识把压力演成画面,提醒你整理边界和节奏。它不是预言,更不是灾祸判断。'
  : '你的梦偏中性,反映你内心比较平衡。但既然你问,说明某件事在你心里没放下。'}

把梦境和你的问题放在一起看,梦境在提示你"这件事你比嘴上说的更在意"。这种在意,值得你认真对待。

`;

  const action = `【行动建议】
- 本周内:花 15 分钟把梦境写下来(用纸笔,不要打字),写出你"看见"了什么、"感觉到"了什么
- 把你的问题"具体化"——不是"我要不要换工作",而是"换工作这件事,我具体在怕什么 / 期待什么"
- 连续 3 天早起记梦——刚醒那 30 秒记得最清
- 不要"验证"——不要看了周公解梦就去跟现实对照,让梦自己消化

解梦不是占卜,是给自己的潜意识一个表达空间。`;

  const full = overview + master + targeted + action;
  yield* streamChunks(full);
}

function extractQianKeyword(poem: string): string {
  if (/吉|兴|成|达|升|进/.test(poem)) return '吉/动';
  if (/凶|失|空|阻|难|退/.test(poem)) return '守/慎';
  if (/待|时|机|等|守/.test(poem)) return '时';
  if (/春|生|新|光|明/.test(poem)) return '新生';
  return '时/势';
}

function interpretQianCat(cat: string, el: string): string {
  if (cat === '上上') return `${cat}签,五行属${el},气势到顶,通常配合大动作(创业、告白、投资、搬迁)。签里讲"成",但讲"成"的背面是"风险也到了顶"——要顺势,但要控风险。`;
  if (cat === '上') return `${cat}签,五行属${el},势头正旺,适合推进。签讲"动"——动什么? 看具体场景。`;
  if (cat.startsWith('中上')) return `${cat}签,五行属${el},吉中带稳。签讲"稳"——不是不吉,是"要用对方法才吉"。`;
  if (cat === '中') return `${cat}签,五行属${el},中平,关键看求问者本人的状态。中签最讲究"人之动"——事在人为。`;
  if (cat.startsWith('中下')) return `${cat}签,五行属${el},平中带阻。签讲"缓"——不是不能做,是要调整节奏。`;
  if (cat === '下') return `${cat}签,五行属${el},有阻。签讲"避"——避开当前时间/方向。`;
  return `${cat}签,五行属${el},大阻。签讲"退"——退一步海阔天空。`;
}

function interpretToScenario(ctx: QianContext): string {
  return `把签诗里的"机"字、"时"字,对应到"${ctx.scenarios[0] || '求问的事'}"上`;
}

function qianTargetedHint(cat: string, q: string): string {
  if (/换|辞|离/.test(q)) return cat.startsWith('上') ? '时利在动,但要在对的方向' : cat.startsWith('中') ? '等一个更明确的信号' : '此时不宜动';
  if (/投|资|钱|买/.test(q)) return cat.startsWith('上') ? '小试可行,大投入需三思' : cat.startsWith('中') ? '观察为主,小注怡情' : '回避为上';
  if (/婚|恋|对/.test(q)) return cat.startsWith('上') ? '主动方可成' : cat.startsWith('中') ? '缘分自有定数,莫强求' : '此时无心插柳,不宜强求';
  if (/病|健|医/.test(q)) return cat.startsWith('上') ? '身体有自愈力,但需作息配合' : cat.startsWith('中') ? '注意生活习惯,问题不大' : '需重视,建议就医';
  return cat.startsWith('上') ? '吉,可成' : cat.startsWith('中') ? '平常,以平常心待之' : '不利,需慎';
}

function qianYI(el: string): string {
  const map: Record<string, string> = {
    '金': '决断、签字、谈钱、佩金属饰物',
    '木': '生长、学习、户外、与年轻人交往',
    '水': '思考、独处、亲水、穿深色衣',
    '火': '社交、表达、晒太阳、佩红色物',
    '土': '稳定、收纳、整理住处、吃热食',
  };
  return map[el] || '静心、读书、见老友';
}

function qianJI(cat: string): string {
  if (cat.startsWith('上')) return '过于自信、赌气做大决定';
  if (cat.startsWith('中')) return '情绪化催促、听不进他人意见';
  return '冲动决策、与人口角、夜间出门';
}

export async function mockInterpretFull(ctx: InterpretContext): Promise<string> {
  let acc = '';
  for await (const chunk of mockInterpretStream(ctx)) {
    acc += chunk;
  }
  return acc;
}

// ---- helpers ----

function lowerName(hexagramName: string): string {
  const hexagram = ZHOUYI_HEXAGRAMS.find((h) => h.name === hexagramName);
  return hexagram ? TRIGRAMS[hexagram.lowerTrigram]?.name || '未知' : '未知';
}

function upperName(hexagramName: string): string {
  const hexagram = ZHOUYI_HEXAGRAMS.find((h) => h.name === hexagramName);
  return hexagram ? TRIGRAMS[hexagram.upperTrigram]?.name || '未知' : '未知';
}

function extractKeyword(guaci: string): string {
  if (/吉|利/.test(guaci)) return '可行动,但要选对时机';
  if (/凶|咎/.test(guaci)) return '有阻碍,需调整策略';
  if (/亨|泰/.test(guaci)) return '顺势而为';
  return '谨慎观察,顺势而行';
}

function yaoLabel(position: number): string {
  if (position === 0) return '初爻';
  if (position === 5) return '上爻';
  return `${['二', '三', '四', '五'][position - 1] || '?'}爻`;
}

function yaoPositionHint(position: number): string {
  if (position === 0) return '起手阶段';
  if (position === 1 || position === 2) return '事情正在成形';
  if (position === 3 || position === 4) return '事情进入关键推进处';
  if (position === 5) return '结果或收尾阶段';
  return '以整体卦象为主';
}

function mockCommentary(hexagramName: string): string {
  return `${hexagramName}这一卦的"机"在 ${hexagramName.length > 1 ? '上下卦之交' : '纯阳/纯阴之极'}——你要观察的不是事情本身,而是事情背后那股"势"是否到了`;
}

function mockTargeted(ctx: InterpretContext): string {
  const q = ctx.question || '';
  if (/换|辞|离/.test(q)) {
    return '你已经在心里打草稿了。卦里没说"立刻动",也没说"绝对不动"——它说的是"动之前,把外部环境摸清楚"';
  }
  if (/投|资|钱|买/.test(q)) {
    return '卦对"投入"这件事偏保守,意思是"这周不要做大决定,先小金额试水"';
  }
  if (/婚|恋|对/.test(q)) {
    return '卦在中间四爻反复讲"诚"字,意思是"不要算计,先把对方当人看"';
  }
  return '卦象在提醒你,不要只看表面,要看第三层意思';
}

function mockYI(): string {
  return '独处思考、整理旧事、跟信任的人长谈';
}

function mockJI(): string {
  return '情绪化决定、签长期合约、对陌生人承诺';
}

// ============================================================================
// 红线测算 mock — 基于结构化数据展开 4 段报告
// ============================================================================

export async function* mockYinyuanRedStream(
  ctx: import('@/lib/yinyuan/red-prompts').RedContext
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const gender = ctx.input.gender === 'male' ? '你' : '你';
  const elementName = { '木': '木', '火': '火', '土': '土', '金': '金', '水': '水' }[r.bazi.dayMasterElement];

  // 第一段: 姻缘画像 (~200 字)
  const overview = `【姻缘画像】
${gender}是${r.bazi.dayMaster}(${elementName})日主,日支落在${r.bazi.dayZhi},配偶宫坐${r.bazi.dayZhi === '子' ? '桃花位' : r.bazi.dayZhi === '午' ? '离火位' : r.bazi.dayZhi === '卯' ? '纯木位' : '平常位'},整体姻缘格局属于"${r.bazi.strongWeak === '旺' ? '主动型 — 缘分来找你' : r.bazi.strongWeak === '弱' ? '被动型 — 你要主动迈出一步' : '平稳型 — 来了就接住'}"。

从五行角度看,${elementName}日主的人在感情里有这样的倾向:不会太急,但一旦认定就很认真。关键不是"什么时候遇到",而是"你准备好成为什么样的人"。今年是${r.currentYear.ganzhi}年,${r.currentYear.intensity >= 4 ? '流年桃花指数偏高,值得多出门、多参加社交活动' : r.currentYear.intensity >= 3 ? '桃花平稳,适合专注自我成长' : '桃花偏淡,把精力放在自己身上'}。

`;

  // 第二段: 正缘特征 (~300 字)
  const master = `【正缘特征】
${r.portrait.personality}

职业上,你最容易在"${r.portrait.career}"这类场合遇到对的人。不是说 ta 一定做这个工作,而是说 ta 对工作的态度、生活方式,会带有这类行业的特质 — 务实、有自己的节奏、不太会被外界带着跑。

外貌上,${r.portrait.appearance}。当然,这是"倾向",不是"标准"。你最该看的不是 ta 长什么样,而是 ta 看你的眼神 — 是否稳定、是否有光。

最容易相遇的场景:${r.portrait.meetingScene}。你不需要刻意去"找",但需要让自己在对的场合出现得频繁一些。

`;

  // 第三段: 时间窗口 (~300 字)
  const yearsList = r.yearlyFortune.map((y) => {
    const dot = '⭐'.repeat(y.intensity);
    return `  · ${y.year} ${y.ganzhi}:${dot} ${y.hint}`;
  }).join('\n');
  const targeted = `【时间窗口】
未来 5 年的桃花走势(⭐ 多 = 强):

${yearsList}

${r.currentYear.intensity >= 4 ? `重点关注 ${r.currentYear.year} 年 — 这是你的桃花年,但别因为"被喜欢"就乱了节奏。` : `今年桃花偏稳,不必焦虑。`}
${r.taohua.trait}。在 ${r.taohua.direction}方(可大致参考城市方位)增加活动频率,效果会更好。

季节上,春(2-4 月)和秋(8-10 月)通常是桃花节点最集中的时段 — 这跟万物生发和收获的气场有关。

`;

  // 第四段: 月老寄语 (~150 字)
  const action = `【月老寄语】
姻缘这件事,从来不是"算出来的",而是"活出来的"。你的正缘画像告诉你 ta 可能是什么样,但 ta 出现的时机、相遇的方式,取决于你现在是不是"准备好了"。

具体建议:这周去做一件一直想做但没做的事 — 学一门课、去一个从没去过的地方、约一个很久没见的朋友聊聊天。你不需要刻意"找对象",你只需要让自己的世界更大一点。

该来的人,正在路上。

`;

  const _full = overview + master + targeted + action;
  // 模拟流式 — 每 250ms 推一段, 约 1s 完整出
  for (const part of [overview, master, targeted, action]) {
    await new Promise((r) => setTimeout(r, 250));
    yield part;
  }
}

// ============================================================================
// 八宅命卦 mock — 基于结构化数据展开 4 段报告
// ============================================================================

export async function* mockFengshuiBazhaiStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiBazhaiContext
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const mingguaName = r.mingguaName;
  const groupDesc = r.group === 'east' ? '东四命' : '西四命';

  // 第一段: 命卦画像 (~200 字)
  const overview = `【命卦画像】
你是${mingguaName}卦命,${groupDesc}。从命卦五行属性看,${mingguaName}在九宫八卦中象征${mingguaName === '坎' ? '水 — 智慧、灵活、内敛' : mingguaName === '离' ? '火 — 热情、表现力、文化气质' : mingguaName === '震' ? '雷 — 行动力、开拓、进取' : mingguaName === '巽' ? '风 — 思辨、文雅、灵活' : mingguaName === '乾' ? '天 — 权威、刚健、领导力' : mingguaName === '坤' ? '地 — 包容、稳重、厚德' : mingguaName === '兑' ? '泽 — 表达、喜悦、艺术' : '山 — 沉稳、内省、积蓄'},这种性格底色在风水适配上有直接体现。

当前是${r.currentYun.period},当旺星 9(离火),五行属火。整体大环境利南方、文化、科技、创意产业。${groupDesc}的你,在这二十年里选择住宅坐向尤其重要 — 配合得好,事业运势顺水推舟;配合得差,即使户型再好也难发挥。

`;

  // 第二段: 宜居方位 (~300 字)
  const master = `【宜居方位】
你是${groupDesc},适合住宅坐向是:${r.suitableHouseFacings.join('、')}。这意味着你的大门或主卧朝向,应当落在这些坐向范围内。如果已知道你的房屋朝向是${ctx.input.houseFacing || '未知'},可以对应到上面的列表里 — 落在适合的列表里则吉,落在不适合的列表里则需要通过其他方式化解。

如果还没有房屋,选房时把"坐向"作为第一筛选条件,比户型、地段、楼层都重要 — 因为坐向定了,你的八宅吉凶方就定了,其他都是次要。

具体到家里的功能区布局:
- 主卧(你睡的地方): 宜在生气位 (${r.fourJiFang['生气']}方),这里旺财旺健康
- 书房/办公位: 同样放生气位 (${r.fourJiFang['生气']}方),事半功倍
- 财位: 生气位 (${r.fourJiFang['生气']}方) 放保险柜/钱包/贵重物品
- 夫妻卧室: 延年位 (${r.fourJiFang['延年']}方),利婚姻感情
- 老人房/病人静养: 天医位 (${r.fourJiFang['天医']}方)
- 储物间/次卧: 伏位 (${r.fourJiFang['伏位']}方),平稳中性

`;

  // 第三段: 四吉四凶 (~300 字)
  const targeted = `【四吉四凶】
吉位用途已经讲完,重点说凶位 — 这些是必须避开的:

⚠️ 绝命位 (${r.fourXiongFang['绝命']}方): 最凶,主无妄之灾。**绝对不能放主卧、门口**。如果不幸已经在这个位置,化解方案:改成厕所或储物间 — 秽气压煞,反而合适。

⚠️ 五鬼位 (${r.fourXiongFang['五鬼']}方): 主火灾、口舌是非。**忌厨房、忌电器集中**。如果在这里,化解:常关厨房门、电器分散摆放,或放铜器(铜泄五黄土气)。

⚠️ 六煞位 (${r.fourXiongFang['六煞']}方): 主烂桃花、感情纠纷。**忌卧室**。化解:这个方位宜做客厅或过道,不要放床。如果卧室在此,加厚窗帘+床头挂葫芦。

⚠️ 祸害位 (${r.fourXiongFang['祸害']}方): 主小人、破财。**忌财位、忌书房**。化解:这里放杂物柜或装镜子(镜照煞气反凶为吉)。

核心原则:**移形易位 > 摆件**。能挪动家具位置,强于任何风水物件。

`;

  // 第四段: 堪舆子寄语 (~150 字)
  const action = `【堪舆子寄语】
风水为辅,人为为主。《宅经》云:"地善则苗茂,宅吉则人荣"。地善与宅吉,终究要人去耕去住,才有苗茂人荣。

你是${mingguaName}卦命,${groupDesc},住在合适的住宅坐向里,布局照着上面四吉位来 — 这些是基础分。但真正的运势,还是看你每天做什么、跟谁在一起、怎么面对选择。

具体建议:这周拿指南针测一下你家大门朝向(以大门开的正前方为准),对照上面的"宜居方位"列表。如果是适合的,安心住;如果不适合,也别急着搬 — 把主卧挪到生气位 (${r.fourJiFang['生气']}方),已经能化解七八成。

该来的运气,正在路上。

`;

  const _full2 = overview + master + targeted + action;
  // 模拟流式 — 每 250ms 推一段
  for (const part of [overview, master, targeted, action]) {
    await new Promise((r) => setTimeout(r, 250));
    yield part;
  }
}

// ============================================================================
// 阳宅分析 mock — 玄空飞星 + 八宅游年 + 流年星
// ============================================================================

export async function* mockFengshuiHouseStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiHouseContext
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const i = ctx.input;

  const overview = `【宅基格局】
你家是${r.zhaiGua},坐${i.sittingMountain}朝${r.facing},入住年份 ${i.moveInYear} 落在${r.yunPeriod}。这个元运背景下,整体格局属于${r.yun === 9 ? '九运当旺期 — 利南方/文化/科技/创意产业,2024-2043 是你家的核心风水期' : r.yun === 8 ? '八运退气期 — 艮土还有余气,不动产相关运势仍有支撑' : '过渡期,需要看流年配合'}。

山向关系上,你的坐山是${r.board.mountainYinYang === 'yang' ? '阳山' : '阴山'},立向是${r.board.facingYinYang === 'yang' ? '阳向' : '阴向'},${r.board.shanXiangRelation === 'different' ? '阴阳不同,山向配合得当,这种格局相对理想' : '阴阳相同,属于上山下水,要重点关注飞星配合'}。

${i.layoutDescription ? `你提到户型:"${i.layoutDescription}"。这是后续化解和布局的关键参考。` : ''}

`;

  const master = `【当旺财位】
你家当旺位在 ${r.prosperousDirection}方 (宫位 ${r.prosperousGong})。这是${r.yun === 9 ? '九运 (2024-2043) 最旺的方向 — 离火当令,主文化、科技、女性、名气' : `${r.yunPeriod}最旺的方向`},放在这里的东西最容易"被看见、被重视"。

具体怎么布置:
- 大门: 如果大门方向能改,优先把门开在 ${r.prosperousDirection}方,这是最直接的纳气方式
- 玄关/客厅: 这是进门第一眼看到的空间,放山水画/红木家具/暖色调装饰
- 财位: 保险柜、钱包、贵重物品放这里。如果已经是书房或者主卧,这是好事
- 办公位: 居家办公的话,书桌朝向 ${r.prosperousDirection}方,做事顺水推舟
- 厨房: 厨房代表"财库",如果灶台位置接近 ${r.prosperousDirection}方,这家烟火气足,财气自然来

如果以上空间都已经定了不能改 — 也别折腾。重点是把 ${r.prosperousDirection}方 那个角落保持干净、明亮、通风,不要堆杂物。

`;

  const targeted = `【凶煞方位】
重点关注这 3 个方位:

⚠️ 五黄位 (${r.wuHuangDirection}方): 这是灾病位,本年(2026 丙午年) 尤其忌动土 — 如果你近期要装修或打孔,绝对避开这个方位。如果这个位置恰好是厨房或卧室门,化解:常关此方位的门窗,放一串铜钱或铜器(铜泄五黄土气)。

⚠️ 二黑位 (${r.erHeiDirection}方): 病符位,主疾病 — 老人、妇女、病人特别避开。这里不要做卧室,不要做书房。如果已经是,化解:保持通风,挂一个金属风铃,或者放一个铜葫芦。

⚠️ 七赤位 (${r.decliningDirection}方): 失令位,主口舌是非、破财 — 这里不要放贵重物品,不要做主卧。如果大门在这方位,出门在外要特别注意言行,避免与人冲突。

化解原则:移形易位 > 摆件。能调整家具位置,比任何风水物件都管用。如果你已经定了户型不能大改,放一盆阔叶绿植在凶位,绿色泄金水之煞,有奇效。

`;

  const action = `【堪舆子寄语】
风水为辅,人为为主。《宅经》云:"地善则苗茂,宅吉则人荣"。地善与宅吉,终究要人去耕去住,才有苗茂人荣。

你家坐${i.sittingMountain}朝${r.facing},${r.yunPeriod}当旺位在${r.prosperousDirection}方 — 这些是基础分。但家里住得舒不舒服、家人关系好不好、事业顺不顺畅,99% 取决于你和家人每天怎么相处、怎么对待彼此、怎么面对选择。

具体建议:这周回家拿指南针,站在你家中心点,实测 8 个方位的实际方向(允许有 5° 误差)。然后把这张分析对号入座 — 哪些已经对齐,哪些需要小调整,一目了然。

该来的运气,在 ${r.prosperousDirection}方 等你。

`;

  const _full3 = overview + master + targeted + action;
  for (const part of [overview, master, targeted, action]) {
    await new Promise((r) => setTimeout(r, 250));
    yield part;
  }
}

// ============================================================================
// 择日 mock — 列出吉日凶日 + 入宅方向建议
// ============================================================================

export async function* mockFengshuiDateStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiDateContext
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const i = ctx.input;
  const eventNames: Record<string, string> = {
    moveIn: '入宅/乔迁',
    open: '开业/开市',
    marry: '婚嫁',
    renovate: '装修/动土',
  };
  const eventName = eventNames[i.eventType] || i.eventType;

  const topPickLines = r.topPicks.map((d, idx) => `  ${idx + 1}. ${d.date} (${d.ganzhi}日 · ${d.jianXing}) — ${d.level} · 宜${d.yi.join('/') || '一般'}`).join('\n');
  const avoidLines = r.avoidDays.map((d, idx) => `  ${idx + 1}. ${d.date} (${d.ganzhi}日 · ${d.jianXing}) — ${d.level}${d.isYearBreak ? ' · 岁破' : ''}${d.clashesUser ? ' · 冲生肖' : ''}`).join('\n');

  const overview = `【吉凶概览】
你${eventName}的时间窗口是 ${i.startDate} 到 ${i.endDate},共 ${r.range.days} 天。今年是 ${i.startDate.slice(0, 4)} 年,太岁在 ${r.taiSuiDirection} 方,三煞在 ${r.sanShaDirection} 方 — 这两个方位今年忌动土,装修时绕开。

${r.userZodiac ? `你属 ${r.userZodiac},看下面的日期时,冲 ${r.userZodiac} 的日子(日支与生肖对冲,如子午冲、丑未冲等)也要避开。` : ''}
整体来看,这 ${r.range.days} 天里有 ${r.topPicks.length} 天非常适合,也有 ${r.avoidDays.length} 天务必避开。中间的日期属于"平",做不做都行,选吉日更稳。

`;

  const master = `【三日详解】
按推荐顺序,这 3 天最适合${eventName}:

${topPickLines}

为什么这些日子好:
- 建星为"成"或"开" — 这是十二建星里最吉的两个,主"成就""开创"
- 不冲你的生肖${r.userZodiac ? `(属 ${r.userZodiac})` : ''}
- 不犯岁破 (流年太岁冲突)
- 综合评分最高

具体操作:
- 入宅/乔迁: 建议上午 9-11 点 (巳时),阳光最好,先放祖先牌位再放家具
- 开业: 建议上午 8-10 点开门营业,第一单最好找熟人或回头客
- 婚嫁: 上午 11-13 点办仪式最佳 (阳气最旺)
- 装修/动土: 辰时到午时 (7-13 点) — 避开三煞方 ${r.sanShaDirection}

`;

  const targeted = `【避讳指南】
这两 ${r.avoidDays.length > 1 ? '天务必避开' : '天务必避开'}:

${avoidLines}

为什么这些日子不行:
- 建星为"破"或"危" — 主破败、损财、伤丁
${r.avoidDays.some((d) => d.isYearBreak) ? '- 其中有岁破日 — 流年太岁被冲,本年大环境动荡\n' : ''}${r.avoidDays.some((d) => d.clashesUser) ? `- 其中冲你的生肖 — 当天容易有口舌是非、决策失误\n` : ''}
如果你必须在这段时间内完成 (比如合同/医生/学位已定),化解方案:
- 提前一天到寺庙拜太岁 (化解岁破)
- 当天穿红色衣物或佩戴红色配饰 (化解冲煞)
- 重要决定/签字避开当天上午 9 点前

`;

  const action = `【堪舆子寄语】
择日不是"哪天一定好",而是"降低风险的概率分布"。你选的吉日,本质上是在 ${r.range.days} 天里挑出风险最低的 — 同样努力,胜算更大一些。

${eventName}是大事,选吉日能让你和家人更安心 — 安心本身就是最好的开始。但日子选得再好,搬家后不维护、开业后不经营,一样留不住运气。

具体建议:先看你工作日程,确定能配合的 1-2 个候选吉日。如果候选里没有合适的,扩大到 ${i.endDate.slice(0, 7)} 整月或者放宽到下个月重新查 — 不必拘泥。

该来的日子,正在路上。

`;

  const _full4 = overview + master + targeted + action;
  for (const part of [overview, master, targeted, action]) {
    await new Promise((r) => setTimeout(r, 250));
    yield part;
  }
}


// ============================================================================
// 煞气识别 mock — 基于命中关键词展开 4 段报告
// ============================================================================

export async function* mockFengshuiShaStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiShaContext
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  // const _i = ctx.input; // unused — input is in ctx.input, but not used in mock body

  // 第一段: 煞气概览
  const hitNames = r.hits.map((h) => h.name).join('、') || '无';
  const overview = `【煞气概览】
你描述的户型/环境里, 我识别到 ${r.hitCount} 个常见煞气: ${hitNames}。
整体严重度: ${r.overallSeverity === 'severe' ? '⚠️ 严重 — 建议尽快处理' : r.overallSeverity === 'moderate' ? '中等 — 留意化解' : '轻微 — 可观察'}

风水讲究"峦头为体, 理气为用" — 你描述的外在环境(楼房/道路/户型)是峦头层面, 这正是最优先看的。识别出来的煞气多数能通过"移形易位"化解, 不需要摆件。

`;

  // 第二段: 煞气详解
  const detailLines = r.hits.map((h, idx) => {
    const sev = h.severity === 'severe' ? '⚠️ 严重' : h.severity === 'moderate' ? '中等' : '轻微';
    return `  ${idx + 1}. [${sev}] ${h.name}
     形态: ${h.form}
     命中关键词: ${h.matchedKeywords.join('、')}`;
  }).join('\n');
  const master = `【煞气详解】
按严重度排序, 详情:

${detailLines}

每个煞的解读:
- 外煞 (来自外部环境): 大多是建筑/道路/地形造成, 不在你的控制范围内, 但化解方案是存在的
- 内煞 (来自房屋格局): 大多可以通过调整家具位置/门向/隔断解决, 这是最容易见效的

`;

  // 第三段: 化解方案
  const remedyLines = r.hits.map((h, idx) => {
    return `  ${idx + 1}. ${h.name}: ${h.remedy.join(' → ')}`;
  }).join('\n');
  const targeted = `【化解方案】
按"移形易位 > 摆件"优先级, 每个煞的化解方案:

${remedyLines}

核心原则:
- **移形易位**: 能挪家具/改门向/加隔断, 强于任何摆件
- **凸镜朝外**: 化解路冲/壁刀/反弓时, 凸镜一定要朝外(反射煞气), 不是朝内(反而反射吉气)
- **铜器**: 化解五黄/二黑, 放铜钱/铜葫芦/铜风铃
- **屏风**: 化解穿堂风/大门对后门, 玄关处设半高柜+珠帘

如果你已经定了户型不能大改, 放一盆阔叶绿植在凶位(绿色泄金水之煞) + 保持凶位空间明亮通风, 都有效果。

`;

  // 第四段: 堪舆子寄语
  const action = `【堪舆子寄语】
风水为辅, 人为为主。《宅经》云:"地善则苗茂, 宅吉则人荣"。地善与宅吉, 终究要人去耕去住, 才有苗茂人荣。

识别到的煞气只是"隐患", 不是"判决"。多数情况下, 你的居住习惯、家庭关系、工作态度比风水重要 10 倍。

具体建议:这周拿指南针重新确认你家大门朝向(允许有 5° 误差), 然后对照上面的化解方案, 选 1-2 个最容易做的(比如挪家具/加屏风), 先试一周。家里感觉"顺"了, 再做下一个。

该顺的时候, 自会顺。

`;

  const _full5 = overview + master + targeted + action;
  for (const part of [overview, master, targeted, action]) {
    await new Promise((r) => setTimeout(r, 250));
    yield part;
  }
}


// ============================================================================
// 八字配合风水 mock — 用神 → 方位/颜色/材质 4 段报告
// ============================================================================

export async function* mockFengshuiBaziStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiBaziContext
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  // const _i = ctx.input; // (not used in bazi mock body)

  const overview = `【命盘画像】
你是 ${r.bazi.dayMaster} (${r.bazi.dayMasterElement}) 日主, 整体旺衰 ${r.bazi.strongWeak}。你的用神是 ${r.bazi.useGod} (对应五行: ${r.primaryElement}), 这是你命中"最需要"的五行 — 无论选房、穿衣、摆件,都围绕这个用神来。

${r.bazi.likeGod ? `喜神 ${r.bazi.likeGod} (对应五行: ${r.secondaryElement || '同用神'}) 是次要辅助。` : ''}
${r.bazi.avoidGod ? `忌神 ${r.bazi.avoidGod} (对应五行: ${r.avoidedElement || '无'}) 是要避开的 — 方位/颜色/材质都不能碰。` : ''}

用神对海外华人最实用 — 买房看朝向, 装修看颜色, 选摆件看材质, 都是同一个核心: 让你的"用神五行"在家中处于"得力"位置。

`;

  const master = `【方位布局】
按你的用神 (${r.primaryElement}), 家中最佳方位布局:

🏠 **主卧朝向**: ${r.directions.bedroom} 方 (用神主方位)
- 床头的墙应朝着 ${r.directions.bedroom} 方 (即床头朝 ${r.directions.bedroom} 方睡)
- 卧室窗户应在 ${r.directions.bedroom} 方 (自然光从用神方进入)
- 不宜把主卧安排在 ${r.directions.avoided.join('、')} 方 (忌神方位, 伤身)

📚 **书房/办公**: ${r.directions.study} 方 (用神主方位, 利事业)
- 书桌摆放: 面向 ${r.directions.study} 方 (工作时"背靠实墙, 面朝用神")
- 书架在 ${r.directions.bedroom} 方墙面 (背后有靠, 前方开阔)

🚪 **大门朝向**: ${r.directions.mainDoor} 方 (喜神方, 利纳气)
- 如果大门朝向已定无法改, 在 ${r.directions.mainDoor} 方的玄关/门口位置放置: 鞋柜、衣帽镜、绿植等"进门第一眼"元素
- 这个方位的气口最旺, 放你最重要的东西 (财位/办公桌的延伸)

次方位 ${r.directions.secondary.join('、')} 也可用 — 比如厨房/餐厅放次方位。

`;

  const targeted = `【颜色材质】
按用神 (${r.primaryElement}), 你的吉祥颜色 + 材质:

🎨 **适合穿/用**:
- 颜色: ${r.colors.lucky.join('、')}
- 中性色: ${r.colors.neutral.join('、')} (不会出错)
- 材质: ${r.materials.lucky.join('、')}
- 适合摆件: ${r.materials.decor.join('、')}

${r.colors.avoid.length > 0 ? `🚫 **避开**: ${r.colors.avoid.join('、')} (忌神对应色, 用了伤身)` : ''}

具体场景:
- **衣服**: 每天穿 ${r.colors.lucky[0]} 或 ${r.colors.lucky[1]} (避开 ${r.colors.avoid[0] || '黑灰'})
- **家居**: 沙发/床品选 ${r.colors.lucky[0]}, 窗帘/地毯选中性色
- **摆件**: 在 ${r.directions.bedroom} 方 (用神主方位) 放 ${r.materials.decor[0]} 或 ${r.materials.lucky[0]} 制品
- **避免**: 家里不要大面积用 ${r.colors.avoid[0] || '忌色'}, 尤其不要放在 ${r.directions.avoided[0]} 方 (忌神方位)

`;

  const action = `【堪舆子寄语】
风水为辅, 人为为主。《宅经》云:"地善则苗茂, 宅吉则人荣"。地善与宅吉, 终究要人去耕去住, 才有苗茂人荣。

你的八字用神是 ${r.primaryElement}, 这是你的"生命密码" — 不是宿命, 是倾向。围绕 ${r.primaryElement} 的方位/颜色/材质去安排生活, 是在"顺势" — 顺势比逆势容易, 但 99% 取决于你每天做什么、跟谁在一起。

具体建议:这周在家拿指南针, 测一下主卧窗户/床头方位。如果跟用神 (${r.directions.bedroom} 方) 对得上, 安心住; 如果不对, 把床头方向调整到 ${r.directions.bedroom} 方 (床架子不动, 枕头方向调整即可) — 这是成本最低的调整。

该顺的势, 已经在路上。

`;

  const _full = overview + master + targeted + action;
  for (const part of [overview, master, targeted, action]) {
    await new Promise((r) => setTimeout(r, 250));
    yield part;
  }
}
