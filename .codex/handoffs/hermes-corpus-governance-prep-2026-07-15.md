# Hermes 任务：mingli 命理资料治理与规则蒸馏前期准备

- 日期：2026-07-15
- 执行者：Hermes
- 下游项目：`/Users/chenchao/mingli`
- 资料 Skill 根目录：`/Users/chenchao/.hermes/profiles/gui/skills`
- 任务性质：只读调查、资料整理、证据登记、规则草稿
- 不包含：核心算法修改、生产代码修改、提交、推送、部署

## 1. 任务目标

为 mingli 建立一套可供 Codex 后续编码使用的资料治理基础，解决以下问题：

1. 资料很多，但来源等级、版本和流派没有统一登记。
2. 同一术理可能存在不同流派或版本说法，不能由 AI 临时决定谁对谁错。
3. OCR 错误、重复资料和跨模块引用可能污染 AI 解读。
4. 现有 corpus Skill 主要用于检索，还没有形成可执行、可追溯的规则卡。
5. 后续代码必须能够知道一条规则来自哪里、适用于哪个模块、是否存在争议。

本轮只准备资料和证据，不对 mingli 算法作修改。

## 2. 必须使用的 Hermes Skill

先阅读并遵守：

1. `/Users/chenchao/.hermes/profiles/gui/skills/classical-corpus-distillation/SKILL.md`
2. `/Users/chenchao/.hermes/profiles/gui/skills/algorithm-audit-framework/SKILL.md`

本任务不要求重新蒸馏全部资料，也不要求重新 OCR。只使用上述 Skill 的资料探针、来源分级、冲突登记和交接规范。

## 3. 本轮资料范围

只审查以下 13 个 corpus Skill：

1. `liuyao-quanshu-corpus`
2. `fanguo-zonghe-corpus`
3. `yunqi-qiqian-daozang-corpus`
4. `shaoweihua-zhouyi-corpus`
5. `dlr-liuren-corpus`
6. `zou-xuexi-yixue-corpus`
7. `mianxue-corpus`
8. `zhanxing-zhongxi-corpus`
9. `ziwei-doushu-corpus`
10. `kecheng-jiangyi-corpus`
11. `zhongyi-guyi-corpus`
12. `zhongguo-juexue-quanji-corpus`
13. `zengshiqiang-jiangyi-corpus`

不要审查其他工具型 Skill，也不要把其他 Skill 自动加入资料范围。

## 4. 输出目录

所有新文件只能写入：

```text
/Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-15/
```

建立以下结构：

```text
corpus-governance-2026-07-15/
├── 00-status.md
├── 01-corpus-inventory.tsv
├── 02-source-register.tsv
├── 03-module-routing.tsv
├── 04-duplicate-and-ocr-findings.tsv
├── 05-conflict-register.tsv
├── 06-terminology-glossary.tsv
├── 07-rule-card-drafts.yaml
├── 08-golden-case-candidates.jsonl
├── 09-final-summary.md
└── evidence/
    ├── command-log.txt
    ├── file-counts.txt
    └── unresolved-questions.md
```

不要在 `src/`、`public/`、`scripts/`、数据库或 corpus Skill 目录内创建或修改文件。

## 5. 执行任务

### Task 1：建立资料总清单

输出：`01-corpus-inventory.tsv`

每个 corpus Skill 一行，字段必须包含：

```text
skill_id
skill_path
skill_version
reference_file_count
reference_total_bytes
pdf_count
txt_count
other_file_count
has_index
has_test_cases
has_self_test
last_modified
notes
```

要求：

- 文件数量和字节数必须由命令实际统计，不能估算。
- 不读取或打印密钥、Token、用户账户信息。
- 只记录 corpus 资料，不把脚本代码计入 reference 数量。
- 无法判断的字段填写 `unknown`，不要猜测。

### Task 2：建立来源登记表

输出：`02-source-register.tsv`

一份书籍、讲义或独立资料作为一条来源，字段必须包含：

```text
source_id
skill_id
title
author
edition_or_version
approximate_date
source_type
school
copyright_status
ocr_status
grade
allowed_use
known_problems
local_path
```

来源等级使用 `algorithm-audit-framework` 的 S0-S4：

- `S0`：可穷举的数学、历法或基础映射规则。
- `S1`：可定位版本、卷章或页码的传统原典和正式标准。
- `S2`：两个以上相互独立、可靠现代注本或成熟实现一致。
- `S3`：单一现代课程、讲义、个人经验或未交叉验证实现。
- `S4`：匿名资料、来源不明 PDF、论坛文章、AI 生成内容或未经核对 OCR。

