// POST /api/ziwei-skill/analyze
// 综合分析 Skill: 八字独立 / 紫微独立 / 综合印证 (长文 / 海报)
//
// 输入: { mode, birth: { year, month, day, hour, minute, gender }, question?,
//         baziReport?, ziweiReport?, posterAnalysis?, currentYear? }
// 输出: SSE 流式 (chunk/done/error) + 可选 posterHtml
//
// mode:
//   'bazi'          → 跑八字排盘 + 调 bazi-prompt
//   'ziwei'         → 跑紫微排盘 + 调 ziwei-prompt
//   'zonghe-long'   → 综合印证长文 (需要 baziReport + ziweiReport 预先)
//   'zonghe-poster' → 综合印证海报 (需要 posterAnalysis + currentYear)
//
// 流协议:
//   event: meta     { mode, kind, aiEnabled }
//   event: chart    { chartText, dayMaster, gongCount }  // 一次性发完整盘
//   event: chunk    { chunk, length }
//   event: done     { full, sections?, posterHtml? }
//   event: error    { message }

import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import { prepareAnalyze, type AnalysisMode } from '@/lib/ziwei-skill';
import { validateBirthInfo } from '@/lib/ziwei-skill/calculator/yiqi-core';
import type { AiCreditReservation } from '@/lib/payment/entitlements';
import { buildZiweiCorpusQueries } from '@/lib/corpus';
import { formatCitationsForPrompt } from '@/lib/corpus/format';
import { findCorpusCitations } from '@/lib/corpus/search';
import type { CorpusCitation } from '@/lib/corpus/types';
import { buildCurrentDatePrompt, getCurrentDateContext } from '@/lib/current-time';
import { createAiOutputStreamSanitizer, sanitizeRequestedLanguage } from '@/lib/interpret/sanitize';
import { extractStableFacts, stripUnsupportedInterpretiveClaims, stripUnsupportedRelationClaims, validateCriticalFacts, validateStability, validateZiweiCriticalFacts, formatStabilityReport } from '@/lib/interpret/stability';
import { buildAnalysisFacts, formatAnalysisFactsForPrompt, formatVerifiedFactsForReport, stripGeneratedFactRestatements } from '@/lib/ziwei-skill/analysis-facts';
import { DEFAULT_BIRTH_LONGITUDE, DEFAULT_BIRTH_TIME_ZONE } from '@/lib/ziwei/time-policy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_BASE_URL = 'https://api.minimaxi.com/v1';
const MODEL = process.env.MINIMAX_MODEL || 'MiniMax-M3';
const MAX_TOKENS = 4096;
const MODEL_TIMEOUT_MS = 50_000;
const MAX_GENERATION_ATTEMPTS = 2;
const RETRY_START_BUDGET_MS = 40_000;

