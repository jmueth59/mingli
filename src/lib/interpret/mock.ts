// 显式 MINIMAX_API_KEY=mock 时使用的本地流式解读。
// 周易模式只读取服务端重建的本卦、动爻与变卦事实。

import type { BaziContext, InterpretContext, QianContext, DreamContext } from './prompts';
import { getBaziSections } from './format';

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

const STEM_EN: Record<string, string> = {
  甲: 'Jia', 乙: 'Yi', 丙: 'Bing', 丁: 'Ding', 戊: 'Wu',
  己: 'Ji', 庚: 'Geng', 辛: 'Xin', 壬: 'Ren', 癸: 'Gui',
};

const BRANCH_EN: Record<string, string> = {
  子: 'Zi', 丑: 'Chou', 寅: 'Yin', 卯: 'Mao', 辰: 'Chen', 巳: 'Si',
  午: 'Wu', 未: 'Wei', 申: 'Shen', 酉: 'You', 戌: 'Xu', 亥: 'Hai',
};

const ELEMENT_EN: Record<string, string> = {
  木: 'Wood', 火: 'Fire', 土: 'Earth', 金: 'Metal', 水: 'Water',
};

function romanizeGanzhi(value?: string) {
  if (!value) return 'not recorded';
  return Array.from(value).map((char) => STEM_EN[char] || BRANCH_EN[char] || '').filter(Boolean).join('-') || 'not recorded';
}

function englishBaziValue(value?: string) {
  if (!value) return 'not recorded';
  return value
    .replace(/木/g, 'Wood')
    .replace(/火/g, 'Fire')
    .replace(/土/g, 'Earth')
    .replace(/金/g, 'Metal')
    .replace(/水/g, 'Water')
    .replace(/克/g, 'controlling relation')
    .replace(/生/g, 'generating relation')
    .replace(/比劫/g, 'peer relation')
    .replace(/泄/g, 'output relation')
    .replace(/顺势/g, 'seasonal alignment');
}

function traditionalBaziValue(value?: string) {
  if (!value) return '未標註';
  const replacements: Record<string, string> = {
    伤: '傷', 财: '財', 杀: '殺', 阴: '陰', 阳: '陽', 顺: '順', 势: '勢',
    发: '發', 气: '氣', 强: '強', 补: '補', 应: '應', 对: '對', 里: '裡',
  };
  return Array.from(value).map((char) => replacements[char] || char).join('');
}

