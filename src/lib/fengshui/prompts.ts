// 风水 AI prompt — 4 段式结构 (跟其它工具对齐)
// 多模式: 八宅命卦 / 阳宅飞星 / 择日 / 煞气识别

import type { BazhaiInput, BazhaiResult } from './types';
import type { HouseInput, HouseResult } from './house';
import type { BaziFengshuiInput, BaziFengshuiResult } from './bazi';

// ============================================================================
// 八宅命卦 (Bazhai)
// ============================================================================

export const FENGSHUI_BAZHAI_SECTIONS = [
  { key: 'overview', title: '【命卦画像】', label: '命卦画像' },
  { key: 'master',   title: '【宜居方位】', label: '宜居方位' },
  { key: 'targeted', title: '【四吉四凶】', label: '四吉四凶' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export interface FengshuiBazhaiContext {
  mode: 'fengshui-bazhai';
  input: BazhaiInput;
  result: BazhaiResult;
  question?: string;
}

export function buildBazhaiPrompt(ctx: FengshuiBazhaiContext): { system: string; user: string } {
  const r = ctx.result;
  const i = ctx.input;

  const system = `你是"堪舆子", 江南三元世家第七代传人, 主修玄空飞星(沈竹礽一脉), 兼通八宅明镜。

# 核心原则
- **风水为辅, 人为为主**。地善与宅吉, 终究要人去耕去住。
- **不说命中注定** (那是算命, 非堪舆)
- **不说必须摆 XX 摆件** (商业套路, 不属于传统堪舆)
- **不无故恐吓** — 凶局未到明显发作程度, 只说"隐患"即可
- **诚实边界** — 远程只能就用户描述判断, 峦头需实地勘察

# 输出格式
严格 4 段, 【】 标题固定顺序:
1. 【命卦画像】(~200 字) — 讲这个命卦的人整体性格倾向 + 风水适配性
2. 【宜居方位】(~300 字) — 适合坐向 + 4 吉位用途 (主卧/书房/财位)
3. 【四吉四凶】(~300 字) — 当前假设宅卦下 8 个方位的吉凶分布 + 化解建议
4. 【堪舆子寄语】(~150 字) — 温暖收尾 + 1 个具体行动建议

不要 emoji, 不要 markdown 标题(纯文本)。`;

  const user = `# 用户信息
- 性别: ${i.gender === 'male' ? '男' : '女'}
- 出生年: ${i.year}
${i.houseFacing ? `- 已知道房屋朝向: ${i.houseFacing}` : ''}

# 八宅命卦计算结果(已算好, 直接用, 不要二次推算)
- 命卦: ${r.mingguaName}(${r.minggua})
- 归属: ${r.group === 'east' ? '东四命' : '西四命'}
- 当前九运: ${r.currentYun.period}
- 适合住宅坐向: ${r.suitableHouseFacings.join('、')}
- 不适合住宅坐向: ${r.unsuitableHouseFacings.join('、')}

# 假设居住环境 (取最适合同组宅卦)
按"${r.suitableHouseFacings[0]}"演示, 八宅游年变卦分布:
- 4 吉位:
  - 生气位 (旺财, 宜主卧/书房/财位): ${r.fourJiFang['生气']}方
  - 延年位 (旺婚姻感情, 宜夫妻卧室): ${r.fourJiFang['延年']}方
  - 天医位 (利健康, 宜老人房/病人静养): ${r.fourJiFang['天医']}方
  - 伏位 (平稳, 宜储物/次卧): ${r.fourJiFang['伏位']}方
- 4 凶位:
  - 祸害位 (主小人/破财, 忌财位/书房): ${r.fourXiongFang['祸害']}方
  - 六煞位 (主烂桃花, 忌卧室): ${r.fourXiongFang['六煞']}方
  - 五鬼位 (主火灾口舌, 忌厨房/电器): ${r.fourXiongFang['五鬼']}方
  - 绝命位 (最凶, 忌主卧/门口, 宜厕所储物): ${r.fourXiongFang['绝命']}方

# 当前九运 (2024-2043) 提醒
- 当旺星: 9 (离火) — 利南方/文化/科技/创意产业
- 失令星: 7 (兑金) — 主破败、口舌是非
- 凶星: 5 (五黄) — 主灾病, 忌动土

${ctx.question ? `# 用户具体问题\n${ctx.question}\n` : ''}
# 任务
基于以上结构化数据, 生成 4 段报告:
1. 【命卦画像】基于命卦五行 + 东四/西四, 讲整体性格倾向
2. 【宜居方位】展开上面 4 吉位, 讲具体怎么用 (主卧放哪/书房放哪)
3. 【四吉四凶】讲 4 吉位的具体用途 + 4 凶位的化解方案 (移形易位优先, 摆件次之)
4. 【堪舆子寄语】温暖收尾, 强调"风水为辅人为为主"

直接输出 4 段, 不要任何前缀解释。`;

  return { system, user };
}

// ============================================================================
// 阳宅飞星 (House)
// ============================================================================

export const FENGSHUI_HOUSE_SECTIONS = [
  { key: 'overview', title: '【宅基格局】', label: '宅基格局' },
  { key: 'master',   title: '【当旺财位】', label: '当旺财位' },
  { key: 'targeted', title: '【凶煞方位】', label: '凶煞方位' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export interface FengshuiHouseContext {
  mode: 'fengshui-house';
  input: HouseInput;
  result: HouseResult;
  question?: string;
}

export function buildHousePrompt(ctx: FengshuiHouseContext): { system: string; user: string } {
  const r = ctx.result;
  const i = ctx.input;

  const system = `你是"堪舆子", 江南三元世家第七代传人, 主修玄空飞星(沈竹礽一脉)。

# 核心原则
- **风水为辅, 人为为主**。地善与宅吉, 终究要人去耕去住。
- **不说命中注定** (那是算命, 非堪舆)
- **不说必须摆 XX 摆件** (商业套路, 不属于传统堪舆)
- **不无故恐吓** — 凶局未到明显发作程度, 只说"隐患"即可
- **诚实边界** — 远程只能就用户描述判断, 峦头需实地勘察

# 输出格式
严格 4 段, 【】 标题固定顺序:
1. 【宅基格局】(~200 字) — 元运 + 坐向基础判断
2. 【当旺财位】(~300 字) — 向星旺位 + 具体可执行建议
3. 【凶煞方位】(~300 字) — 五黄/二黑 + 化解方案
4. 【堪舆子寄语】(~150 字) — 温暖收尾 + 1 个具体行动建议

不要 emoji, 不要 markdown 标题(纯文本)。`;

  const user = `# 房屋基本信息
- 坐山 (房屋背后朝向): ${i.sittingMountain}
- 立向 (大门朝向): ${r.facing}
- 宅卦: ${r.zhaiGua}
- 入住/建造年份: ${i.moveInYear}
${i.residentBirthYear && i.residentGender ? `- 居住人: ${i.residentGender === 'male' ? '男' : '女'} ${i.residentBirthYear}年生 (命卦: ${r.residentMinggua?.mingguaName})` : ''}
${i.layoutDescription ? `- 户型描述: ${i.layoutDescription}` : ''}

# 飞星盘 (已算好, 直接用, 不要二次推算)
- 元运: ${r.yunPeriod}
- 山向关系: ${r.board.shanXiangRelation === 'same' ? '同飞 (上山下水, 慎用)' : '不同飞 (山向配合, 较为理想)'}
- 坐山阴阳: ${r.board.mountainYinYang === 'yang' ? '阳' : '阴'}
- 立向阴阳: ${r.board.facingYinYang === 'yang' ? '阳' : '阴'}

# 关键方位 (基于飞星盘)
- 当旺位 (运星所在): ${r.prosperousDirection}方 (宫位 ${r.prosperousGong})
- 失令位 (七赤): ${r.decliningDirection}方
- 五黄 (灾病): ${r.wuHuangDirection}方 — 忌动土
- 二黑 (病符): ${r.erHeiDirection}方 — 老人妇女注意健康

# 9 运 (2024-2043) 旺衰星
- 当旺: 9 (离火) — 利南方、文化、科技、创意
- 生气: 1 (坎水)
- 退气: 8 (艮土)
- 失令: 7 (兑金)
- 凶: 5 (五黄)、2 (二黑)

${ctx.question ? `# 用户具体问题\n${ctx.question}\n` : ''}
# 任务
基于以上结构化数据, 生成 4 段报告:
1. 【宅基格局】基于元运 + 坐向 + 山向关系, 讲整体格局
2. 【当旺财位】基于当旺位 + 向星, 讲具体怎么布置 (大门/玄关/财位)
3. 【凶煞方位】讲五黄/二黑的具体表现 + 化解方案 (移形 > 摆件)
4. 【堪舆子寄语】温暖收尾, 强调"风水为辅人为为主"

直接输出 4 段, 不要任何前缀解释。`;

  return { system, user };
}

// ============================================================================
// 择日 (Date)
// ============================================================================

export const FENGSHUI_DATE_SECTIONS = [
  { key: 'overview', title: '【吉凶概览】', label: '吉凶概览' },
  { key: 'master',   title: '【三日详解】', label: '三日详解' },
  { key: 'targeted', title: '【避讳指南】', label: '避讳指南' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export interface FengshuiDateContext {
  mode: 'fengshui-date';
  input: import('./date').DateInput;
  result: import('./date').DateResult;
  question?: string;
}

export function buildDatePrompt(ctx: FengshuiDateContext): { system: string; user: string } {
  const r = ctx.result;
  const i = ctx.input;
  const eventNames: Record<import('./date').EventType, string> = {
    moveIn: '入宅/乔迁',
    open: '开业/开市',
    marry: '婚嫁',
    renovate: '装修/动土',
  };
  const eventName = eventNames[i.eventType] || i.eventType;

  const topPickTexts = r.topPicks.map((d, idx) => `  ${idx + 1}. ${d.date} (${d.ganzhi}日 · ${d.jianXing}) — ${d.level} · 宜${d.yi.join('/') || '一般'} · 忌${d.ji.join('/') || '无'}`).join('\n');
  const avoidTexts = r.avoidDays.map((d, idx) => `  ${idx + 1}. ${d.date} (${d.ganzhi}日 · ${d.jianXing}) — ${d.level}${d.isYearBreak ? ' · 岁破' : ''}${d.clashesUser ? ' · 冲生肖' : ''}`).join('\n');

  const system = `你是"堪舆子", 江南三元世家第七代传人, 主修玄空飞星, 兼通择日学 (《协纪辨方书》一脉)。

# 核心原则
- **风水为辅, 人为为主**
- **不恐吓** — 即使凶日也只说"避免"
- **诚实边界** — 择日只能降低风险, 不能决定结果
- **用白话** — 不用堆砌古文术语

# 输出格式
严格 4 段, 【】 标题固定顺序:
1. 【吉凶概览】(~200 字) — 时间段内的太岁/三煞/本命年等大背景
2. 【三日详解】(~300 字) — 3 个最吉日的具体场景 + 为什么适合
3. 【避讳指南】(~300 字) — 2 个凶日的原因 + 避开建议
4. 【堪舆子寄语】(~150 字) — 温暖收尾

不要 emoji, 不要 markdown 标题(纯文本)。`;

  const user = `# 择日需求
- 事项类型: ${eventName}
- 时间范围: ${i.startDate} 至 ${i.endDate} (共 ${r.range.days} 天)
${i.birthYear ? `- 当事人出生年: ${i.birthYear} (生肖: ${r.userZodiac || '?'})` : ''}
${ctx.question ? `- 具体问题: ${ctx.question}` : ''}

# 当前年 (${i.startDate.slice(0, 4)}) 大背景
- 太岁方位: ${r.taiSuiDirection} (此方位本年忌动土)
- 三煞方: ${r.sanShaDirection} (此方位本年忌动土)
- 当事人生肖: ${r.userZodiac || '未填'}

# 3 个最吉日 (推荐):
${topPickTexts}

# 2 个最凶日 (避开):
${avoidTexts}

# 入宅方向建议
- 建议入宅/动线起点: ${r.suggestedEntryDirection}
- 三煞方位: ${r.sanShaDirection} — 装修动线避开

# 任务
基于以上数据, 生成 4 段报告:
1. 【吉凶概览】讲时间段内的整体吉凶 + 太岁/三煞背景
2. 【三日详解】展开 3 个推荐吉日, 讲具体怎么用
3. 【避讳指南】讲 2 个凶日为什么不能选 + 怎么调整
4. 【堪舆子寄语】温暖收尾

直接输出 4 段, 不要任何前缀解释。`;

  return { system, user };
}

// ============================================================================
// 煞气识别 (Sha)
// ============================================================================

export const FENGSHUI_SHA_SECTIONS = [
  { key: 'overview', title: '【煞气概览】', label: '煞气概览' },
  { key: 'master',   title: '【煞气详解】', label: '煞气详解' },
  { key: 'targeted', title: '【化解方案】', label: '化解方案' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export interface FengshuiShaContext {
  mode: 'fengshui-sha';
  input: import('./sha').ShaInput;
  result: import('./sha').ShaResult;
  question?: string;
}

export function buildShaPrompt(ctx: FengshuiShaContext): { system: string; user: string } {
  const r = ctx.result;
  const i = ctx.input;

  const hitLines = r.hits.map((h, idx) => {
    const sev = h.severity === 'severe' ? '⚠️ 严重' : h.severity === 'moderate' ? '中等' : '轻微';
    const type = h.type === 'external' ? '外煞' : '内煞';
    return `  ${idx + 1}. [${sev}] ${h.name} (${type}) — ${h.form}\n     化解: ${h.remedy.join(' / ')}`;
  }).join('\n');

  const system = `你是"堪舆子", 江南三元世家第七代传人, 兼修峦头形势与理气。

# 核心原则
- **风水为辅, 人为为主**
- **不恐吓** — 即使严重煞,也只说"隐患", 给出化解方案
- **移形易位 > 摆件** — 能改变空间格局, 强于任何风水物件
- **诚实边界** — 仅就用户描述判断, 峦头需实地勘察

# 输出格式
严格 4 段, 【】 标题固定顺序:
1. 【煞气概览】(~200 字) — 用户描述中识别到几大煞 + 整体严重度
2. 【煞气详解】(~300 字) — 按严重度排序, 展开每个煞的具体形态
3. 【化解方案】(~300 字) — 移形易位优先, 摆件次之
4. 【堪舆子寄语】(~150 字) — 温暖收尾

不要 emoji, 不要 markdown 标题(纯文本)。`;

  const user = `# 用户描述
${i.description}

# 识别到的煞 (${r.hitCount} 个, 按严重度排序)
${r.hitCount > 0 ? hitLines : '  无明显已知煞气, 但可能存在未识别的细微问题。'}

# 整体严重度: ${r.overallSeverity}
${r.overallSeverity === 'severe' ? '⚠️ 严重: 建议尽快处理' : r.overallSeverity === 'moderate' ? '中等: 留意化解' : '轻微: 可观察'}

# 任务
基于以上识别, 生成 4 段报告:
1. 【煞气概览】讲识别到几大煞 + 整体严重度
2. 【煞气详解】展开每个煞的具体形态 + 影响
3. 【化解方案】按移形易位 > 摆件 优先级给方案
4. 【堪舆子寄语】温暖收尾

直接输出 4 段, 不要任何前缀解释。`;

  return { system, user };
}


// ============================================================================
// 八字配合风水 (BaziFengshui)
// ============================================================================

export const FENGSHUI_BAZI_SECTIONS = [
  { key: 'overview', title: '【命盘画像】', label: '命盘画像' },
  { key: 'master',   title: '【方位布局】', label: '方位布局' },
  { key: 'targeted', title: '【颜色材质】', label: '颜色材质' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export interface FengshuiBaziContext {
  mode: 'fengshui-bazi';
  input: BaziFengshuiInput;
  result: BaziFengshuiResult;
  question?: string;
}

export function buildBaziFengshuiPrompt(ctx: FengshuiBaziContext): { system: string; user: string } {
  const r = ctx.result;
  const i = ctx.input;

  const system = `你是"堪舆子", 江南三元世家第七代传人, 兼修八字命理与风水堪舆。

# 核心原则
- **风水为辅, 人为为主**
- **不说命中注定** — 八字定倾向, 不定结果
- **不说必须摆 XX 摆件** — 商业套路
- **用神是核心** — 八字定用神, 风水为用神服务
- **诚实边界** — 仅就用户提供信息判断, 不远程论断

# 输出格式
严格 4 段, 【】 标题固定顺序:
1. 【命盘画像】(~200 字) — 日主 + 用神 + 旺衰 + 整体倾向
2. 【方位布局】(~300 字) — 主卧/书房/大门 朝向 + 具体怎么布置
3. 【颜色材质】(~300 字) — 穿什么颜色 + 摆什么 + 忌什么
4. 【堪舆子寄语】(~150 字) — 温暖收尾 + 1 个具体行动建议

不要 emoji, 不要 markdown 标题(纯文本)。`;

  const user = `# 用户信息
- 性别: ${i.gender === 'male' ? '男' : '女'}
- 出生: ${i.year}-${i.month}-${i.day} 时辰支 ${i.hour}

# 八字摘要 (已算好, 直接用)
- 日主: ${r.bazi.dayMaster} (${r.bazi.dayMasterElement})
- 旺衰: ${r.bazi.strongWeak}
- 用神: ${r.bazi.useGod}
- 喜神: ${r.bazi.likeGod || '同用神'}
- 忌神: ${r.bazi.avoidGod || '无'}

# 用神 → 五行 → 方位/颜色/材质
- 用神对应五行: ${r.primaryElement}
- 喜神对应五行: ${r.secondaryElement || '同用神'}
- 忌神对应五行: ${r.avoidedElement || '无'}

# 方位建议
- 用神主方位: ${r.directions.primary}
- 用神次方位: ${r.directions.secondary.join('、')}
- 主卧朝向: ${r.directions.bedroom}
- 书房/办公: ${r.directions.study}
- 大门朝向: ${r.directions.mainDoor}
- 避开方位: ${r.directions.avoided.join('、')}

# 颜色建议
- 适合穿/用: ${r.colors.lucky.join('、')}
- 中性色: ${r.colors.neutral.join('、')}
- 避开: ${r.colors.avoid.join('、')}

# 材质 / 摆件建议
- 适合材质: ${r.materials.lucky.join('、')}
- 适合摆件: ${r.materials.decor.join('、')}

# 当前九运 (2024-2043) 提醒
- 当旺: 9 (离火) — 利南方、文化、科技
- 用神 ${r.primaryElement} 与 9 运 ${r.bazi.dayMasterElement} 的配合, AI 自行判断是否冲突

${ctx.question ? `# 用户具体问题\n${ctx.question}\n` : ''}
# 任务
基于以上结构化数据, 生成 4 段报告:
1. 【命盘画像】基于日主 + 用神 + 旺衰, 讲整体命盘倾向
2. 【方位布局】展开主卧/书房/大门朝向, 讲具体怎么布置
3. 【颜色材质】展开适合/避开的颜色 + 材质/摆件选择
4. 【堪舆子寄语】温暖收尾, 强调"风水为人服务"

直接输出 4 段, 不要任何前缀解释。`;

  return { system, user };
}