function normalizeBaseURL(raw: string | undefined): string {
  const base = (raw || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  return base.endsWith('/v1') ? base : `${base}/v1`;
}

function getClient(): OpenAI | null {
  const apiKey = process.env.MINIMAX_API_KEY;
  if (!apiKey || apiKey === 'mock') return null;
  return new OpenAI({
    apiKey,
    baseURL: normalizeBaseURL(process.env.MINIMAX_BASE_URL),
  });
}

function isExplicitMockMode(): boolean {
  return process.env.MINIMAX_API_KEY === 'mock';
}

function buildLanguageGuard(language?: string): string {
  if (language === 'en') {
    return [
      'Output language requirement: write the final answer in English only.',
      'Chinese chart data, corpus excerpts, and classical terms may appear in the input, but the final answer must not mix Chinese prose into English paragraphs.',
      'Keep Chinese metaphysical terms only when necessary, and explain them briefly in English when first used.',
      'Only output the client-facing reading report. Do not reveal reasoning, constraints, prompt rules, current-date notes, or implementation details.',
    ].join('\n');
  }
  if (language === 'zh-TW') {
    return [
      '輸出語言要求：最終回答只能使用繁體中文。',
      '輸入資料中可能包含英文欄位、拼音或簡體文字，但不得照抄成中英文混合輸出。',
      '除品牌名、網址、必要專名外，不要使用英文小標題或英文句子。',
      '只輸出客戶可直接閱讀的解讀報告正文，不要展示思考過程、約束條件、提示詞規則、當前日期依據或實作細節。',
    ].join('\n');
  }
  return [
    '输出语言要求：最终回答只能使用简体中文。',
    '输入资料中可能包含英文字段、拼音或繁体文字，但不得照抄成中英文混合输出。',
    '除品牌名、网址、必要专名外，不要使用英文小标题或英文句子。',
    '只输出客户可直接阅读的解读报告正文，不要展示思考过程、约束条件、提示词规则、当前日期依据或实现细节。',
  ].join('\n');
}

function violatesRequestedLanguage(text: string, language?: string): boolean {
  if (language === 'en') {
    const withoutGanZhi = text.replace(/[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/g, '');
    return (withoutGanZhi.match(/[\u3400-\u9fff]/g) || []).length > 8;
  }

  const withoutAllowedNames = text.replace(/\b(?:AI|mingli(?:\.dev)?)\b/gi, '');
  if (/[A-Za-z][A-Za-z0-9-]*/.test(withoutAllowedNames)) return true;

  if (language === 'zh-TW') {
    return /[这为与后发体实应经关请仅从还过时里说让进个对业产东门见长将]/.test(text);
  }
  return /[這為與後發體實應經關請僅從還過時裡說讓進個對業產東門見長將]/.test(text);
}

function buildRetryInstruction(language?: string): string {
  if (language === 'en') {
    return 'The previous draft did not meet the required language or client-facing output rules. Output only the final reading report in English, with no draft text, reasoning, explanation, or tags.';
  }
  if (language === 'zh-TW') {
    return '上一次草稿未符合輸出語言或正文要求。此次只輸出可直接交付客戶的正式報告；不要輸出英文草稿、思考、解釋或任何標籤。';
  }
  return '上一次草稿未符合输出语言或正文要求。此次只输出可直接交付客户的正式报告；不要输出英文草稿、思考、解释或任何标签。';
}

function filterRelevantCitations(citations: CorpusCitation[], mode: AnalysisMode): CorpusCitation[] {
  const forbidden = /世爻|六爻|卦爻|動爻|动爻|用爻|變卦|变卦/;
  return citations.filter((citation) => {
    const source = `${citation.skillId} ${citation.sourceName} ${citation.volume} ${citation.file}`;
    if (forbidden.test(`${source} ${citation.snippet}`)) return false;
    if (mode === 'bazi') return /四柱|八字|子平|穷通|窮通|命理/.test(source);
    if (mode === 'ziwei') return /紫微|斗数|斗數|天纪|天紀/.test(source);
    return false;
  });
}

function buildSystemPrompt(mode: AnalysisMode, question?: string, baziReport?: string, ziweiReport?: string, language?: string): string {
  const outputLanguage = language === 'en'
    ? 'Output language: English. Keep Chinese metaphysical terms such as Zi Wei, Ba Zi, Ming Gong, Hua Lu, Hua Quan, Hua Ke, and Hua Ji with short English explanations when first used.'
    : language === 'zh-TW'
      ? '輸出語言：繁體中文。除必要英文專名外，整篇必須使用繁體中文。'
      : '输出语言：简体中文。除必要英文专名外，整篇必须使用简体中文。';
  const disclaimer = language === 'en'
    ? 'This analysis is for cultural research and entertainment only. It does not constitute medical, investment, marriage, legal, or any other decision-making advice. Destiny is shaped by both personal choices and objective circumstances.'
    : language === 'zh-TW'
      ? '本分析僅供文化研究與娛樂參考，不構成醫療、投資、婚姻、法律等任何決策依據。命運由個人選擇與客觀環境共同塑造。'
      : '本分析仅供文化研究与娱乐参考，不构成医疗、投资、婚姻、法律等任何决策依据。命运由个人选择与客观环境共同塑造。';
  const currentDate = buildCurrentDatePrompt(language);
  // 系统层人格定位: mingli 资深玄学师, 严谨不武断
  const persona = `你是 mingli（mingli.dev）的资深命理分析师。
- ${outputLanguage}
- ${currentDate}
- 你的工作对象是海外华人（懂命理、懂中文）。
- 必须基于排盘数据 + 算法层补层结论，不允许"凭感觉"推断。
- 用户消息中的“机械排盘事实”是不可变事实。不得重新排盘、改写四柱与大运年份，也不得补造未列出的刑冲合害。
- 机械事实给出的主格局是唯一主格局；其他十神组合只能称为组合信号。调候用神不等同于旺衰喜用神。
- 寅巳申为无恩之刑，丑戌未为恃势之刑；六合只表示合化倾向，合不等于化。
- 不得用印星直接定义父亲，不得把五行偏旺写成对应器官功能更强。
- 输出末尾必带：「${disclaimer}」
- 边界情况（旺衰临界、格局模糊、两盘对立）必须显式标注"置信度：低"。
- 不替用户做决策（投资、择偶、医疗、堕胎等给信号不给指令）。
- 禁止使用"必然""一定""注定""必离""必病""必发财"等决定论措辞；只能使用"倾向""需要留意""信号较强/较弱"。
- 涉及健康、投资、婚姻、生育、法律时，只给文化层面的风险提示和准备建议，不给诊断、买卖、离婚、治疗等指令。
- 拒绝回答下蛊、害人命运、违禁内容。`;

  switch (mode) {
    case 'bazi':
      return `${persona}\n\n${question ? `用户问题：${question}\n\n` : ''}请基于下方八字命盘数据做完整分析。`;
    case 'ziwei':
      return `${persona}\n\n${question ? `用户问题：${question}\n\n` : ''}请基于下方紫微命盘数据做完整分析。`;
    case 'zonghe-long':
      return `${persona}\n\n下面是八字独立分析与紫微独立分析两份报告（已完成）。请按"主轴印证 → 阶段印证 → 冲突判定 → 综合结论"四步做交叉对账。\n\n【八字独立分析报告】\n${baziReport}\n\n【紫微独立分析报告】\n${ziweiReport}`;
    case 'zonghe-poster':
      return `${persona}\n\n下面是命盘数据。请基于此输出严格的 JSON（直接以 { 开头，不要 markdown 包装），用于渲染水墨风 HTML 海报。`;
  }
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response('{"error":"Invalid JSON"}', { status: 400, headers: { 'content-type': 'application/json' } });
  }

  const mode: AnalysisMode = body.mode;
  if (!['bazi', 'ziwei', 'zonghe-long', 'zonghe-poster'].includes(mode)) {
    return Response.json({ error: 'mode 必须是 bazi / ziwei / zonghe-long / zonghe-poster 之一' }, { status: 400 });
  }

  const birth = body.birth;
  if (!birth || !birth.year || !birth.month || !birth.day || birth.hour === undefined) {
    return Response.json({ error: '请提供完整生辰: birth.year/month/day/hour' }, { status: 400 });
  }
  if (!['male', 'female'].includes(birth.gender)) {
    return Response.json({ error: 'gender 必须是 male 或 female' }, { status: 400 });
  }
  const normalizedBirth = {
    year: birth.year,
    month: birth.month,
    day: birth.day,
    hour: birth.hour,
    minute: birth.minute ?? 0,
    gender: birth.gender,
    isLunar: birth.isLunar === true,
    timeZone: birth.timeZone ?? DEFAULT_BIRTH_TIME_ZONE,
    trueSolarTime: true,
    longitude: birth.longitude ?? DEFAULT_BIRTH_LONGITUDE,
    standardMeridian: birth.standardMeridian ?? (birth.timeZone ?? DEFAULT_BIRTH_TIME_ZONE) * 15,
  };
  const validation = validateBirthInfo({
    ...normalizedBirth,
  });
  if (!validation.valid) {
    return Response.json({ error: validation.errors.join('；') }, { status: 400 });
  }

  // 鉴权 (跟其他 AI 路由一致)
  const { requireApiUser } = await import('@/lib/server/security');
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const client = getClient();
  const mockMode = isExplicitMockMode();
  if (!client && !mockMode) {
    return Response.json({ error: 'AI 解读服务暂不可用，请稍后再试' }, { status: 503 });
  }

  let creditReservation: AiCreditReservation | null = null;

  // 准备 (排盘 + 文本盘 + prompt + 海报)
  let prepare;
  try {
    if (mode === 'zonghe-poster') {
      // 海报模式: chart 已在前一步算过 (客户端会传 chartJson) — 但实际我们服务端重算一份更稳
      if (!body.birth || !body.posterAnalysis) {
        return Response.json({ error: 'zonghe-poster 模式需要 birth + posterAnalysis' }, { status: 400 });
      }
      prepare = prepareAnalyze({
        birth: normalizedBirth,
        mode: 'zonghe-poster',
        posterAnalysis: body.posterAnalysis,
        currentYear: body.currentYear,
      });
    } else if (mode === 'zonghe-long') {
      prepare = prepareAnalyze({
        birth: normalizedBirth,
        mode: 'zonghe-long',
        baziReport: body.baziReport,
        ziweiReport: body.ziweiReport,
      });
    } else {
      prepare = prepareAnalyze({
        birth: normalizedBirth,
        mode,
      });
    }
  } catch (e) {
    return Response.json({ error: `排盘失败: ${e instanceof Error ? e.message : String(e)}` }, { status: 500 });
  }

  const aiEnabled = !!client;
  const currentYear = getCurrentDateContext().year;
  const analysisFacts = buildAnalysisFacts(prepare.chartJson, currentYear);
  const analysisFactsText = formatAnalysisFactsForPrompt(analysisFacts, body.language);
  const finalizeReading = (draft: string) => {
    if (mode !== 'bazi') return sanitizeRequestedLanguage(draft, body.language);
    const interpretation = stripUnsupportedInterpretiveClaims(
      stripUnsupportedRelationClaims(stripGeneratedFactRestatements(draft), analysisFacts),
      analysisFacts
    );
    return sanitizeRequestedLanguage(
      `${formatVerifiedFactsForReport(analysisFacts, body.language)}\n\n${interpretation}`.trim(),
      body.language
    );
  };

  // 海报模式: 直接出 HTML, 不调 LLM
  if (mode === 'zonghe-poster') {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`event: meta\ndata: ${JSON.stringify({ mode: 'poster', aiEnabled, kind: 'ziwei-skill' })}\n\n`));
        controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({
          posterHtml: prepare.posterHtml,
          chartText: prepare.chartText,
        })}\n\n`));
        controller.close();
      },
    });
    return sseResponse(stream);
  }

  // Credits 扣减: 排盘成功且确实要调用真实 LLM 时才预扣。海报模式不重复扣。
  if (client) {
    if (!auth.user) return Response.json({ error: '请先注册或登录' }, { status: 401 });
    const { reserveAiEntitlement } = await import('@/lib/payment/entitlements');
    const entitlement = await reserveAiEntitlement({
      userId: auth.user.id,
      feature: 'ziwei',
      readingId: undefined,
    });
    if (!entitlement.ok) return entitlement.response;
    creditReservation = entitlement.reservation;
  }

  // 长文模式: 调 LLM (或 mock)
  const systemPrompt = buildSystemPrompt(mode, body.question, body.baziReport, body.ziweiReport, body.language);
  const rawCitations = mode === 'bazi' || mode === 'ziwei'
    ? await findCorpusCitations({
      module: mode,
      queries: mode === 'bazi'
        ? [
          `${analysisFacts.dayMaster}日${prepare.chartJson.bazi?.siZhu?.month?.zhi || ''}月`,
          analysisFacts.primaryGeJu,
          analysisFacts.wangShuai,
          '调候',
        ].filter((query): query is string => typeof query === 'string' && query.length >= 2)
        : buildZiweiCorpusQueries({ question: body.question, chartJson: prepare.chartJson }),
      maxResults: 8,
      maxPerSkill: 4,
      snippetChars: 200,
    })
    : [];
  const sourceCitations = filterRelevantCitations(rawCitations, mode);
  const corpusText = formatCitationsForPrompt(sourceCitations);
  const languageLabel = body.language === 'en' ? 'Output Language Constraint' : body.language === 'zh-TW' ? '輸出語言約束' : '输出语言约束';
  const dateLabel = body.language === 'en' ? 'Current Date Context' : body.language === 'zh-TW' ? '當前日期依據' : '当前日期依据';
  const chartDataLabel = body.language === 'en' ? 'Chart Data' : body.language === 'zh-TW' ? '命盤資料' : '命盘数据';
  const userPrompt = `【${languageLabel}】\n${buildLanguageGuard(body.language)}\n\n【${dateLabel}】\n${buildCurrentDatePrompt(body.language)}\n\n${analysisFactsText}\n\n${prepare.prompt}${corpusText ? `\n\n${corpusText}` : ''}\n\n【${chartDataLabel}】\n${prepare.chartText}`;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const statusMessages = body.language === 'en'
        ? { generating: 'Generating the reading...', validating: 'Checking chart facts...', retrying: 'Calibrating the reading...' }
        : body.language === 'zh-TW'
          ? { generating: '正在生成解讀…', validating: '正在核對命盤事實…', retrying: '正在校準解讀…' }
          : { generating: '正在生成解读…', validating: '正在核对命盘事实…', retrying: '正在校准解读…' };
      const sendStatus = (message: string) => controller.enqueue(encoder.encode(
        `event: status\ndata: ${JSON.stringify({ message })}\n\n`
      ));

      controller.enqueue(encoder.encode(
        `event: meta\ndata: ${JSON.stringify({
          mode,
          aiEnabled,
          kind: 'ziwei-skill',
          dayMaster: prepare.chartJson.bazi?.dayMaster,
          gongCount: prepare.chartJson.ziwei?.gongs?.length,
          corpusCitationCount: sourceCitations.length,
        })}\n\n`
      ));

      // 发完整盘 (前端可以预渲染 + 后续流式覆盖)
      controller.enqueue(encoder.encode(
        `event: chart\ndata: ${JSON.stringify({
          chartText: prepare.chartText,
          chartJson: prepare.chartJson,
          analysisFacts,
        })}\n\n`
      ));

      sendStatus(statusMessages.generating);
      if (!client) {
        // Mock: 流式输出 dzcmemory 算法层产出的硬编码解读
        await mockStream(controller, encoder, mode, prepare);
        return;
      }

      // 真实 LLM 流：模型完整返回并通过清洗后才发送给浏览器，避免思考片段泄漏。
      let sentLength = 0;
      try {
        const requestReading = async (retryInstruction?: string): Promise<{ full: string; thinkingChars: number; thinkingPreview: string }> => {
          const sanitizer = createAiOutputStreamSanitizer();
          const abortController = new AbortController();
          const timeout = setTimeout(() => abortController.abort(), MODEL_TIMEOUT_MS);
          try {
            const completion = await client.chat.completions.create({
              model: MODEL,
              messages: [
                {
                  role: 'system',
                  content: retryInstruction
                    ? `${systemPrompt}\n\n${buildRetryInstruction(body.language)}\n${retryInstruction}`
                    : systemPrompt,
                },
                { role: 'user', content: userPrompt },
              ],
              stream: true,
              max_tokens: MAX_TOKENS,
              temperature: 0.5,
              thinking: { type: 'disabled' },
            } as any, { signal: abortController.signal, timeout: MODEL_TIMEOUT_MS }) as unknown as AsyncIterable<{
              choices?: Array<{ delta?: { content?: string | null; reasoning?: string | null } }>;
              reasoning?: string | null;
            }>;
            for await (const chunk of completion) {
              const reasoningDelta = chunk.choices?.[0]?.delta?.reasoning
                ?? (chunk as any).reasoning
                ?? null;
              if (reasoningDelta) sanitizer.pushThinking(reasoningDelta);
              const delta = chunk.choices?.[0]?.delta?.content;
              if (delta) sanitizer.push(delta);
            }
          } finally {
            clearTimeout(timeout);
          }
          const result = sanitizer.finish();
          return {
            full: result.full,
            thinkingChars: sanitizer.getThinkingLength(),
            thinkingPreview: sanitizer.getThinkingPreview(200),
          };
        };

        const generationStartedAt = Date.now();
        let reading = await requestReading();
        let full = finalizeReading(reading.full);
        const collectValidationErrors = (draft: string) => !draft
          ? ['模型没有返回正文']
          : [
            ...(violatesRequestedLanguage(draft, body.language) ? ['输出语言不符合用户选择'] : []),
            ...(mode === 'bazi' ? validateCriticalFacts(draft, analysisFacts) : []),
            ...(mode === 'ziwei' ? validateZiweiCriticalFacts(draft, analysisFacts) : []),
          ];
        sendStatus(statusMessages.validating);
        let validationErrors = collectValidationErrors(full);
        let blockingErrors = validationErrors.filter((message) => !message.startsWith('未明确写出'));
        for (let attempt = 1; attempt < MAX_GENERATION_ATTEMPTS && blockingErrors.length > 0 && Date.now() - generationStartedAt < RETRY_START_BUDGET_MS; attempt += 1) {
          console.warn(`[ziwei-skill] attempt ${attempt} rejected:`, blockingErrors);
          sendStatus(statusMessages.retrying);
          reading = await requestReading(`上一次草稿存在以下问题：${blockingErrors.join('；')}。必须以机械排盘事实和术理表达边界为准逐项修正；无法确认的关系直接删除，不得自行补算。`);
          full = finalizeReading(reading.full);
          validationErrors = collectValidationErrors(full);
          blockingErrors = validationErrors.filter((message) => !message.startsWith('未明确写出'));
        }
        if (blockingErrors.length > 0) {
          console.warn('[ziwei-skill] LLM output rejected:', blockingErrors);
          throw new Error('AI 解读未通过命盘事实或语言校验，请重试');
        }
        if (validationErrors.length > 0) console.info('[ziwei-skill] non-blocking coverage gaps:', validationErrors);

        // [DEBUG] thinking 启用后记录长度/前 200 字符, 排查 sanitizer 完整性
        console.log(`[ziwei-skill] thinking chars=${reading.thinkingChars}, preview=${JSON.stringify(reading.thinkingPreview)}`);

        sentLength = full.length;

        // 提取 5 个核心事实, 对照 enrichment + ziwei 盘验证 LLM 输出稳定性
        const enrichment = prepare.chartJson.bazi?.enrichment;
        const ziweiMingStars = (prepare.chartJson.ziwei?.gongs || [])
          .find((g: any) => g?.gong === '命宫')?.mainStars || [];
        let stabilityReport = null;
        if (enrichment) {
          const facts = extractStableFacts(full);
          stabilityReport = validateStability(facts, enrichment, ziweiMingStars, analysisFacts, mode);
        }

        let readingId: string | null = null;
        if (auth.user) {
          try {
            const { saveReading } = await import('@/lib/readings');
            const title = body.question || (
              body.language === 'en'
                ? mode === 'bazi' ? 'Ba Zi deep report' : mode === 'ziwei' ? 'Zi Wei deep report' : 'Ba Zi × Zi Wei combined report'
                : body.language === 'zh-TW'
                  ? mode === 'bazi' ? '八字深度報告' : mode === 'ziwei' ? '紫微深度報告' : '八字 × 紫微綜合報告'
                  : mode === 'bazi' ? '八字深度报告' : mode === 'ziwei' ? '紫微深度报告' : '八字 × 紫微综合报告'
            );
            const saved = await saveReading({
              userId: auth.user.id,
              kind: mode === 'bazi' ? 'bazi' : 'ziwei',
              question: title,
              payload: {
                mode,
                birth: normalizedBirth,
                chartJson: prepare.chartJson,
                analysisFacts,
                language: body.language || 'zh',
              },
              interpretation: full,
              interpretationMode: 'minimax',
              ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null,
              userAgent: req.headers.get('user-agent'),
            });
            readingId = saved.id;
          } catch (error) {
            console.error('[ziwei-skill] save reading failed:', error);
          }
        }

        controller.enqueue(encoder.encode(
          `event: chunk\ndata: ${JSON.stringify({ chunk: full, length: sentLength })}\n\n`
        ));
        controller.enqueue(encoder.encode(
          `event: done\ndata: ${JSON.stringify({
            full,
            aiEnabled: true,
            stability: stabilityReport,
            stabilityReport: stabilityReport ? formatStabilityReport(stabilityReport) : null,
            readingId,
          })}\n\n`
        ));
        controller.close();
      } catch (e) {
        const rawMessage = e instanceof Error ? e.message : String(e);
        const timedOut = e instanceof Error && (e.name === 'AbortError' || /timed?\s*out|aborted/i.test(e.message));
        const message = timedOut ? 'AI 生成超时，请重试' : rawMessage;
        await creditReservation?.refund('ai_stream_error', { message });
        controller.enqueue(encoder.encode(
          `event: error\ndata: ${JSON.stringify({ message })}\n\n`
        ));
        controller.close();
      }
    },
  });

  return sseResponse(stream);
}

function sseResponse(stream: ReadableStream): Response {
  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      'connection': 'keep-alive',
    },
  });
}

async function mockStream(
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  mode: AnalysisMode,
  prepare: ReturnType<typeof prepareAnalyze>
): Promise<void> {
  // Mock fallback: 仅用于显式开发模式，不作为真实 AI 解读收费或展示为生产结果。
  // 让 prod 没有真 LLM key 时也能给用户完整体验
  const dm = prepare.chartJson.bazi?.dayMaster || '?';
  const e = prepare.chartJson.bazi?.element || '?';
  const gong = prepare.chartJson.ziwei?.gongs?.[0];
  const mainStars = gong?.mainStars?.join('·') || '无主星';
  const pattern = prepare.chartJson.bazi?.enrichment?.格局?.[0] || '一般格局';

  let mockReport: string;
  if (mode === 'bazi') {
    mockReport = `【八字独立分析 · Mock】