export function buildMockBaziText(ctx: BaziContext, language?: string): string {
  const pillars = ctx.fourPillars;
  const [overview, master, targeted, action] = getBaziSections(language).map((section) => section.title);

  if (language === 'en') {
    const strength = ctx.strongWeak === '旺' ? 'strong' : ctx.strongWeak === '弱' ? 'weak' : 'balanced';
    return `${overview}
The server-calculated Four Pillars are ${romanizeGanzhi(pillars.year.ganzhi)}, ${romanizeGanzhi(pillars.month.ganzhi)}, ${romanizeGanzhi(pillars.day.ganzhi)}, and ${romanizeGanzhi(pillars.hour.ganzhi)}. The Day Master is ${STEM_EN[ctx.dayMaster] || 'the recorded stem'} (${ELEMENT_EN[ctx.dayMasterElement] || 'element not recorded'}), and the current calculator classifies its strength as ${strength}.

${master}
The calculator records the useful-element result as ${englishBaziValue(ctx.useGod)}, the favorable result as ${englishBaziValue(ctx.likeGod)}, and the unfavorable result as ${englishBaziValue(ctx.avoidGod)}. These labels follow Mingli's current balancing heuristic; they are not a universal conclusion shared by every Ba Zi school.

${targeted}
The submitted question should be compared with the chart facts above and with the user's actual circumstances. The available deterministic fields do not establish a specific event, date, health condition, relationship outcome, or financial result.${ctx.currentYear ? ` The current-year context is ${ctx.currentYear.year}, recorded as ${romanizeGanzhi(ctx.currentYear.ganzhi)}.` : ''}

${action}
Use the chart as a structured reflection aid: identify the real-world evidence relevant to the question, separate reversible from irreversible choices, and test one low-risk step before making a major commitment. Medical, legal, financial, and relationship decisions require current evidence and qualified professional advice.`;
  }

  if (language === 'zh-TW') {
    return `${overview}
服務端排出的四柱為 ${pillars.year.ganzhi}、${pillars.month.ganzhi}、${pillars.day.ganzhi}、${pillars.hour.ganzhi}。日主為 ${ctx.dayMaster}（${ctx.dayMasterElement}），本站目前算法判定旺衰為 ${ctx.strongWeak}。

${master}
算法記錄的用神為 ${traditionalBaziValue(ctx.useGod)}，喜神為 ${traditionalBaziValue(ctx.likeGod)}，忌神為 ${traditionalBaziValue(ctx.avoidGod)}。這些結果採用本站目前的平衡口徑，不代表所有八字流派都會得出相同結論。

${targeted}
本次所問應與上述命盤事實及當事人的現實處境一併核對。現有確定性欄位不足以推出特定事件、日期、健康狀況、關係結果或財務結果。${ctx.currentYear ? `目前年份依據為 ${ctx.currentYear.year} 年（${ctx.currentYear.ganzhi}）。` : ''}

${action}
可把命盤當作整理問題的參考框架：先列出與問題直接相關的現實證據，區分可撤回與不可撤回的選擇，再以低風險的小步驟驗證。涉及醫療、法律、財務或重大關係決定時，應以最新資料與專業意見為準。`;
  }

  return `${overview}
服务端排出的四柱为 ${pillars.year.ganzhi}、${pillars.month.ganzhi}、${pillars.day.ganzhi}、${pillars.hour.ganzhi}。日主为 ${ctx.dayMaster}（${ctx.dayMasterElement}），本站当前算法判定旺衰为 ${ctx.strongWeak}。

${master}
算法记录的用神为 ${ctx.useGod}，喜神为 ${ctx.likeGod || '未标注'}，忌神为 ${ctx.avoidGod || '未标注'}。这些结果采用本站当前的平衡口径，不代表所有八字流派都会得出相同结论。

${targeted}
本次所问应与上述命盘事实及当事人的现实处境一并核对。现有确定性字段不足以推出特定事件、日期、健康状况、关系结果或财务结果。${ctx.currentYear ? `当前年份依据为 ${ctx.currentYear.year} 年（${ctx.currentYear.ganzhi}）。` : ''}

${action}
可以把命盘当作整理问题的参考框架：先列出与问题直接相关的现实证据，区分可撤回与不可撤回的选择，再用低风险的小步骤验证。涉及医疗、法律、财务或重大关系决定时，应以最新资料和专业意见为准。`;
}

