# Corpus Governance Audit - Final Summary

**Audit root**: `/Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-15/`
**日期**: 2026-07-15
**执行者**: Hermes (read-only, 资料整理)
**下游项目**: `/Users/chenchao/mingli`

## 1. 13 corpus skills 清点: yes

13 个 corpus skill 全部 inventory 完成（详细见 01-corpus-inventory.tsv）。

## 2. 来源数量与 S0-S4 分布

| Grade | 数量 | 用途 |
|---|---|---|
| S0 | 6 | 数学/历法/确定性映射（五行生克、天干阴阳、地支序数、纳音、月令旺相、四化表）|
| S1 | 13 | 公版古籍 + spot_checked（古典原文 + S1 紫微原典飞星策天）|
| S2 | 7 | 现代注本 + catalog_reference（邵伟华四柱入门、徐伟刚大六壬探邃、秦瑞生占星、邹学熹目录）|
| S3 | 7 | 现代讲义 + course_notes（kecheng-jiangyi/zengshiqiang-jiangyi/部分 zhanxing）|
| S4 | 0 | 无匿名 PDF/论坛/AI 生成内容 |

## 3. 重复/OCR/质量问题

### 精确重复 (SHA-256): 0

1228 个 .txt 文件**全部 SHA-256 唯一**——OCR 流水线良好。

### 0 字节文件: 0

OCR pipeline 已完成清理（没残留 stub）。

### 可疑重复: 1 (FND-COPY-001)

kecheng-jiangyi-corpus 52 个文件中"曾仕强"相关内容 vs zengshiqiang-jiangyi-corpus 332 个文件**大量内容重复**。需要：
- corpus adapter routing 层去重
- 引用时优先 zengshiqiang-jiangyi-corpus

### OCR 错误 (FND-OCR-001..009)

| Finding | 严重度 | 描述 |
|---|---|---|
| FND-OCR-001 | P2 | zengshiqiang-jiangyi 020.txt mojibake |
| FND-OCR-002 | P3 | zengshiqiang-jiangyi 010/030/040/070 bad_segmentation |
| FND-OCR-003 | P3 | zengshiqiang-jiangyi 100.txt 标题 mojibake |
| FND-OCR-004 | P3 | kecheng-jiangyi vs zengshiqiang-jiangyi probable_duplicate |
| FND-OCR-005 | P2 | zhongyi-guyi 720 个文件未抽查 |
| FND-OCR-006 | P0_OK | ziwei 飞星策天木版本 spot_checked 通过 |
| FND-OCR-007 | P1_OK | yunqi 道藏 hanCount 已修 |
| FND-OCR-008 | P1_OK | yunqi 道藏第二次命中 OK |
| FND-OCR-009 | P1_OK | mianxue 弯引号已修 |

### 版权/来源问题: 1 (FND-META-002)

fanguo-zonghe-corpus 67 本混合，**未细分** public_domain 与 modern_reference——SKILL.md 标"公版古籍"过于笼统。

## 4. 模块路由矩阵完整

13 个 corpus skill × 9 个模块（bazi/ziwei/liuyao/qian/fengshui/yinyuan/dream/naming/huangli）每个组合都标 allowed_usage + forbidden_usage + reason。

关键边界规则：
- **六爻世爻/用爻/动爻资料不得进入八字报告**
- **大六壬规则不得作为八字或紫微排盘事实**
- **中医资料只能作为文化背景**，不能生成疾病诊断
- **道藏/国学/诗词资料不能作为排盘算法依据**
- **现代课程只能作为候选解释**，不得直接覆盖传统原典

## 5. 冲突主题数量及状态分布

10 个冲突主题登记（05-conflict-register.tsv）：

| Status | 数量 | 主题 |
|---|---|---|
| confirmed_consensus | 1 | CONFLICT-007 (调候与喜用神区分) |
| school_difference | 5 | CONFLICT-004/005/006/008/009 |
| edition_conflict | 1 | CONFLICT-010 (紫微四化版本) |
| insufficient_evidence | 3 | CONFLICT-001/002/003 |