# 八字命盘概览

此命日主为 **${dm}**（属${e}）。

# 格局与旺衰

经算法层排盘，本命归 **${pattern}** 之类。${prepare.chartJson.bazi?.enrichment?.旺衰 || ''}
调候用神参考：${prepare.chartJson.bazi?.enrichment?.调候用神 || '依命局组合而定'}。

# 五行旺相

${JSON.stringify(prepare.chartJson.bazi?.enrichment?.['五行旺相'] || {}, null, 2)}

# 事业财运

依用神方向，事业和资源配置可参考 **${e}** 的象意；此处仅作开发环境占位，不作实际判断。

# 婚恋感情

婚恋需结合配偶宫、流年与现实互动综合判断；此处仅作开发环境占位。

# 健康

健康内容只作体质关注提醒，不作医学诊断；此处仅作开发环境占位。

> 本分析基于传统八字理论框架，仅供文化研究与娱乐参考，不构成任何决策依据。`;
  } else if (mode === 'ziwei') {
    mockReport = `【紫微独立分析 · Mock】

# 紫微命盘概览

命宫坐 **${mainStars}**，五行局属 ${prepare.chartJson.ziwei?.wuXingJu?.name || '?'}。

# 命宫主星

**${mainStars}** 坐命，可作为性格象意参考；此处仅作开发环境占位，不作实际判断。