// 八字 mock
export async function* mockBaziStream(ctx: BaziContext, language?: string): AsyncGenerator<string, void, void> {
  yield* streamChunks(buildMockBaziText(ctx, language));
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
// Fengshui mocks — mirror the production evidence boundaries
// ============================================================================

type FengshuiLanguage = 'zh-CN' | 'zh-TW' | 'en';

function fengshuiLanguage(language?: string): FengshuiLanguage {
  return language === 'en' || language === 'zh-TW' ? language : 'zh-CN';
}

async function* streamFengshuiParts(parts: string[]): AsyncGenerator<string, void, void> {
  for (const part of parts) {
    await new Promise((resolve) => setTimeout(resolve, 40));
    yield `${part}\n\n`;
  }
}

const EN_DIRECTION: Record<string, string> = {
  北: 'north', 南: 'south', 东: 'east', 西: 'west',
  东南: 'southeast', 西南: 'southwest', 东北: 'northeast', 西北: 'northwest', 中: 'center', 中央: 'center',
};

const EN_ELEMENT: Record<string, string> = { 木: 'Wood', 火: 'Fire', 土: 'Earth', 金: 'Metal', 水: 'Water' };
const EN_STEM: Record<string, string> = { 甲: 'Jia', 乙: 'Yi', 丙: 'Bing', 丁: 'Ding', 戊: 'Wu', 己: 'Ji', 庚: 'Geng', 辛: 'Xin', 壬: 'Ren', 癸: 'Gui' };
const EN_GUA: Record<string, string> = {
  坎: 'Kan', 坤: 'Kun', 震: 'Zhen', 巽: 'Xun', 乾: 'Qian', 兑: 'Dui', 艮: 'Gen', 离: 'Li',
  坎宅: 'Kan residence', 坤宅: 'Kun residence', 震宅: 'Zhen residence', 巽宅: 'Xun residence',
  乾宅: 'Qian residence', 兑宅: 'Dui residence', 艮宅: 'Gen residence', 离宅: 'Li residence',
};

export async function* mockFengshuiBazhaiStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiBazhaiContext,
  language?: string
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const selected = r.selectedHouse;
  const lang = fengshuiLanguage(language);
  if (lang === 'en') {
    yield* streamFengshuiParts([
      `【Calculation Convention】\nThis result uses Gregorian birth year and the named Eight Mansions convention. The calculated life gua is ${EN_GUA[r.mingguaName] || r.mingguaName} (${r.minggua}), in the ${r.group === 'east' ? 'East' : 'West'} group. It does not use a Li Chun or lunar-year boundary.`,
      `【Same-Group Reference】\nThe same-group residence names are ${r.sameGroupHouses.map((value) => EN_GUA[value] || value).join(', ')}. This is a classification reference, not evidence that a residence will cause a personal outcome.`,
      selected
        ? `【Selected Residence】\nThe submitted sitting direction is ${EN_DIRECTION[selected.sittingMountain] || selected.sittingMountain}, with the opposite facing direction ${EN_DIRECTION[selected.facing] || selected.facing}. The selected residence is ${EN_GUA[selected.zhaiGua] || selected.zhaiGua}. The eight category names are traditional labels only; they do not prescribe room functions or guarantee outcomes.`
        : '【Selected Residence】\nNo sitting direction was submitted, so no residence chart was assumed or generated.',
      '【On-Site Checks】\nMeasure the actual compass bearing, confirm which facade defines sitting and facing, and record the floor plan and site conditions. Use these facts before making any practical space decision.',
    ]);
    return;
  }
  if (lang === 'zh-TW') {
    yield* streamFengshuiParts([
      `【計算口徑】\n本結果按公曆出生年使用具名的八宅命卦口徑。命卦為 ${r.mingguaName}（${r.minggua}），屬${r.group === 'east' ? '東四命' : '西四命'}。本次未採立春或農曆年界。`,
      `【同組參考】\n同組宅名為 ${r.sameGroupHouses.join('、')}。這只是分類參考，不代表住宅會造成特定健康、財富、關係或事業結果。`,
      selected
        ? `【所選宅盤】\n填報坐向為坐${selected.sittingMountain}朝${selected.facing}，宅名為${selected.zhaiGua}。八個遊年名目只作傳統分類，不據此指定房間用途或保證結果。`
        : '【所選宅盤】\n未填住宅坐向，因此系統沒有假設住宅，也沒有生成宅盤。',
      '【現場核對】\n請先實測羅盤度數，確認哪一面作坐、哪一面作向，並補充平面圖與周邊現況，再討論任何實際空間安排。',
    ]);
    return;
  }
  yield* streamFengshuiParts([
    `【计算口径】\n本结果按公历出生年使用具名的八宅命卦口径。命卦为 ${r.mingguaName}（${r.minggua}），属${r.group === 'east' ? '东四命' : '西四命'}。本次未采用立春或农历年界。`,
    `【同组参考】\n同组宅名为 ${r.sameGroupHouses.join('、')}。这只是分类参考，不代表住宅会造成特定健康、财富、关系或事业结果。`,
    selected
      ? `【所选宅盘】\n填报坐向为坐${selected.sittingMountain}朝${selected.facing}，宅名为${selected.zhaiGua}。八个游年名目只作传统分类，不据此指定房间用途或保证结果。`
      : '【所选宅盘】\n未填住宅坐向，因此系统没有假设住宅，也没有生成宅盘。',
    '【现场核对】\n请先实测罗盘度数，确认哪一面作坐、哪一面作向，并补充平面图与周边现状，再讨论任何实际空间安排。',
  ]);
}