限制：

- 不得仅凭文件名把资料标为 S1。
- OCR 文本没有核对原页时，必须在 `ocr_status` 标记。
- 来源存在现代版权时，只允许短引和释义，不能复制长段内容。
- 同一本书的不同文件版本应分别登记，并通过重复关系关联。

### Task 3：建立模块路由矩阵

输出：`03-module-routing.tsv`

字段：

```text
skill_id
bazi
ziwei
liuyao
qian
fengshui
yinyuan
dream
naming
huangli
health_reference_only
allowed_usage
forbidden_usage
reason
```

每个模块字段只使用：

- `primary`
- `secondary`
- `forbidden`
- `not_applicable`

必须明确以下边界：

- 六爻的世爻、用爻、动爻资料不得进入八字报告。
- 大六壬规则不得作为八字或紫微排盘事实。
- 中医资料只能作为文化背景，不能生成疾病诊断和治疗建议。
- 道藏、国学、诗词资料不能作为排盘算法依据。
- 现代课程只能作为候选解释，不得直接覆盖传统原典和确定性算法。

本任务只建立路由建议，不修改现有 corpus adapter。

### Task 4：登记重复、OCR 和资料质量问题

输出：`04-duplicate-and-ocr-findings.tsv`

字段：

```text
finding_id
skill_id
finding_type
file_a
file_b
evidence
severity
recommended_action
```

`finding_type` 只能使用：

- `exact_duplicate`
- `probable_duplicate`
- `ocr_error`
- `mojibake`
- `missing_pages`
- `bad_segmentation`
- `copyright_risk`
- `source_unknown`

要求：

- 精确重复必须使用 SHA-256 证明。
- 疑似重复要给出标题、大小或文本相似证据。
- 本轮不删除、不覆盖、不重新 OCR。
- OCR 问题只记录有代表性的具体样例和位置，不需要修正文库。

### Task 5：建立术理冲突登记表

输出：`05-conflict-register.tsv`

优先调查以下主题：

1. 寅巳申、丑戌未的三刑名称。
2. 两支是否可以直接判定为“半刑”。
3. 六合与合化的区别、巳申合化方向。
4. 早子时、晚子时与换日口径。
5. 真太阳时是否参与八字和紫微排盘。
6. 格局取月令本气、透干、中气、余气的优先顺序。
7. 调候用神与旺衰喜用神是否可以直接等同。
8. 父母六亲的十神取象口径。
9. 大运起运岁数与起止年份口径。
10. 紫微四化、闰月、晚子时的流派差异。

字段：

```text
conflict_id
topic
module
position_a
source_ids_a
position_b
source_ids_b
school_or_edition_difference
current_mingli_behavior
status
notes
```

`status` 只能使用：

- `confirmed_consensus`
- `school_difference`
- `edition_conflict`
- `ocr_suspected`
- `insufficient_evidence`

关键规则：

- 只登记双方说法和出处，不投票、不裁决。
- 不把“出现次数多”当成正确依据。
- 单一讲义不能推翻可定位的传统原典。
- 原典内部引用其他流派时，必须记录引述来源，不能当作原典作者唯一结论。
- 现代网页不能作为最终裁决来源。

### Task 6：建立术语对照表

输出：`06-terminology-glossary.tsv`

字段：

```text
term_id
module
simplified_cn
traditional_cn
preferred_english
alternative_english
definition_cn
source_ids
notes
```

优先覆盖：

- 四柱、十神、藏干、格局、旺衰、调候、喜用神。
- 刑、冲、合、害、破、三合、三会、拱合、拱会、暗合。
- 大运、流年、流月、流日、命宫、身宫、四化。
- 简体与繁体容易混用的主要星曜和宫位名称。

英文翻译只做术语统一，不修改网站翻译文件。

### Task 7：制作规则卡草稿

输出：`07-rule-card-drafts.yaml`

只制作 20-30 条高优先级草稿，不追求一次覆盖全部资料。

每条规则使用以下格式：

```yaml
- rule_id: BAZI-EXAMPLE-001
  module: bazi
  topic: 示例主题
  tier: A
  school: default-or-unknown
  conditions:
    - 明确输入条件
  output:
    fact: 明确输出
  exceptions:
    - 例外或成化条件
  forbidden_claims:
    - 不允许的错误扩展
  source_ids:
    - SRC-001
  confidence: high
  consensus_status: confirmed_consensus
  status: draft
```

