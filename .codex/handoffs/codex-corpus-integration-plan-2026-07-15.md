# Mingli 资料库规则整合编码计划

日期：2026-07-15
审计输入：`/Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-15/`
执行边界：本文只制定 Codex 编码任务，不修改生产代码、不提交、不推送、不部署。

## 1. Codex 接手结论

Hermes 完成了 13 个 corpus skill 的清点、模块路由草案、冲突登记和候选规则整理，这些内容可以作为后续核验的索引。

但当前审计产物只能标记为：

```text
READY_FOR_REVIEW: yes
READY_FOR_CODEX_PRODUCTION_RULES: no
```

不能按 `09-final-summary.md` 中的 `READY_FOR_CODEX: yes` 直接把规则写入生产代码。原因不是资料数量不足，而是结构校验和基础事实校验已经发现阻断性错误。

## 2. 编码前阻断项

### P0-1 统计与文件内容不一致

- `09-final-summary.md:82` 宣称有 29 条规则卡，实际 `07-rule-card-drafts.yaml` 只有 27 个 `rule_id`。
- `09-final-summary.md:144` 宣称来源表有 29 条来源，实际 `02-source-register.tsv` 有 36 条数据记录。
- `08-golden-case-candidates.jsonl` 实际有 14 条合法 JSON 记录，全部 `usable_as_gold=false`；文件末尾缺少换行不影响 JSONL 解析，但不能按 `wc -l` 作为数量依据。

### P0-2 来源登记表结构不合法

`02-source-register.tsv` 表头为 14 列，但数据行 33-36 只有 13 列，字段发生左移或缺失。

来源等级还出现了不符合单值枚举的：

- `S1-S2`：1 条
- `S1-S3`：2 条

生产规则只允许 `S0 | S1 | S2 | S3 | S4` 单值。复合等级必须拆成多个来源记录，不能作为一个模糊等级继续传播。

### P0-3 冲突登记表结构不合法

`05-conflict-register.tsv` 表头为 11 列，数据行 2 只有 10 列。

`CONFLICT-007` 的字段也发生错位：`confirmed_consensus` 没有落在 `status` 列，导致汇总表与实际 TSV 不一致。代码不能依赖当前冲突状态统计。

### P0-4 两张 Tier A 十神规则卡错误

`07-rule-card-drafts.yaml:1-39`：

- `BAZI-SHISHEN-001` 的己土十神映射错误。正确映射应为：甲正官、乙七杀、丙正印、丁偏印、戊劫财、己比肩、庚伤官、辛食神、壬正财、癸偏财。
- `BAZI-SHISHEN-002` 标题误写为“庚土日主”，庚属金；其甲、乙、戊、己映射也错误。正确映射应为：甲偏财、乙正财、丙七杀、丁正官、戊偏印、己正印、庚比肩、辛劫财、壬食神、癸伤官。

仓库当前已有两套可互相核验的确定性实现：

- `src/lib/ziwei-skill/calculator/yiqi-core/ganzhi.ts:33-44`
- `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts:53-67`

不能为了适配错误规则卡而修改现有正确算法。

### P0-5 Tier A 三合规则不完整

`07-rule-card-drafts.yaml:119-135` 只列出三组三合局，漏掉：

```text
申子辰合水局
```

### P0-6 三刑规则证据越界

`BAZI-SANXING-001` 把“辰午酉亥”写成一个整体自刑表述，没有明确四支各自自刑；同时使用大六壬来源 `SRC-040` 支撑八字 Tier A 事实，与模块路由边界冲突。该卡必须退回待核验，不能晋级。

### P0-7 金标准尚不存在

14 条候选案例全部为 `usable_as_gold=false`。在独立来源交叉验证前，它们只能用于人工研究，不能用于断言算法正确，也不能成为 CI 的期望值。

## 3. 总体原则

1. 排盘事实由确定性代码计算，LLM 只解释确定性结果。
2. 资料库提供出处、流派说明和解释边界，不直接覆盖算法。
3. `draft` 规则永远不能进入生产运行时。
4. 有流派差异的规则必须显式带 `school`，不得通过多数投票确定唯一答案。
5. 来源数量不能替代来源质量；OCR、现代讲义和跨模块材料不得升级为核心事实。
6. 每次只晋级一组可穷举、可回归、可追溯的规则。

