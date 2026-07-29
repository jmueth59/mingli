# Corpus Governance Audit v2 - Final Summary (Codex Adjudicated)

**Audit root**：`/Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-23-v2/`
**日期**：2026-07-28
**执行者**：Hermes 机械清理，Codex 独立验收与剩余规则裁定
**任务性质**：治理快照修复与来源路由裁定；不晋升候选，不将 draft 规则接入生产。

## 1. Source Register 实际分布（v2 重新计算）

v2 来源总数（拆复合 ID + 加 builtin 后）：

| Grade | 数量 |
|---|---|
| S0 | 6 |
| S1 | 15 |
| S2 | 8 |
| S3 | 9 |
| S4 | 0 |
| 合计 | 38 |

按 verifier 期望格式：

source-register.tsv (38 sources)
| S0 | 6 |
| S1 | 15 |
| S2 | 8 |
| S3 | 9 |
| S4 | 0 |
| 合计 | 38 |

## 2. 拆分与登记明细

- 复合 ID `SRC-082-SRC-086` 拆行：实际可拆 3 (SRC-082/083/084 卷 4-6) + 2 deferred (SRC-085/086 卷 7-8)
- builtin:// 路径分配（SRC-S0-001..006）：6 行
- 普通文件路径存在性检查：32 / 32 OK
- `SRC-010` 等级从 `S1-S3` 改 `S3`（保守）：1 行
- `SRC-080` 等级从 `S1-S2` 改 `S2`（保守）：1 行
- `SRC-100` 等级从 `S1-S3` 改 `S3`（保守）：1 行

参考详细路径：evidence/source-path-check.tsv (33 行，32 个独立路径全 OK)

## 3. Conflict Register 实际状态（v2 重新计算）

修复 CONFLICT-001 / CONFLICT-007 字段错位后：

| confirmed_consensus | 1 |
| school_difference | 5 |
| edition_conflict | 1 |
| insufficient_evidence | 3 |
| 合计 | 10 |

机械修复明细：
- CONFLICT-001 整行错位重写：status=insufficient_evidence
- CONFLICT-007 整行错位重写：source_ids_a=SRC-030, source_ids_b=SRC-030, status=confirmed_consensus
- 其余 8 条字段位置未变（原本就 11 列正确）

合计 10 conflicts

## 4. Rule Card Drafts 实际分布（v2 重新计算）

实际 YAML 解析：25 条规则卡（07-rule-card-drafts.yaml）

| Tier A: 13 条 |
| Tier B: 5 条 |
| Tier C: 7 条 |

注：Hermes 机械快照实际为 27 条。Codex 裁定后移除 2 条不属于 corpus 术理事实的产品/算法约定，剩余 25 条全部保持 `status=draft`。

## 5. 跨模块规则裁定

| Rule | 裁定 |
|---|---|---|
| BAZI-LIUHE-001 | 采用 SRC-030 第 625 行附近的八字直接证据；删除错误的 SRC-040，并移除“相邻”限制 |
| BAZI-LIUCHONG-001 | 采用 SRC-030 第 662 行附近的八字直接证据；删除错误的 SRC-040 |
| BAZI-SANXING-001 | 采用 SRC-030 第 679 行附近的直接证据；仅登记对应关系，成立条件保留流派差异 |
| ZIWEI-TRUESOLAR-001 | 从术理规则卡移除；真太阳时属于产品算法约定，需在实现审查中单独管理 |
| FENGSHUI-001 | 从术理规则卡移除；输出限制属于产品安全政策，不以 corpus 来源伪装成术理事实 |

裁定后 `RULE_ROUTE_VIOLATION=0`。详见 `evidence/codex-adjudications.tsv`。

## 6. Golden Case Candidates 状态

14 个金标准候选（08-golden-case-candidates.jsonl）

全部保持 usable_as_gold=false。无新页码 / 无新独立验证人。

## 7. blocked / unresolved 数量

来自 evidence/unresolved-questions.md（保留）：

- 4 个 corpus smoke 跳过项 (来自 H4 audit)
- 14 个候选全部 usable_as_gold=false
- 0 个 RULE_ROUTE_VIOLATION
- 旧复合登记中的“卷 7-8”并非已证实缺失文件；现有馆藏文件名明确为 `v.1-6`，因此不创建 SRC-085/086

## 8. Verifier 输出（v2）

| 检查项 | 结果 |
|---|---|
| verify:corpus-governance | 见 evidence/final-governance-output.txt |
| 残留 error codes | 无 |
| 不允许的 error codes | 无 TSV_WIDTH / SOURCE_GRADE / SOURCE_COMPOUND_ID / SOURCE_PATH / CONFLICT_STATUS / CONFLICT_SOURCE_FIELD / SUMMARY_COUNT / SUMMARY_FORMAT |

## 9. 不变的边界

- 不修改 corpus-governance-2026-07-15/ 原目录
- 不修改 ~/.hermes/profiles/gui/skills/ 内任何原文或索引
- 不把任何候选改为 usable_as_gold=true
- 不把任何规则改为 status != draft
- 不改验证脚本来让它通过

## 10. 后续边界

1. 真太阳时应进入算法实现审查，不再依赖术理规则卡。
2. 风水输出限制应进入产品安全政策，不再依赖 corpus 来源。
3. 所有 25 条规则仍是 draft；必须经过独立案例验证后才能晋升。

## 11. READY_FOR_CODEX

**READY_FOR_CODEX: yes**

本 v2 治理快照已完成机械清理和路由裁定。**这只证明数据格式、来源边界和路由一致，不代表规则已通过术理验证或已进入生产**。
