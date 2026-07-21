// 显式 MINIMAX_API_KEY=mock 时使用的本地流式解读。
// 周易模式只读取服务端重建的本卦、动爻与变卦事实。

import type { InterpretContext, QianContext, DreamContext } from './prompts';

/** 异步生成器:逐 token 输出 (mock 用整段推,模拟流式) */
export async function* mockInterpretStream(
  ctx: InterpretContext,
  language?: string
): AsyncGenerator<string, void, void> {
  if (ctx.mode !== 'hexagram') return;

  if (language === 'en') {
    const full = `【Hexagram Overview】
The ${ctx.hexagramName} hexagram is composed of ${ctx.upperTrigramName} above and ${ctx.lowerTrigramName} below. The six line values from bottom to top are ${ctx.lineValues.join(', ')}. This reading uses only the primary hexagram, its structure, the supplied text, and changing lines. It does not claim a complete Na Jia, host-response, Six Relations, or Six Spirits chart.

【Changing Lines】
${ctx.movingLines?.length
    ? `The changing positions are ${ctx.movingLines.map((line) => englishYaoLabel(line.position)).join(', ')}, leading to ${ctx.changedHexagram?.name || 'the recorded changed hexagram'}. Read the line text, its position, and the shift from the primary to the changed hexagram together.`
    : 'There are no changing lines, so the primary hexagram remains the main reference and no changed-hexagram conclusion is invented.'}

【Question Analysis】
Your question is: "${ctx.question}". Separate established facts from assumptions, then use the hexagram as a perspective for checking timing, constraints, and reversible choices. It is not a substitute for current evidence or professional advice.

【Practical Guidance】
List the evidence for and against taking action, then test the reading through one small and reversible step. For financial, medical, legal, or major relationship decisions, rely on verified facts and qualified professional advice rather than this reading alone.`;
    yield* streamChunks(full);
    return;
  }

  if (language === 'zh-TW') {
    const full = `【卦象直讀】
${ctx.hexagramName}卦為${ctx.upperTrigramName}上、${ctx.lowerTrigramName}下。六爻值自下而上為 ${ctx.lineValues.join('、')}。此處只按本卦結構、卦辭與動爻進行周易金錢卦解讀，不延伸為未提供的納甲、世應、六親或六神判斷。

【動變關係】
${ctx.movingLines?.length
    ? `動爻位於${ctx.movingLines.map((line) => traditionalYaoLabel(line.position)).join('、')}，變卦為${ctx.changedHexagram?.name || '未標註'}。判斷時應合看動爻原文、爻位，以及本卦轉向變卦後的主題變化。`
    : '本卦沒有動爻，因此不另造變卦結論，重點放在本卦卦辭、上下卦關係與所問事項。'}

【針對你的問題】
你的問題是「${ctx.question}」。先區分已確定的事實與仍待觀察的假設，再依卦辭提示檢查行動條件。卦象提供的是決策視角，不取代現實資料與專業判斷。

【行動參考】
先列出支持行動與反對行動的現實證據，再設定一個可撤回的小步驟驗證判斷。涉及投資、醫療、法律或重大關係決定時，應以專業意見與可核驗事實為準，不以本次卦象單獨作決定。`;
    yield* streamChunks(full);
    return;
  }

  const overview = `【卦象直读】
${ctx.hexagramName}卦为${ctx.upperTrigramName}上、${ctx.lowerTrigramName}下。${ctx.guaci.split('。')[0]}。

六爻值自下而上为 ${ctx.lineValues.join('、')}。这里只按本卦结构、卦辞与动爻进行周易金钱卦解读，不延伸为未提供的纳甲、世应或六亲判断。

`;

  const changing = `【动变关系】
${ctx.movingLines?.length
    ? `动爻位于${ctx.movingLines.map((line) => yaoLabel(line.position)).join('、')}，变卦为${ctx.changedHexagram?.name || '未标注'}。判断时应分别看动爻原文、动爻所处位置以及本卦转向变卦后的主题变化。`
    : '本卦没有动爻，因此不另造变卦结论，重点放在本卦卦辞、上下卦关系与所问事项。'}

`;

  const targeted = `【针对你的问题】
你的问题是"${ctx.question}"。

把问题放进 ${ctx.hexagramName} 卦的结构里，适合先区分哪些是已经确定的事实、哪些仍需观察，再依据卦辞提示检查行动条件。卦象提供的是决策视角，不替代现实资料和专业判断。

`;

  const action = `【行动参考】
先列出支持行动与反对行动的现实证据，再设定一个可撤回的小步骤验证判断。涉及投资、医疗、法律或重大关系决定时，应以专业意见和可核验事实为准，不以本次卦象单独作决定。`;

  const full = overview + changing + targeted + action;
  yield* streamChunks(full);
}