export async function* mockFengshuiHouseStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiHouseContext,
  language?: string
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const lang = fengshuiLanguage(language);
  const status = r.orientationConsistency === 'needs-measurement-review'
    ? (lang === 'en' ? 'needs a measurement review' : lang === 'zh-TW' ? '需要重新測量' : '需要重新测量')
    : r.orientationConsistency === 'reported-opposite'
      ? (lang === 'en' ? 'reported directions are opposite' : lang === 'zh-TW' ? '填報坐向互為對向' : '填报坐向互为对向')
      : (lang === 'en' ? 'facing was derived as the opposite' : lang === 'zh-TW' ? '朝向由坐山對向推導' : '朝向由坐山对向推导');
  if (lang === 'en') {
    yield* streamFengshuiParts([
      `【Input Facts】\nThe submitted sitting direction is ${EN_DIRECTION[r.sittingMountain] || r.sittingMountain}. Its geometric opposite is ${EN_DIRECTION[r.expectedFacing] || r.expectedFacing}. The named residence category is ${EN_GUA[r.zhaiGua] || r.zhaiGua}.`,
      `【Orientation Check】\nOrientation status: ${status}. ${r.reportedFacing ? `The reported facing direction is ${EN_DIRECTION[r.reportedFacing] || r.reportedFacing}.` : 'No separate facing direction was reported.'}`,
      '【Missing Evidence】\nA 24-mountain compass degree, verified construction or major-renovation period, floor plan, and site survey are missing. A flying-star board was intentionally not computed.',
      '【Next Checks】\nMeasure the bearing at more than one stable location, verify the building period from records, and inspect light, ventilation, moisture, noise, structure, access, and safety using appropriate professionals.',
    ]);
    return;
  }
  const traditional = lang === 'zh-TW';
  yield* streamFengshuiParts(traditional ? [
    `【輸入事實】\n填報坐山為${r.sittingMountain}，幾何對向為${r.expectedFacing}，宅名為${r.zhaiGua}。`,
    `【坐向核對】\n坐向狀態為${status}。${r.reportedFacing ? `另填朝向為${r.reportedFacing}。` : '沒有另填朝向。'}`,
    '【缺失證據】\n目前缺少二十四山精確度數、可核實的建成或大修時間、平面圖與現場勘查，因此刻意不生成飛星盤。',
    '【下一步核對】\n請在穩定位置多次實測度數，核對建築檔案，並按採光、通風、潮濕、噪聲、結構、動線與安全逐項檢查；專業問題交由相應專業人員。',
  ] : [
    `【输入事实】\n填报坐山为${r.sittingMountain}，几何对向为${r.expectedFacing}，宅名为${r.zhaiGua}。`,
    `【坐向核对】\n坐向状态为${status}。${r.reportedFacing ? `另填朝向为${r.reportedFacing}。` : '没有另填朝向。'}`,
    '【缺失证据】\n目前缺少二十四山精确度数、可核实的建成或大修时间、平面图与现场勘查，因此刻意不生成飞星盘。',
    '【下一步核对】\n请在稳定位置多次实测度数，核对建筑档案，并按采光、通风、潮湿、噪声、结构、动线与安全逐项检查；专业问题交由相应专业人员。',
  ]);
}