优先选择：

- 十神基础映射。
- 地支六合、六冲、六害。
- 三刑名称和流派标记。
- 合与化的条件边界。
- 调候与旺衰喜用的概念边界。
- 六亲取象的谨慎表达边界。
- 健康类禁止从五行旺衰直接推导器官强弱。

限制：

- 所有规则状态必须是 `draft`。
- 没有 S0-S2 支持的规则不得标 `high`。
- 存在流派冲突时必须保留 `alternatives`，不得强制合并。
- 不生成 TypeScript、JSON Schema 或数据库迁移。

### Task 8：收集金标准案例候选

输出：`08-golden-case-candidates.jsonl`

只收集资料中明确给出输入与结论的命例候选，不自行计算期望结果。

每行格式：

```json
{
  "candidate_id": "CASE-001",
  "module": "bazi",
  "source_ids": ["SRC-001"],
  "source_location": "卷章或本地行号",
  "input_summary": "匿名化输入",
  "reported_result_summary": "资料中的结论摘要",
  "deterministic_fields_available": ["四柱"],
  "school": "unknown",
  "source_grade": "S1",
  "usable_as_gold": false,
  "reason": "等待 Codex 与独立来源交叉验证"
}
```

要求：

- 不使用真实用户姓名、邮箱或账户数据。
- 不复制现代版权资料的长段正文。
- 默认 `usable_as_gold` 必须为 `false`。
- 只做候选收集，不对 mingli 当前算法作正确或错误判定。

### Task 9：最终汇总

输出：`09-final-summary.md`

必须包含：

1. 13 个 Skill 是否全部完成清点。
2. 来源数量及 S0-S4 分布。
3. 精确重复、疑似重复、OCR 和版权问题数量。
4. 模块路由矩阵是否完整。
5. 冲突主题数量及状态分布。
6. 规则卡草稿数量。
7. 金标准候选数量。
8. 尚未解决、不能交给 Codex 编码的问题。
9. `READY_FOR_CODEX: yes/no`。

只有以下条件全部满足时才能填写 `READY_FOR_CODEX: yes`：

- 13 个 Skill 清点完成。
- 每条规则卡都有 source ID。
- 所有冲突都被显式标记，没有用多数投票强行裁决。
- 没有修改 mingli 生产代码。
- 没有提交、推送或部署。

## 6. 全程禁止事项

Hermes 本轮不得执行：

1. 修改 `/Users/chenchao/mingli/src/` 下任何文件。
2. 修改 `package.json`、环境变量、数据库或支付配置。
3. 修改 13 个 corpus Skill 的原文、脚本或 `SKILL.md`。
4. 删除、移动或重命名任何资料文件。
5. 自动决定不同流派谁对谁错。
6. 把 S3/S4 来源当作算法金标准。
7. 调用付费 AI 接口或消耗 mingli credit。
8. 执行 Git commit、push、force-push 或 Vercel deploy。
9. 在输出中写入密钥、Token、用户个人信息。
10. 给 Codex 直接生成代码补丁。

## 7. 验收检查

完成后逐项确认：

```text
[ ] 输出目录和 10 个规定文件全部存在
[ ] 13 个 corpus Skill 均在 inventory 中且无重复遗漏
[ ] source-register 每条来源都有 local_path 和 grade
[ ] module-routing 每个 Skill 都有 allowed_usage 与 forbidden_usage
[ ] 精确重复均有 SHA-256 证据
[ ] conflict-register 没有未经证据支持的裁决
[ ] 每条 rule card 都有 source_ids 和 status: draft
[ ] golden case 默认 usable_as_gold: false
[ ] command-log 记录了所有实际执行命令及退出码
[ ] git status 证明 mingli 的 src/public/package.json 未被 Hermes 修改
[ ] 未 commit、未 push、未 deploy
```

## 8. Hermes 最终回复格式

完成后只汇报：

```text
Audit root:
13 corpus skills inventoried: yes/no
Sources by grade: S0= / S1= / S2= / S3= / S4=
Duplicate findings:
OCR/source-quality findings:
Conflict topics:
Draft rule cards:
Golden case candidates:
READY_FOR_CODEX: yes/no
Blocked items:
Git changes outside audit root: yes/no
```

不要在最终回复里提出代码修改方案。Codex 将在读取这些产物并复核证据后，单独制定编码任务。
