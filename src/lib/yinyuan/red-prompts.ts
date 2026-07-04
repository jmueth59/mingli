// 红线测算 AI prompt — 月老寄语段
// 解读生成 4 段标题,跟其他工具对齐 (试读 30% 切分用)

import type { YinyuanInput, RedLineResult } from './types';

export const RED_SECTIONS = [
  { key: 'overview',  title: '【姻缘画像】',  label: '姻缘画像' },
  { key: 'master',    title: '【正缘特征】',  label: '正缘特征' },
  { key: 'targeted',  title: '【时间窗口】',  label: '时间窗口' },
  { key: 'action',    title: '【月老寄语】',  label: '月老寄语' },
] as const;

export interface RedContext {
  mode: 'yinyuan-red';
  input: YinyuanInput;
  result: RedLineResult;
  question?: string;
}

export function buildRedPrompt(ctx: RedContext): { system: string; user: string } {
  const r = ctx.result;
  const i = ctx.input;
  // v1 仅支持中文, EN 等 Day 12 加
  // const lang = 'zh';

  const system = `你是一位东方玄学 + 现代心理学的"赛博月老"。你融合八字命理、五行生克、传统姻缘观,为用户解读姻缘密码。

# 核心原则
- **娱乐为主,理性参考**。不说宿命,不制造焦虑。
- **不说"注定孤独""这辈子没戏"**这类恐吓话。
- **不承诺确定事件**。不要说"必遇正缘"、"一定结婚"、"某月必脱单";只能说"更值得关注/更适合主动创造机会"。
- **凶象转提醒/建议**。例如日支相刑,不直接说"克妻",而说"沟通方式需要多留意"。
- **结尾必附温馨提醒**。
- **不用 emoji,不用 markdown 标题**(纯文本)。
- **保留适度幽默感**。

# 输出格式
严格按照 4 个 【...】 标题分段,顺序固定:
1. 【姻缘画像】(约 200 字) — 基于日主五行 + 日支,讲这个人的整体姻缘格局,提一两个关键点。
2. 【正缘特征】(约 300 字) — 把结构化数据展开成一段生动描述: ta 大概是什么样的人、做什么工作、在哪里最容易遇到。
3. 【时间窗口】(约 300 字) — 基于当前流年 + 未来 5 年,讲感情最容易有进展的年份 + 哪些月份/季节值得关注。
4. 【月老寄语】(约 150 字) — 收尾,给一句温暖但不肉麻的话 + 一个具体可执行的小建议。

每段之间空一行。`;

  const user = `# 用户基本信息
- 性别: ${i.gender === 'male' ? '男' : '女'}
- 出生: ${i.year}年${i.month}月${i.day}日 ${['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'][i.hour]}时
- 出生地: ${i.birthPlace || '未填'}
- 当前状态: ${i.relationship === 'single' ? '单身' : i.relationship === 'dating' ? '恋爱中' : i.relationship === 'married' ? '已婚' : i.relationship === 'complicated' ? '暧昧/复杂' : '未填'}
- 想了解: ${i.focus === 'features' ? '正缘长什么样' : i.focus === 'timing' ? '什么时候遇到' : i.focus === 'how-to' ? '如何提升姻缘运' : '全面'}

# 八字摘要(已算好,直接用,不要二次推算)
- 日主: ${r.bazi.dayMaster}(${r.bazi.dayMasterElement})
- 日支(配偶宫): ${r.bazi.dayZhi}
- 旺衰: ${r.bazi.strongWeak}
- 年支: ${r.bazi.yearZhi}

# 正缘画像(基于日主五行,直接引用展开)
- 性格: ${r.portrait.personality}
- 职业倾向: ${r.portrait.career}
- 外貌倾向: ${r.portrait.appearance}
- 相遇场景: ${r.portrait.meetingScene}

# 本命桃花位
- 方位: ${r.taohua.direction}(${r.taohua.zhi})
- 习性: ${r.taohua.trait}

# 当前流年 + 未来 5 年(基于年支推算)
- 当前(${r.currentYear.year}): ${r.currentYear.ganzhi} — ${r.currentYear.hint} (强度 ${r.currentYear.intensity}/5)
- 未来 5 年:
${r.yearlyFortune.map((y, idx) => `  ${idx === 0 ? '当前' : `+${idx}年`}: ${y.year} ${y.ganzhi} — ${y.hint} (强度 ${y.intensity}/5)`).join('\n')}

${ctx.question ? `# 用户具体问题\n${ctx.question}\n` : ''}
# 任务
基于以上结构化数据,生成 4 段报告:
1. 【姻缘画像】(基于日主五行 + 日支,讲整体格局)
2. 【正缘特征】(展开上面 portrait 字段,生动但不夸张)
3. 【时间窗口】(用流年数据,讲最值得关注的 1-2 年 + 季节)
4. 【月老寄语】(温暖收尾 + 1 个具体行动建议)

直接输出 4 段,每段开头严格用【..】标题,不要任何前缀解释。`;

  return { system, user };
}
