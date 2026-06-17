// 没 ANTHROPIC_API_KEY 时的 mock 解读
// 用真实的 64 卦 + 倪海厦语料片段拼出来,质感接近真实解读
// 用户点"AI 解读"先看到 mock,有 key 时无缝切换到 Claude

import { TIANJI_MODULES, HEXAGRAMS } from '@/lib/nihai/tianji';
import type { NiModule, Hexagram } from '@/lib/nihai/types';
import type { InterpretContext } from './prompts';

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
  const hexEntry = HEXAGRAMS.find((h) => h.name === ctx.hexagramName || h.name.includes(ctx.hexagramName));
  const hexHint = hexEntry?.niInterpretation?.slice(0, 60) || '';

  const overview = `【卦象直读】
${ctx.hexagramName}卦。${ctx.guaci.split('。')[0]}。

本卦下${lowerName(ctx)}上${upperName(ctx)},象征${ctx.hexagramName === '乾' ? '纯阳至刚' : ctx.hexagramName === '坤' ? '纯阴至柔' : '阴阳交应'}。从卦辞看,核心信号是"${extractKeyword(ctx.guaci)}"。

爻辞中,初爻讲"起手",上爻讲"收尾",中间四爻讲"过程"。你现在问的事,在六爻中所处的位置,基本对应到"${yaoPositionHint(ctx.yaociList.length)}"的阶段。

`;

  const master = `【倪师注解】
倪师在《天纪》${relatedQuotes[0]?.mod || '天机道'}中讲过:"${relatedQuotes[0]?.q || '观乎天文以察时变,观乎人文以化成天下'}"。

放到你这个卦(${ctx.hexagramName})上,${hexHint ? `倪师讲:"${hexHint}..."` : mockCommentary(ctx)}。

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

  // 模拟流式:每 12 字符 yield 一次
  const chunkSize = 12;
  for (let i = 0; i < full.length; i += chunkSize) {
    yield full.slice(i, i + chunkSize);
    // 极短 sleep 模拟流式间隔
    await new Promise((r) => setTimeout(r, 12));
  }
}

export async function mockInterpretFull(ctx: InterpretContext): Promise<string> {
  let acc = '';
  for await (const chunk of mockInterpretStream(ctx)) {
    acc += chunk;
  }
  return acc;
}

// ---- helpers ----

function lowerName(ctx: InterpretContext): string {
  // 简化:看卦名猜下卦
  if (ctx.hexagramName === '乾' || ctx.hexagramName === '坤') return '乾';
  return '少阳/少阴';
}

function upperName(ctx: InterpretContext): string {
  if (ctx.hexagramName === '乾' || ctx.hexagramName === '坤') return '乾';
  return '老阳/老阴';
}

function extractKeyword(guaci: string): string {
  if (/吉|利/.test(guaci)) return '可行动,但要选对时机';
  if (/凶|咎/.test(guaci)) return '有阻碍,需调整策略';
  if (/亨|泰/.test(guaci)) return '顺势而为';
  return '谨慎观察,顺势而行';
}

function yaoPositionHint(_len: number): string {
  return '中间';
}

function mockCommentary(ctx: InterpretContext): string {
  return `${ctx.hexagramName}这一卦的"机"在 ${ctx.hexagramName.length > 1 ? '上下卦之交' : '纯阳/纯阴之极'}——你要观察的不是事情本身,而是事情背后那股"势"是否到了`;
}

function mockTargeted(ctx: InterpretContext): string {
  if (/换|辞|离/.test(ctx.question)) {
    return '你已经在心里打草稿了。卦里没说"立刻动",也没说"绝对不动"——它说的是"动之前,把外部环境摸清楚"';
  }
  if (/投|资|钱|买/.test(ctx.question)) {
    return '卦对"投入"这件事偏保守,意思是"这周不要做大决定,先小金额试水"';
  }
  if (/婚|恋|对/.test(ctx.question)) {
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
