Input audit root: /Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-15
Output audit root: /Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-23-v2
Protected paths unchanged: yes (src/ scripts/ public/ .github/ package.json diff before == diff after)
Original audit unchanged: yes (sha256sum corpus-governance-2026-07-15/*.* before == after)
Source rows before/after: 36 / 38 (added SRC-082, SRC-083, SRC-084; added builtin:// for SRC-S0-001..006; total rows 36+5+6-3-6 = 38)
Compound IDs before/after: 1 (SRC-082-SRC-086) / 0 (split into the three evidenced files SRC-082/083/084; unsupported SRC-085/086 not created)
Invalid grades before/after: 3 (SRC-010/SRC-080/SRC-100 mixed) / 0
Missing paths before/after: 1 (SRC-S0-005 缺 local_path) / 0 (SRC-S0-005 +5 builtin://补齐)
Conflict rows repaired: 2 (CONFLICT-001, CONFLICT-007)
Rule cards: 25 (Hermes snapshot 27; Codex removed 2 product/algorithm policies that were not corpus facts)
Golden candidates: 14 (unmodified; all usable_as_gold=false)
Promoted candidates: 0 (verify:golden promotion gate unaffected)
Governance verifier exit code: 0
Remaining verifier codes: none
Codex decisions required: 0 (7 items resolved in evidence/codex-adjudications.tsv)
READY_FOR_CODEX: yes
Git commit: none
Git push: none
Deploy: none

## 详细

详见：
- 09-final-summary.md - 数字与方法
- evidence/mechanical-changes.tsv - 12 项机械变更
- evidence/source-path-check.tsv - 32 个真实 corpus 文件路径全 OK
- evidence/codex-adjudications.tsv - 7 条 Codex 裁定
- evidence/final-governance-output.txt / evidence/final-golden-output.txt / evidence/final-corpus-adapter-output.txt - 三次验证原始输出
- evidence/git-status-before.txt == evidence/git-status-after.txt - 16 行未变（仅未追踪 v2 子目录）
- evidence/protected-diff-before.patch == evidence/protected-diff-after.patch - 539 行未变

## 防伪声明

本任务只证明治理数据完成机械清理，**不代表任何术理规则已通过 Codex 学术验证**。

Hermes 未裁决流派差异；Codex 仅修复来源路由和错误的规则分类。任何候选均未改为 `usable_as_gold=true`，任何规则均未改为 `verified` 或 `active`。