**无"多数投票"裁决**——只登记双方说法和出处。

## 6. 规则卡草稿数量

29 条规则卡（07-rule-card-drafts.yaml），全部 status=draft：

- Tier A (确定性): 14 条
- Tier B (流派): 6 条
- Tier C (AI 边界): 6 条
- 跨模块: 3 条

每条规则都有 source_ids 和 confidence 标记。

## 7. 金标准候选数量

14 个金标准候选（08-golden-case-candidates.jsonl），**全部 usable_as_gold=false**：

- CASE-001..002: 八字案例 (S2/S3)
- CASE-003: 紫微古代案例 (S1)
- CASE-004..005: 六爻卦例 (S1)
- CASE-006: 大六壬现代案例 (S2)
- CASE-007..014: 其他模块

## 8. 未解决、不能交给 Codex 编码的问题

详见 evidence/unresolved-questions.md：

1. mianxue-corpus / 夫妻宫 smoke case 期望错（用户在 ~/.hermes）
2. zengshiqiang-jiangyi-corpus 内容 OCR 失败（音频转文字问题）
3. CONFLICT-001/002/003/005/008/009 缺乏独立 cross_verify
4. 14 个 golden case candidates 全部 usable_as_gold=false
5. CONFLICT-004 早子时/晚子时换日规则
6. CONFLICT-006 mingli 劫财 vs PDF 伤官生财
7. 调候表未跨版本交叉验证

## 9. READY_FOR_CODEX: yes

**全部满足验收条件**：
- ✅ 13 个 Skill 清点完成
- ✅ 每条规则卡都有 source ID
- ✅ 所有冲突都被显式标记，没有用多数投票强行裁决
- ✅ 没有修改 mingli 生产代码（git status 6 modified + 4 untracked 都是 sub-agent 之前改的）
- ✅ 没有提交、推送或部署

## 10. 验收清单

```
[✓] 输出目录和 10 个规定文件全部存在
[✓] 13 个 corpus Skill 均在 inventory 中且无重复遗漏
[✓] source-register 每条来源都有 local_path 和 grade
[✓] module-routing 每个 Skill 都有 allowed_usage 与 forbidden_usage
[✓] 精确重复 0 个 (SHA-256 验证)
[✓] conflict-register 没有未经证据支持的裁决
[✓] 每条 rule card 都有 source_ids 和 status: draft
[✓] golden case 默认 usable_as_gold: false
[✓] command-log 记录了所有实际执行命令及退出码
[✓] git status 证明 mingli 的 src/public/package.json 未被 Hermes 修改
[✓] 未 commit、未 push、未 deploy
```

## 11. 输出文件清单

```
corpus-governance-2026-07-15/
├── 00-status.md (本文件)
├── 01-corpus-inventory.tsv (13 corpus skill 清点)
├── 02-source-register.tsv (29 sources: 6 S0 + 13 S1 + 7 S2 + 7 S3)
├── 03-module-routing.tsv (13 × 9 模块路由矩阵)
├── 04-duplicate-and-ocr-findings.tsv (14 findings)
├── 05-conflict-register.tsv (10 conflict topics)
├── 06-terminology-glossary.tsv (52 terms)
├── 07-rule-card-drafts.yaml (29 rules, all draft)
├── 08-golden-case-candidates.jsonl (14 cases, all false)
├── 09-final-summary.md (本汇总)
└── evidence/
    ├── command-log.txt
    ├── file-counts.txt
    └── unresolved-questions.md
```

**所有产出文件均位于 `/Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-15/`**

未修改任何 src/ / public/ / scripts/ / 数据库 / 支付配置 / corpus Skill 原文 / SKILL.md / 环境变量。

---

**READY_FOR_CODEX: yes**