export async function* mockFengshuiDateStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiDateContext,
  language?: string
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const counts = Object.entries(r.officerCounts).map(([key, value]) => `${key}:${value}`).join('、');
  const lang = fengshuiLanguage(language);
  if (lang === 'en') {
    yield* streamFengshuiParts([
      `【Calendar Facts】\nThe range is ${r.range.start} through ${r.range.end}, covering ${r.range.days} calendar days. The tool records daily stem-branch and twelve-day-officer fields without assigning a score.`,
      `【Officer Distribution】\nThe period contains ${Object.keys(r.officerCounts).length} officer labels. These labels are a named calendar convention and are not a ranking of dates.`,
      `【Branch Markers】\n${r.flaggedDates.length} dates contain a branch-comparison marker. A marker does not prove that the planned event will succeed or fail.`,
      '【Practical Schedule Checks】\nChoose dates using participant availability, contracts, venue access, transport, weather, permits, budgets, and professional requirements. This report does not recommend or prohibit a date.',
    ]);
    return;
  }
  const traditional = lang === 'zh-TW';
  yield* streamFengshuiParts(traditional ? [
    `【曆法事實】\n區間為 ${r.range.start} 至 ${r.range.end}，共 ${r.range.days} 個公曆日。工具只記錄干支與十二建星欄位，不為日期評分。`,
    `【建星分布】\n本區間建星計數為：${counts}。這些是具名曆法分類，不是日期排名。`,
    `【沖支標記】\n共有 ${r.flaggedDates.length} 日帶有支位比對標記。標記不證明安排一定成功或失敗。`,
    '【實際安排清單】\n請按參與者時間、合同、場地、交通、天氣、許可、預算與專業要求安排。本報告不推薦或禁止任何日期。',
  ] : [
    `【历法事实】\n区间为 ${r.range.start} 至 ${r.range.end}，共 ${r.range.days} 个公历日。工具只记录干支与十二建星字段，不为日期评分。`,
    `【建星分布】\n本区间建星计数为：${counts}。这些是具名历法分类，不是日期排名。`,
    `【冲支标记】\n共有 ${r.flaggedDates.length} 日带有支位比对标记。标记不证明安排一定成功或失败。`,
    '【实际安排清单】\n请按参与者时间、合同、场地、交通、天气、许可、预算与专业要求安排。本报告不推荐或禁止任何日期。',
  ]);
}

export async function* mockFengshuiShaStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiShaContext,
  language?: string
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const lang = fengshuiLanguage(language);
  if (lang === 'en') {
    yield* streamFengshuiParts([
      `【Matched Text】\nThe keyword matcher found ${r.hitCount} observation label(s) in the submitted description. This is text matching only and does not confirm the physical site.`,
      '【Observation Hypotheses】\nEach label is a hypothesis about a visible or measurable condition such as traffic, light, noise, moisture, privacy, ventilation, clearance, or access.',
      '【On-Site Checks】\nVerify alignment, distance, timing, noise, light, moisture, structural condition, traffic, and actual use. Record measurements or photographs where appropriate.',
      '【Professional Boundaries】\nSafety, structure, moisture, trees, traffic, and building services require qualified inspection. No object, charm, mirror, or ritual is prescribed.',
    ]);
    return;
  }
  const traditional = lang === 'zh-TW';
  yield* streamFengshuiParts(traditional ? [
    `【命中文字】\n關鍵詞比對在描述中找到 ${r.hitCount} 個觀察標籤。這只是文字匹配，不能確認現場真實狀況。`,
    '【觀察假設】\n每個標籤只形成待核對假設，例如交通、光線、噪聲、潮濕、隱私、通風、淨高或動線是否真的受影響。',
    '【現場核對】\n請核對軸線、距離、時段、噪聲、光線、潮濕、結構、車流與實際使用，必要時留下測量或照片記錄。',
    '【專業邊界】\n安全、結構、潮濕、樹木、交通與設備問題應交由合格專業人員。這裡不建議任何物件、鏡子、符咒或儀式。',
  ] : [
    `【命中文本】\n关键词匹配在描述中找到 ${r.hitCount} 个观察标签。这只是文本匹配，不能确认现场真实状况。`,
    '【观察假设】\n每个标签只形成待核对假设，例如交通、光线、噪声、潮湿、隐私、通风、净高或动线是否真的受影响。',
    '【现场核对】\n请核对轴线、距离、时段、噪声、光线、潮湿、结构、车流与实际使用，必要时留下测量或照片记录。',
    '【专业边界】\n安全、结构、潮湿、树木、交通与设备问题应交由合格专业人员。这里不建议任何物件、镜子、符咒或仪式。',
  ]);
}