// 灵签 mock
export async function* mockQianStream(ctx: QianContext, language?: string): AsyncGenerator<string, void, void> {
  const categoryDirection = ctx.qianCategory.startsWith('上')
    ? '可以把签意理解为偏向推进，但仍需核对现实条件'
    : ctx.qianCategory.startsWith('中')
      ? '可以把签意理解为提醒观察与校准，不宜只凭情绪推进'
      : '可以把签意理解为提醒收缩风险、补足信息，而不是断言结果不利';
  const categoryDirectionTraditional = ctx.qianCategory.startsWith('上')
    ? '可把籤意理解為偏向推進，但仍需核對現實條件'
    : ctx.qianCategory.startsWith('中')
      ? '可把籤意理解為提醒觀察與校準，不宜只憑情緒推進'
      : '可把籤意理解為提醒收縮風險、補足資訊，而不是斷言結果不利';
  const categoryEnglish = ctx.qianCategory.startsWith('上')
    ? 'favorable'
    : ctx.qianCategory.startsWith('中') ? 'neutral' : 'cautious';

  if (language === 'en') {
    const full = `【Verse Overview】
Editorial category: ${categoryEnglish}

This is an original cultural verse from the mingli library, not a historical temple oracle. Its imagery is paraphrased here in English as a prompt for reflection rather than reproduced as Chinese source text or treated as proof of a future event.

【Meaning and Limits】
The verse's central image and the category label can be used to frame a decision. The category and element are editorial labels used to organize the library; they are not independently verified facts about fate, timing, or outcome.

【Question Analysis】
Apply the verse to the question you entered by comparing its theme with the facts already known, the assumptions still untested, and the downside of acting too early or waiting too long. The reading can frame the decision, but it cannot determine the result.

【Practical Guidance】
Write down one reason to act and one reason to wait, then test the stronger view with a small and reversible step. For medical, financial, legal, or major relationship decisions, rely on verified evidence and qualified professional advice rather than this verse alone.`;
    yield* streamChunks(full);
    return;
  }

  if (language === 'zh-TW') {
    const full = `【籤詩直讀】
編輯分類：${ctx.qianCategory}

此籤來自 mingli 文化創作籤詩庫，不對應特定寺廟或歷史籤譜。本段以繁體中文轉述籤詩意象，可用來整理思路，不能作為未來事件的證明。

【籤意解讀】
籤詩的核心意象可用來整理決策。分類與五行是本站整理籤庫時使用的編輯標籤，不是對命運、時點或結果的獨立事實判定。${categoryDirectionTraditional}。

【針對你的問題】
可把籤詩主題與你所問事項中的已知事實、尚未驗證的假設，以及過早行動或拖延的成本放在一起比較。籤意只提供思考角度，不替你決定結果。

【行動參考】
分別寫下一項支持行動與支持等待的現實證據，再用一個可撤回的小步驟驗證判斷。涉及醫療、投資、法律或重大關係決定時，應以可核驗資料與專業意見為準。`;
    yield* streamChunks(full);
    return;
  }

  const full = `【签诗直读】
${ctx.qianNumber} · 编辑分类：${ctx.qianCategory} · ${ctx.qianTitle}

签诗原文：
${ctx.qianPoem}

此签来自 mingli 文化创作签诗库，不对应特定寺庙或历史签谱。签诗意象可用来整理思路，不能作为未来事件的证明。

【签意解读】
本签的主题集中在“${ctx.qianTitle}”。分类与五行是本站整理签库时使用的编辑标签，不是对命运、时点或结果的独立事实判定。${categoryDirection}。

【针对你的问题】
你的问题是“${ctx.question}”。可以把签诗主题与已知事实、尚未验证的假设，以及过早行动或拖延的成本放在一起比较。签意只提供思考角度，不替你决定结果。

【行动参考】
分别写下一项支持行动与支持等待的现实证据，再用一个可撤回的小步骤验证判断。涉及医疗、投资、法律或重大关系决定时，应以可核验资料与专业意见为准。`;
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

const TRADITIONAL_NAME_CHARS: Record<string, string> = {
  张: '張', 刘: '劉', 陈: '陳', 杨: '楊', 赵: '趙', 吴: '吳', 孙: '孫', 马: '馬', 罗: '羅',
  郑: '鄭', 谢: '謝', 韩: '韓', 冯: '馮', 萧: '蕭', 蒋: '蔣', 叶: '葉', 苏: '蘇', 吕: '呂',
  卢: '盧', 欧: '歐', 阳: '陽', 晖: '暉', 炜: '煒', 远: '遠', 铭: '銘', 钧: '鈞',
  锐: '銳', 锦: '錦', 铮: '錚', 泽: '澤', 涛: '濤', 宁: '寧', 岚: '嵐', 瑶: '瑤',
  澜: '瀾', 洁: '潔',
};

function traditionalName(value: string) {
  return Array.from(value).map((char) => TRADITIONAL_NAME_CHARS[char] || char).join('');
}

// 起名 mock
export async function* mockNamingStream(
  ctx: import('./prompts').NamingContext,
  language?: string,
): AsyncGenerator<string, void, void> {
  if (language === 'en') {
    const reviews = ctx.candidates.map((candidate, index) => (
      `${index + 1}. **${ctx.surname}${candidate.name}** (${candidate.pinyin}) uses the editorial tags ${candidate.elements.join(' / ')}. `
      + `Read the full name aloud with the surname, then check the literal meanings shown on the candidate card and test common family pronunciations. `
      + `The tags explain why the candidate entered this list; they do not predict the bearer's character or future.`
    )).join('\n\n');
    yield* streamChunks(`【Ba Zi Facts】
The server calculated Day Master ${ctx.dayMaster} (${ctx.dayMasterElement}) and recorded ${ctx.useGod} as the useful-element result. These are calculation inputs to the candidate filter, not proof that a name changes destiny.

【Selection Method】
Method ${ctx.method.id} uses a small editorial character library. Character-element tags are Mingli's classification convention, not a universal classical rule. No Kangxi stroke count, Three Talents/Five Grids result, or auspiciousness score was used.

【Candidate Reviews】
${reviews}

【Family Checklist】
Read each full name in Mandarin and the dialects used at home. Check initials, finals, tone flow, repeated syllables, unwanted homophones, handwriting, and whether every character is accepted by the intended civil-registration system. Choose only after the family confirms the final written form.`);
    return;
  }

  if (language === 'zh-TW') {
    const reviews = ctx.candidates.map((candidate, index) => (
      `${index + 1}. **${traditionalName(ctx.surname)}${traditionalName(candidate.name)}**（${candidate.pinyin}）使用本站編輯標籤 ${candidate.elements.join('／')}。`
      + '請把姓與名連讀，再按候選卡片核對逐字含義、家庭常用方言和可能產生的諧音。這些標籤只解釋入選原因，不推斷姓名使用者的性格或未來。'
    )).join('\n\n');
    yield* streamChunks(`【八字事實】
服務端計算的日主為 ${ctx.dayMaster}（${ctx.dayMasterElement}），用神結果為 ${ctx.useGod}。這些資料只作候選字庫篩選輸入，不代表名字能改變命運。

【候選方法】
方法 ${ctx.method.id} 使用本站小型編輯字庫。漢字五行是本站分類約定，不是跨流派統一古法；本次沒有使用康熙筆畫、三才五格或吉凶分數。

【候選名字點評】
${reviews}

【家庭核對清單】
請分別用普通話與家庭常用方言朗讀完整姓名，核對聲母、韻母、聲調、連讀、諧音、書寫難度與證件系統是否收錄。最終用字應由家庭確認。`);
    return;
  }

  const reviews = ctx.candidates.map((candidate, index) => (
    `${index + 1}. **${ctx.surname}${candidate.name}**（${candidate.pinyin}）使用本站编辑标签 ${candidate.elements.join(' / ')}。`
    + `逐字含义为：${candidate.meaning}。请把姓与名连读，并用家庭常用方言检查谐音。标签只解释入选原因，不推断姓名使用者的性格或未来。`
  )).join('\n\n');
  yield* streamChunks(`【八字事实】
服务端计算的日主为 ${ctx.dayMaster}（${ctx.dayMasterElement}），用神结果为 ${ctx.useGod}。这些数据只作候选字库筛选输入，不代表名字能改变命运。

【候选方法】
方法 ${ctx.method.id} 使用本站小型编辑字库。汉字五行是本站分类约定，不是跨流派统一古法；本次没有使用康熙笔画、三才五格或吉凶分数。

【候选名字点评】
${reviews}

【家庭核对清单】
请分别用普通话和家庭常用方言朗读完整姓名，核对声母、韵母、声调、连读、谐音、书写难度和证件系统是否收录。最终用字应由家庭确认。`);
}

// 梦境梳理 mock
export async function* mockDreamStream(ctx: DreamContext, language?: string): AsyncGenerator<string, void, void> {
  if (language === 'en') {
    const motifLabels = ctx.matchedEntries.map((entry) => entry.labelEn).join(', ');
    const full = `【Dream Details】
The report uses only the scene you described and does not add events, emotions, or motives that were not supplied. ${motifLabels ? `The editorial library matched these motifs: ${motifLabels}.` : 'No motif in the small editorial library matched clearly, so no fixed symbol is imposed.'}

【Cultural Motifs】
The matched motifs are prompts for comparison, not quotations from a historical dream manual, psychological findings, or evidence about the future. Their value depends on details such as who was present, what changed, what you did, and how the scene felt to you.

【Your Question】
Return to the question you entered and separate three things: facts already known in waking life, assumptions that remain untested, and the emotion or tradeoff that made the dream memorable. The dream cannot determine a career, relationship, financial, medical, or other real-world outcome.

【Practical Reflection】
Write down the scene in chronological order, add the feeling you remember beside each step, and choose one real-world assumption to verify this week. If the dream is recurring or distressing enough to disrupt sleep or daily life, consider discussing that impact with a qualified professional rather than treating the imagery as a diagnosis or omen.`;
    yield* streamChunks(full);
    return;
  }

  if (language === 'zh-TW') {
    const matchSummary = ctx.matchedEntries.length
      ? `本站編輯庫辨識到 ${ctx.matchedEntries.length} 個文化意象線索。`
      : '本站小型編輯庫沒有辨識到明確意象，因此不套用固定符號。';
    const full = `【夢境事實】
本報告只整理你實際描述的場景，不補寫未提供的事件、情緒或動機。${matchSummary}

【文化意象】
這些意象只供比較與提問，不是歷史解夢典籍的原文、心理學結論或未來事件證據。需要合看出現的人物、動作、變化，以及你自己記得的感受。

【回到你的問題】
把你輸入的問題拆成三部分：現實中已確定的事實、尚未驗證的假設，以及讓這個夢特別難忘的感受或取捨。夢境不能決定事業、關係、財務、醫療或其他現實結果。

【現實行動】
按時間順序寫下夢境畫面，在每一步旁邊補記你真正記得的感受，再選一項現實假設於本週核對。若夢境反覆出現並已影響睡眠或日常生活，可就實際影響諮詢合格專業人士，不把意象當成診斷或預兆。`;
    yield* streamChunks(full);
    return;
  }

  const motifText = ctx.matchedEntries.length
    ? ctx.matchedEntries.map((entry) => `- ${entry.label}：${entry.culturalNote}\n  可核对：${entry.reflectionPrompts.join('；')}`).join('\n')
    : '本站小型编辑库没有识别到明确意象，因此不套用固定符号。';
  const full = `【梦境事实】
本报告只整理你实际描述的场景，不补写未提供的事件、情绪或动机。

【文化意象】
${motifText}

这些内容是 mingli 的编辑性文化联想，不是古籍原文、心理学结论或未来事件证据。

【回到你的问题】
把你输入的问题拆成三部分：现实中已经确定的事实、尚未验证的假设，以及让这个梦特别难忘的感受或取舍。梦境不能决定事业、关系、财务、医疗或其他现实结果。

【现实行动】
按时间顺序写下梦境画面，在每一步旁边补记你真正记得的感受，再选一项现实假设在本周核对。如果梦境反复出现并已影响睡眠或日常生活，可以就实际影响咨询合格专业人士，不把意象当成诊断或预兆。`;
  yield* streamChunks(full);
}

export async function mockInterpretFull(ctx: InterpretContext, language?: string): Promise<string> {
  let acc = '';
  for await (const chunk of mockInterpretStream(ctx, language)) {
    acc += chunk;
  }
  return acc;
}

// ---- helpers ----

function yaoLabel(position: number): string {
  if (position === 0) return '初爻';
  if (position === 5) return '上爻';
  return `${['二', '三', '四', '五'][position - 1] || '?'}爻`;
}

function traditionalYaoLabel(position: number): string {
  return ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][position] || `第${position + 1}爻`;
}