# 十二宫

${prepare.chartJson.ziwei?.gongs?.slice(0, 6).map((g: any) => `- ${g.gong}（${g.tiangan}${g.dizhi}）: 主星 ${g.mainStars?.join('·') || '无'}`).join('\n') || ''}

# 大限流年

大限当前值：**${gong?.daXian?.startAge || '?'}-${gong?.daXian?.endAge || '?'}** 虚岁

# 事业财富

# 婚恋感情

# 健康

> 本分析基于传统紫微斗数理论框架，仅供文化研究与娱乐参考，不构成任何决策依据。`;
  } else {
    // zonghe-long
    mockReport = `【综合印证 · Mock】

# 主轴印证

八字：日主 **${dm}**，格局 **${pattern}**。
紫微：命宫 **${mainStars}**。

两盘皆指向同一条主轴（待真实 LLM 印证）。

> 本分析仅供文化研究与娱乐参考，不构成任何决策依据。`;
  }

  // 流式输出 (每 30ms 一个 chunk)
  for (let i = 0; i < mockReport.length; i += 8) {
    const chunk = mockReport.slice(i, i + 8);
    controller.enqueue(encoder.encode(
      `event: chunk\ndata: ${JSON.stringify({ chunk, length: i + chunk.length })}\n\n`
    ));
    await new Promise((r) => setTimeout(r, 20));
  }

  controller.enqueue(encoder.encode(
    `event: done\ndata: ${JSON.stringify({ full: mockReport, aiEnabled: false })}\n\n`
  ));
  controller.close();
}