export async function* mockFengshuiBaziStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiBaziContext,
  language?: string
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const lang = fengshuiLanguage(language);
  if (lang === 'en') {
    yield* streamFengshuiParts([
      `【Ba Zi Facts】\nThe computed day master is ${EN_STEM[r.bazi.dayMaster] || 'the recorded stem'}. The primary element used for this product theme is ${EN_ELEMENT[r.primaryElement] || 'the recorded element'}.`,
      '【Mapping Convention】\nThe element-to-direction, color, and material links are editorial cultural correspondences. They are not universal facts or evidence that a space will cause an outcome.',
      `【Space Theme】\nThe optional primary visual theme is ${EN_ELEMENT[r.theme.primary.element] || r.theme.primary.element}, associated here with the ${EN_DIRECTION[r.theme.primary.direction] || r.theme.primary.direction} direction. Use it only as a design mood if it suits the actual room and user preference.`,
      '【Practical Checks】\nDecide layouts using ergonomics, daylight, ventilation, circulation, structure, maintenance, accessibility, and preference. Do not move a bed, door, desk, or wall because of this theme alone.',
    ]);
    return;
  }
  const traditional = lang === 'zh-TW';
  yield* streamFengshuiParts(traditional ? [
    `【八字事實】\n排盤日主為${r.bazi.dayMaster}，本產品空間主題採用的主要五行為${r.primaryElement}。`,
    '【對應口徑】\n五行與方位、顏色、材質的連結屬產品編輯性的文化對應，不是普遍事實，也不能證明空間會造成某種結果。',
    `【空間主題】\n可選主題為${r.theme.primary.element}，在本產品中對應${r.theme.primary.direction}與一組顏色、材質。只有在符合房間條件與個人偏好時才作視覺靈感。`,
    '【實際核對】\n請按人體工學、採光、通風、動線、結構、維護、無障礙與偏好決定布局，不要單憑本主題移動床、門、書桌或牆體。',
  ] : [
    `【八字事实】\n排盘日主为${r.bazi.dayMaster}，本产品空间主题采用的主要五行为${r.primaryElement}。`,
    '【对应口径】\n五行与方位、颜色、材质的连接属产品编辑性的文化对应，不是普遍事实，也不能证明空间会造成某种结果。',
    `【空间主题】\n可选主题为${r.theme.primary.element}，在本产品中对应${r.theme.primary.direction}和一组颜色、材质。只有在符合房间条件与个人偏好时才作视觉灵感。`,
    '【实际核对】\n请按人体工学、采光、通风、动线、结构、维护、无障碍和偏好决定布局，不要单凭本主题移动床、门、书桌或墙体。',
  ]);
}

const EN_FLYING_STAR: Record<number, string> = {
  1: 'One White Tan Lang',
  2: 'Two Black Ju Men',
  3: 'Three Jade Lu Cun',
  4: 'Four Green Wen Qu',
  5: 'Five Yellow Lian Zhen',
  6: 'Six White Wu Qu',
  7: 'Seven Red Po Jun',
  8: 'Eight White Zuo Fu',
  9: 'Nine Purple You Bi',
};

const TW_FLYING_STAR: Record<number, string> = {
  1: '一白貪狼', 2: '二黑巨門', 3: '三碧祿存', 4: '四綠文曲', 5: '五黃廉貞',
  6: '六白武曲', 7: '七赤破軍', 8: '八白左輔', 9: '九紫右弼',
};

const TW_FLYING_STAR_SHORT: Record<number, string> = {
  1: '一白', 2: '二黑', 3: '三碧', 4: '四綠', 5: '五黃',
  6: '六白', 7: '七赤', 8: '八白', 9: '九紫',
};