## 4. 编码任务顺序

### Task 1：建立审计产物自动门禁（P0）

目标：让本次已经发现的问题在脚本中稳定失败，防止以后再次靠人工发现。

拟新增：

```text
scripts/verify-corpus-governance.ts
```

校验内容：

- 规定文件是否存在。
- TSV 每行列数是否与表头一致。
- `source_id`、`conflict_id`、`rule_id`、`case_id` 是否唯一。
- 来源等级是否只属于 `S0-S4` 单值枚举。
- 汇总文件中的计数是否与实际解析结果一致。
- YAML 每张规则卡是否有完整字段、合法 tier/status/confidence。
- 每个 `source_id` 和 `CONFLICT-*` 引用是否真实存在。
- `draft` 规则不得被标记为可用于运行时。
- JSONL 每行可解析，金标准候选默认不得为 true。
- 模块路由中 `allowed_usage` 与 `forbidden_usage` 不得同时允许同一用途。

验收：

- 对当前产物执行时必须非零退出，并准确报告上述 P0 错误。
- 修复测试副本后必须零退出。
- 不读取或改写 `~/.hermes` 原始资料。

### Task 2：建立八字确定性事实穷举测试（P0）

目标：先证明仓库算法自身一致，再考虑吸收资料规则。

覆盖矩阵：

- 十天干 × 十天干：100 组十神关系。
- 12 地支藏干及本气、中气、余气顺序。
- 6 六合、6 六冲、6 六害。
- 4 三合局，必须包含申子辰水局。
- 三刑、自刑按明确的数据模型分别校验。
- 五行、阴阳、生克关系穷举。

交叉比较以下重复实现：

```text
src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts
src/lib/ziwei-skill/calculator/yiqi-core/ganzhi.ts
src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts
```

要求：

- 先写测试暴露差异，再决定是否合并重复常量。
- 不以 Hermes 规则卡作为唯一 expected value。
- expected value 必须由确定性关系公式和至少一个独立权威来源共同确认。
- 首批不改变页面输出和生产行为。

### Task 3：固化 corpus 模块路由（P1）

目标：把有效的模块边界变成可执行限制，而不是文档约定。

拟修改范围：

```text
src/lib/corpus/registry.ts
src/lib/corpus/selectors.ts
src/lib/corpus/search.ts
scripts/verify-corpus-adapter.ts
```

要求：

- 八字事实检索只允许八字主来源和明确批准的交叉验证来源。
- 紫微事实检索只允许紫微主来源和明确批准的交叉验证来源。
- 大六壬、六爻、中医、道藏、诗词资料不得成为八字或紫微排盘事实来源。
- `kecheng-jiangyi` 与 `zengshiqiang-jiangyi` 的疑似重复需要统一优先级和去重键。
- 已标记 mojibake、bad segmentation、source unknown 的记录不进入提示词。
- 静态 fallback 必须服从同一套路由和质量过滤规则。

### Task 4：建立仓库自有 verified rule registry（P1）

目标：不直接加载 Hermes YAML，而是在仓库中建立经过测试的最小规则集。

晋级流程：

```text
draft -> reviewed -> verified -> runtime_allowed
```

每条规则必须包含：

- 稳定 `rule_id`
- `module`
- `school`
- 机器可执行的 conditions/output
- `source_ids`
- 证据等级
- 冲突引用
- 版本号
- 对应测试

首批候选仅限：

- 十神基础映射
- 地支藏干
- 六合、六冲、六害
- 完整四组三合
- 紫微十干四化表

不得整批导入现有 27 张 draft 卡。

### Task 5：收紧 AI 事实边界（P1）

目标：AI 报告只能围绕算法已提供的事实展开，不能从 corpus 自行生成排盘结论。

拟接入现有：

```text
src/lib/ziwei-skill/analysis-facts.ts
src/lib/interpret/stability.ts
src/app/api/ziwei-skill/analyze/route.ts
```

要求：