function englishYaoLabel(position: number): string {
  return ['first line', 'second line', 'third line', 'fourth line', 'fifth line', 'top line'][position] || `line ${position + 1}`;
}

// ============================================================================
// 红线测算 mock — 基于结构化数据展开 4 段报告
// ============================================================================

export async function* mockYinyuanRedStream(
  ctx: import('@/lib/yinyuan/red-prompts').RedContext,
  language?: string,
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const relationship = ctx.input.relationship;

  if (language === 'en') {
    const stems: Record<string, string> = { 甲: 'Jia', 乙: 'Yi', 丙: 'Bing', 丁: 'Ding', 戊: 'Wu', 己: 'Ji', 庚: 'Geng', 辛: 'Xin', 壬: 'Ren', 癸: 'Gui' };
    const branches: Record<string, string> = { 子: 'Zi', 丑: 'Chou', 寅: 'Yin', 卯: 'Mao', 辰: 'Chen', 巳: 'Si', 午: 'Wu', 未: 'Wei', 申: 'Shen', 酉: 'You', 戌: 'Xu', 亥: 'Hai' };
    const pillarNames = { year: 'year', month: 'month', day: 'day', hour: 'hour' } as const;
    const basisName = (basis: 'year' | 'day') => basis === 'year' ? 'year-branch basis' : 'day-branch basis';
    const references = r.xianchiReferences.map((reference) => {
      const where = reference.presentPillars.map((pillar) => pillarNames[pillar]).join(', ');
      return `${basisName(reference.basis)}: ${branches[reference.sourceZhi]} -> ${branches[reference.targetZhi]}; present among the other natal branches: ${reference.presentInNatalBranches ? `yes (${where} pillar)` : 'no'}.`;
    }).join('\n');
    const years = r.yearlyReferences.map((year) => {
      const stem = stems[year.ganzhi[0]] || year.ganzhi[0];
      const annualBranch = branches[year.zhi] || year.zhi;
      const matches = year.matchedBases.length ? year.matchedBases.map(basisName).join(', ') : 'no target-branch overlap';
      return `${year.year} ${stem}-${annualBranch}: ${matches}.`;
    }).join('\n');
    const advice = relationship === 'dating' || relationship === 'married'
      ? 'Choose one recurring relationship issue, describe the observable behavior without assigning motives, and agree on one small change to review next week.'
      : relationship === 'complicated'
        ? 'Write down what has actually been agreed, what remains assumed, and which boundary needs a direct conversation before making further commitments.'
        : 'Separate your essential relationship criteria from preferences, then create one realistic opportunity for conversation without treating the result as a forecast.';
    const parts = [
      `【Chart Facts】\nThe input time was ${r.bazi.inputSolar.year}-${r.bazi.inputSolar.month}-${r.bazi.inputSolar.day} ${String(r.bazi.inputSolar.hour).padStart(2, '0')}:${String(r.bazi.inputSolar.minute).padStart(2, '0')}. The effective chart time was ${r.bazi.effectiveSolar.year}-${r.bazi.effectiveSolar.month}-${r.bazi.effectiveSolar.day} ${String(r.bazi.effectiveSolar.hour).padStart(2, '0')}:${String(r.bazi.effectiveSolar.minute).padStart(2, '0')}. The natal branches are year ${branches[r.bazi.fourBranches.year]}, month ${branches[r.bazi.fourBranches.month]}, day ${branches[r.bazi.fourBranches.day]}, and hour ${branches[r.bazi.fourBranches.hour]}. The day master is ${stems[r.bazi.dayMaster] || r.bazi.dayMaster}. These are chart outputs, not a partner profile.\n\n`,
      `【Xianchi Convention】\nThis report uses the convention that checks the other natal branches from both the year branch and day branch. The registered evidence is SRC-030, grade S2 cross-reference, so it is a named convention rather than a universal conclusion.\n${references}\nA match means only that the lookup condition is present. A non-match does not mean that relationship opportunities are absent.\n\n`,
      `【Five-Year Comparison】\n${years}\nThese rows compare annual branches with the two target branches only. They do not measure relationship probability, identify a partner, or predict meeting or marriage timing.\n\n`,
      `【Practical Guidance】\n${advice}\nUse the traditional symbols as prompts for checking assumptions, communication, boundaries, and observable behavior. Do not use this report alone for major relationship, safety, legal, health, or financial decisions.\n\n`,
    ];
    for (const part of parts) {
      await new Promise((resolve) => setTimeout(resolve, 80));
      yield part;
    }
    return;
  }

  const isTraditional = language === 'zh-TW';
  const pillarNames = isTraditional
    ? { year: '年柱', month: '月柱', day: '日柱', hour: '時柱' } as const
    : { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' } as const;
  const basisName = (basis: 'year' | 'day') => basis === 'year' ? '年支查法' : '日支查法';
  const references = r.xianchiReferences.map((reference) => {
    const where = reference.presentPillars.map((pillar) => pillarNames[pillar]).join('、');
    const presence = reference.presentInNatalBranches
      ? `${isTraditional ? '有出現' : '有出现'}（${where}）`
      : isTraditional ? '未出現' : '未出现';
    return `${basisName(reference.basis)}：${reference.sourceZhi} -> ${reference.targetZhi}；四柱其他地支${presence}。`;
  }).join('\n');
  const years = r.yearlyReferences.map((year) => {
    const matches = year.matchedBases.length ? year.matchedBases.map(basisName).join('、') : isTraditional ? '未與目標支重合' : '未与目标支重合';
    return `${year.year} ${year.ganzhi}：${matches}。`;
  }).join('\n');
  const advice = relationship === 'dating' || relationship === 'married'
    ? (isTraditional ? '選一個反覆出現的關係問題，只描述可觀察到的行為，不猜測動機；共同約定一項小改變，下週再核對。' : '选一个反复出现的关系问题，只描述可观察到的行为，不猜测动机；共同约定一项小改变，下周再核对。')
    : relationship === 'complicated'
      ? (isTraditional ? '寫下已明確約定、仍只是猜測，以及需要直接談清的界線，再決定是否投入更多。' : '写下已明确约定、仍只是猜测，以及需要直接谈清的边界，再决定是否投入更多。')
      : (isTraditional ? '把不能妥協的關係條件與一般偏好分開，再創造一次自然交談的機會，不把結果當成預測驗證。' : '把不能妥协的关系条件与一般偏好分开，再创造一次自然交谈的机会，不把结果当成预测验证。');

  const parts = isTraditional ? [
    `【命盤事實】\n輸入時間為 ${r.bazi.inputSolar.year}-${r.bazi.inputSolar.month}-${r.bazi.inputSolar.day} ${String(r.bazi.inputSolar.hour).padStart(2, '0')}:${String(r.bazi.inputSolar.minute).padStart(2, '0')}，實際排盤時間為 ${r.bazi.effectiveSolar.year}-${r.bazi.effectiveSolar.month}-${r.bazi.effectiveSolar.day} ${String(r.bazi.effectiveSolar.hour).padStart(2, '0')}:${String(r.bazi.effectiveSolar.minute).padStart(2, '0')}。四柱地支為年 ${r.bazi.fourBranches.year}、月 ${r.bazi.fourBranches.month}、日 ${r.bazi.fourBranches.day}、時 ${r.bazi.fourBranches.hour}，日主為 ${r.bazi.dayMaster}。這些是命盤輸出，不是對未來對象的描述。\n\n`,
    `【咸池查法】\n本報告採用年支、日支分別查四柱其他地支的口徑。登記來源為 SRC-030，證據等級是 S2 交叉參考，因此應視為具名查法，不是唯一流派結論。\n${references}\n命中只表示查表條件出現；未命中也不表示缺少關係機會。\n\n`,
    `【未來五年對照】\n${years}\n以上只比較流年地支與兩項目標支，不代表關係機率、對象出現或婚期。\n\n`,
    `【現實建議】\n${advice}\n把傳統符號當作核對假設、溝通、界線與可觀察行為的提示，不以本報告單獨決定重大關係、安全、法律、健康或金錢事項。\n\n`,
  ] : [
    `【命盘事实】\n输入时间为 ${r.bazi.inputSolar.year}-${r.bazi.inputSolar.month}-${r.bazi.inputSolar.day} ${String(r.bazi.inputSolar.hour).padStart(2, '0')}:${String(r.bazi.inputSolar.minute).padStart(2, '0')}，实际排盘时间为 ${r.bazi.effectiveSolar.year}-${r.bazi.effectiveSolar.month}-${r.bazi.effectiveSolar.day} ${String(r.bazi.effectiveSolar.hour).padStart(2, '0')}:${String(r.bazi.effectiveSolar.minute).padStart(2, '0')}。四柱地支为年 ${r.bazi.fourBranches.year}、月 ${r.bazi.fourBranches.month}、日 ${r.bazi.fourBranches.day}、时 ${r.bazi.fourBranches.hour}，日主为 ${r.bazi.dayMaster}。这些是命盘输出，不是对未来对象的描述。\n\n`,
    `【咸池查法】\n本报告采用年支、日支分别查四柱其他地支的口径。登记来源为 SRC-030，证据等级是 S2 交叉参考，因此应视为具名查法，不是唯一流派结论。\n${references}\n命中只表示查表条件出现；未命中也不表示缺少关系机会。\n\n`,
    `【未来五年对照】\n${years}\n以上只比较流年地支与两项目标支，不代表关系概率、对象出现或婚期。\n\n`,
    `【现实建议】\n${advice}\n把传统符号当作核对假设、沟通、边界与可观察行为的提示，不以本报告单独决定重大关系、安全、法律、健康或金钱事项。\n\n`,
  ];
  for (const part of parts) {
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
