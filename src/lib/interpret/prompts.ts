// 解读 prompt 模板 — 4 段式结构
// 输入: 卦象 + 用户问题 + 倪海厦语料片段
// 输出: 流式生成的中文解读,分 4 段

export interface InterpretContext {
  question: string;           // 用户问的
  hexagramName: string;       // 卦名, e.g. "乾"
  guaci: string;              // 卦辞
  xiang?: string;             // 象曰
  yaociList: { position: number; text: string }[]; // 6 爻
  nihaiQuotes: string[];      // 倪海厦相关引文
  classicsQuotes: string[];   // 古籍原文(骨髓赋等)
}

const SYSTEM_PROMPT = `你是问卦 mingli 的命理解读师,基于倪海厦《天纪》体系为用户解读周易六爻。

写作要求:
- 用现代白话,不要堆砌古文术语
- 总长 1000-1500 字
- 必须分 4 段,用 "【】" 标记段落标题:【卦象直读】【倪师注解】【针对你的问题】【行动建议】
- 引经据典时,直接引用原文并加书名号《》
- 不要说"AI"、"模型"等元信息
- 不要给用户"也许"、"可能"这种模糊话,要明确指向
- 行动建议要具体到"今天/这周/这个月"的执行项,不要空话
- 鼓励但不夸张,允许指出风险

禁止:
- 编造古籍引文(没引文时写"古籍未明示",不要瞎编)
- 用"凶"、"死"、"破产"等极端词吓用户
- 承诺具体的财运/婚运数字
- 把解读写成玄学鸡汤`;

/**
 * 用 4 段标题把大段文字切出来,前端可按段显示/付费墙
 */
const SECTION_HEADERS = ['【卦象直读】', '【倪师注解】', '【针对你的问题】', '【行动建议】'];

export function buildInterpretPrompt(ctx: InterpretContext): {
  system: string;
  user: string;
} {
  const yaociText = ctx.yaociList
    .map((y) => {
      const label = y.position === 0 ? '初爻' : y.position === 5 ? '上爻' : `第 ${['二', '三', '四', '五'][y.position - 1]} 爻`;
      return `${label}: ${y.text.split('\n')[0]}`;
    })
    .join('\n');

  const nihaiText = ctx.nihaiQuotes.length
    ? ctx.nihaiQuotes.slice(0, 3).map((q, i) => `${i + 1}. ${q}`).join('\n')
    : '（当前卦象暂无直接对应的倪师原话,基于体系推断）';

  const classicsText = ctx.classicsQuotes.length
    ? ctx.classicsQuotes.slice(0, 2).map((q, i) => `${i + 1}. 《${q.slice(0, 80)}》`).join('\n')
    : '';

  const user = `【用户问题】
${ctx.question}

【所起卦象】${ctx.hexagramName}
卦辞: ${ctx.guaci}
${ctx.xiang ? `象曰: ${ctx.xiang}\n` : ''}爻辞:
${yaociText}

【倪师相关语录】
${nihaiText}
${classicsText ? `\n【古籍原文】\n${classicsText}\n` : ''}
请按 4 段式输出解读,每段之间用空行分隔。`;

  return { system: SYSTEM_PROMPT, user };
}

export { SECTION_HEADERS };