const TW_DIRECTION: Record<string, string> = { 中: '中', 西北: '西北', 西: '西', 东北: '東北', 南: '南', 北: '北', 西南: '西南', 东: '東', 东南: '東南' };

export async function* mockFengshuiFlyingStarStream(
  ctx: import('@/lib/fengshui/prompts').FengshuiFlyingStarContext,
  language?: string
): AsyncGenerator<string, void, void> {
  const r = ctx.result;
  const lang = fengshuiLanguage(language);
  if (lang === 'en') {
    const path = r.palaces.map((palace) => `${EN_DIRECTION[palace.direction]} ${EN_FLYING_STAR[palace.star.number]}`).join(' -> ');
    yield* streamFengshuiParts([
      `【Year Boundary and Method】\nThe selected date is ${r.inputDate}. The annual board uses the Li Chun boundary at ${r.boundary.liChun} China Standard Time and therefore assigns the date to the ${r.boundary.effectiveYear} annual cycle. A date-only input is evaluated at noon China Standard Time.`,
      `【Center Star and Flight】\n${EN_FLYING_STAR[r.centerStar.number]} occupies the center. The nine numbers then fly forward through the named Luo Shu sequence. The date falls within Period ${r.period.number} (${r.period.startYear}-${r.period.endYear}).`,
      `【Nine-Palace Board】\nThe computed sequence is ${path}. The display uses the traditional south-up orientation. These are annual time labels, not measurements of the building.`,
      '【Use Boundaries】\nThis result is not a dwelling natal, mountain, or facing chart. Do not infer health, wealth, safety, room placement, favorable or unfavorable sectors, or remedies from it. A dwelling-level analysis requires a verified building or major-renovation period, an exact 24-mountain compass bearing, a floor plan, and a site survey.',
    ]);
    return;
  }

  const traditional = lang === 'zh-TW';
  const path = r.palaces.map((palace) => traditional
    ? `${TW_DIRECTION[palace.direction]}・${TW_FLYING_STAR_SHORT[palace.star.number]}`
    : `${palace.direction}・${palace.star.shortName}`).join(' → ');
  yield* streamFengshuiParts(traditional ? [
    `【年界與算法】\n所選日期為 ${r.inputDate}。本年盤以北京時間 ${r.boundary.liChun} 的立春時刻分年，因此歸入 ${r.boundary.effectiveYear} 年盤；日期輸入按北京時間中午核對。`,
    `【中宮與飛布】\n${TW_FLYING_STAR[r.centerStar.number]}入中宮，再按洛書具名次序順飛九宮。該年位於第${r.period.number}運（${r.period.startYear}-${r.period.endYear}）。`,
    `【九宮盤面】\n飛布次序為：${path}。盤面採傳統上南下北視圖，顯示的是流年時間標記，不是住宅測量結果。`,
    '【使用邊界】\n本結果不是住宅本命盤、山星盤或向星盤，不據此推斷健康、財富、安全、房間用途、吉凶方位或化解物。住宅層級分析仍需可核實的建成或大修運期、二十四山精確度數、平面圖與現場勘查。',
  ] : [
    `【年界与算法】\n所选日期为 ${r.inputDate}。本年盘以北京时间 ${r.boundary.liChun} 的立春时刻分年，因此归入 ${r.boundary.effectiveYear} 年盘；日期输入按北京时间中午核对。`,
    `【中宫与飞布】\n${r.centerStar.name}入中宫，再按洛书具名次序顺飞九宫。该年位于第${r.period.number}运（${r.period.startYear}-${r.period.endYear}）。`,
    `【九宫盘面】\n飞布次序为：${path}。盘面采用传统上南下北视图，显示的是流年时间标记，不是住宅测量结果。`,
    '【使用边界】\n本结果不是住宅本命盘、山星盘或向星盘，不据此推断健康、财富、安全、房间用途、吉凶方位或化解物。住宅层级分析仍需可核实的建成或大修运期、二十四山精确度数、平面图与现场勘查。',
  ]);
}