- 每个关键断言映射到算法字段或已验证规则 ID。
- 对旺衰、格局、调候、十神、四化、命宫主星等关键事实做结构化比对。
- 缺失事实时允许“不作判断”，不允许补写。
- 冲突流派的结论必须标明采用口径。
- 当前 UI 的稳定性百分比只表示“已检查事实的一致率”，不能包装成整份报告可信度。
- 语言、隐藏推理和 SSE 清洗继续沿用现有独立校验，不与术理规则混为一个分数。

### Task 6：引用与证据链（P1）

目标：用户看到的引用可以追溯到真实来源，不再出现跨学科或空泛引文。

要求：

- 引用至少包含 source ID、书名/资料名、卷章或文件定位、来源等级。
- 引文必须与当前断言直接相关。
- OCR 质量不合格的内容不允许直接引用。
- S2/S3 只能用于解释或提供流派背景，不能单独覆盖确定性算法。
- 健康、投资、婚恋等高风险建议不得借传统资料包装成专业结论。

### Task 7：流派差异模型（P2，证据补齐后）

以下问题在独立来源交叉验证前不编码唯一结论：

- 早子时、晚子时与换日。
- 真太阳时参与八字/紫微的范围。
- 格局取月令本气、透干、中气、余气的优先级。
- 调候用神与扶抑喜用神。
- 六亲取象口径。
- 大运起运岁数和起止年份。
- 紫微四化版本差异。

后续数据模型应支持：

```text
school_profile
calculation_convention
source_version
user_visible_label
```

默认保持现有行为，任何口径变化都必须可见、可测试、可回退，不能静默改变历史命盘。

### Task 8：金标准与发布门禁（P2，当前阻塞）

每个 golden case 晋级条件：

- 输入数据完整，时间、地点、性别、历法口径明确。
- 至少两个相互独立来源给出相同核心盘面事实。
- 人工记录来源和差异，不以另一个在线网站截图作为唯一标准。
- 只把确定性排盘事实写入 expected；解释性判断单独保存。
- 对边界时间、换日、闰月、真太阳时建立专门案例。

生产发布门禁：

- 确定性基础矩阵测试 100% 通过。
- 审计产物 schema、引用和计数全部通过。
- AI 关键事实不支持断言数为 0。
- 中、繁、英三种输出分别通过真实请求抽检。
- `verify:all`、TypeScript、lint、build 全通过。
- 无未说明的算法口径变化。

## 5. 优先级与依赖

| 批次 | 任务 | 状态 | 生产行为变化 |
|---|---|---|---|
| Batch 1 | Task 1 + Task 2 | 可立即开始 | 无 |
| Batch 2 | Task 3 + Task 4 | 等 Batch 1 | 有限、需回归 |
| Batch 3 | Task 5 + Task 6 | 等 verified rules | 有 |
| Batch 4 | Task 7 | 等 Hermes/人工补证 | 有，需版本化 |
| Batch 5 | Task 8 | 等独立金标准 | 发布门禁 |

## 6. 每批统一验证命令

```bash
npm run verify:bazi
npm run verify:ziwei
npm run verify:ziwei-ai
npm run verify:corpus
npm run verify:all
npx tsc --noEmit
npm run lint
npm run build
```

新增门禁完成后，再把以下命令接入 `verify:all`：

```bash
npx tsx scripts/verify-corpus-governance.ts
```

## 7. 禁止改动范围

本计划执行期间，除非用户另行明确要求：

- 不修改支付、登录、订阅、credit、推荐系统。
- 不修改数据库 schema 或生产数据。
- 不修改 `.env*`、Vercel 环境变量和任何密钥。
- 不改写 `~/.hermes/profiles/gui/skills/` 下的 corpus 原文。
- 不把 draft YAML 当作运行时配置直接加载。
- 不用多数票消除流派差异。
- 不部署未通过发布门禁的算法改动。
- 不覆盖当前工作区已有未提交修改。

## 8. 下一项执行任务

先执行 Batch 1：

1. 新增 `verify-corpus-governance.ts`，让当前错误可重复地失败。
2. 新增十神 100 组合及地支关系的确定性回归测试。
3. 仅输出差异报告，不修改生产算法。
4. 用户确认差异清单后，再进入 Batch 2。

这一步的目标不是快速增加更多术理内容，而是先建立一条不会把错误资料写进生产的流水线。
