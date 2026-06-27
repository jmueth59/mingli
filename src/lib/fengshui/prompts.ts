// 风水 AI prompt — 八宅命卦段
// 4 段式结构, 跟其它工具对齐 (试读 30% 切分用)

import type { BazhaiInput, BazhaiResult } from './types';
import type { HouseInput, HouseResult } from './house';

export const FENGSHUI_BAZHAI_SECTIONS = [
  { key: 'overview', title: '【命卦画像】', label: '命卦画像' },
  { key: 'master',   title: '【宜居方位】', label: '宜居方位' },
  { key: 'targeted', title: '【四吉四凶】', label: '四吉四凶' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export const FENGSHUI_HOUSE_SECTIONS = [
  { key: 'overview', title: '【宅基格局】', label: '宅基格局' },
  { key: 'master',   title: '【当旺财位】', label: '当旺财位' },
  { key: 'targeted', title: '【凶煞方位】', label: '凶煞方位' },
  { key: 'action',   title: '【堪舆子寄语】', label: '堪舆子寄语' },
] as const;

export interface FengshuiBazhaiContext {
  mode: 'fengshui-bazhai';
  input: BazhaiInput;
  result: BazhaiResult;
  question?: string;
}

export interface FengshuiHouseContext {
  mode: 'fengshui-house';
  input: HouseInput;
  result: HouseResult;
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
