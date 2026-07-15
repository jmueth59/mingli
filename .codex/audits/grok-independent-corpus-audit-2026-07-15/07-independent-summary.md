# Grok 独立资料与算法校对审计 — 总结报告

**日期**: 2026-07-15
**审计者**: Grok（只读、独立盲审）
**项目**: `/Users/chenchao/mingli`
**输入根**: `.codex/audits/corpus-governance-2026-07-15/`
**输出根**: `.codex/audits/grok-independent-corpus-audit-2026-07-15/`

---

## 1. 审计范围和未读取内容

### 已读取

| 类别 | 内容 |
|---|---|
| Hermes 治理产物 | `00-status.md` … `09-final-summary.md` 全部 10 文件 + `evidence/*` 3 文件 |
| Corpus skills | 13 个 skill 路径存在性与 references 计数；重点抽查 shaoweihua / ziwei-doushu / dlr / zengshiqiang / mianxue 原文 |
| Mingli 算法 | `bazi-enrich/*`、`yiqi-core/*`、`ziwei/*`、`bazi/bazi.ts`、`solar-time.ts`、`analysis-facts.ts`、`interpret/stability.ts`、`corpus/*`、`zhouyi/*` 相关藏干表 |

### 明确未读取（按任务单禁止）

- `.codex/handoffs/codex-corpus-integration-plan-2026-07-15.md`
- 任何 Codex 已写好的编码计划或审计结论
- `.env*`、密钥、用户隐私数据

### 未执行

- `npm run verify:*` / `tsc` / `lint` / `build`（避免写缓存；本报告基于静态解析与对照）
- 全量 1228 文件 SHA-256 复验（采信 Hermes command-log，标注未复验）
- 外部网络古籍影印覆盖（本地证据不足处标 `insufficient_evidence`）

---

## 2. P0 / P1 / P2 Findings（严重优先）

### P0

| ID | 摘要 | 定位 |
|---|---|---|
| **P0-R1** | 规则卡 `BAZI-SHISHEN-001`（己日主）十神表 **6/10 错误**；却标 Tier A + high + confirmed_consensus | `07-rule-card-drafts.yaml` BAZI-SHISHEN-001；正确矩阵见下 §8 |
| **P0-R2** | 规则卡 `BAZI-SHISHEN-002` 印/财对调；topic 误写「庚**土**」 | 同上 -002 |
| **P0-R3** | 规则卡 `BAZI-SANHE-001` **遗漏申子辰水局** | 同上 SANHE；对照邵伟华 L653-654 与 `zhi-relations.ts` SAN_HE |
| **P0-C1** | `src/lib/bazi/bazi.ts` `tenShen` 仅按**日主五行**查表，**阴干日主十神系统性错误**（己日用戊表） | `src/lib/bazi/bazi.ts:158-171` |
| **P0-C2** | 丑藏干顺序分裂：`tables.ts`=己**辛**癸（正）；`yiqi-core/bazi.ts` / `bazi/bazi.ts` / `zhouyi/*`=己**癸**辛（错） | `tables.ts:28-29` vs `yiqi-core/bazi.ts:41` vs `bazi.ts:152` |
| **P0-C3** | 真太阳时双实现：`solar-time.ts`=经度+均时差；`ziwei/share.ts`=仅经度偏移 | `solar-time.ts:38-72`；`share.ts:17-22` |
| **P0-S1** | Hermes 汇总规则数 **29≠27**、来源数/grade 统计与 TSV 不可复算 | `09-final-summary.md` §2/§6；YAML/TSV 解析 |
| **P0-S2** | `05-conflict-register.tsv` CONFLICT-001 缺列、CONFLICT-007 字段错位 → status 分布失真 | `05-conflict-register.tsv` L2,L8 |
| **P0-S3** | `SRC-S0-006` 四化标 S0，同时 CONFLICT-010 标 edition_conflict — **S0 定义自相矛盾** | `02-source-register.tsv` SRC-S0-006 |

### P1

| ID | 摘要 |
|---|---|
| P1-1 | 巳藏干：`tables` 丙庚戊 vs `bazi.ts` 丙戊庚 |
| P1-2 | 八字规则卡 LIUHE/LIUCHONG/SANXING 以 SRC-040（大六壬）作主证据 — 跨模块 |
| P1-3 | 三刑「无恩/恃势」在 SRC-030 内 L680-682 与 L845-847 **自相矛盾**；Mingli 用主流（寅巳申无恩、丑戌未恃势） |
| P1-4 | 晚子换日在 bazi/ziwei 路径一致，但未 UI 暴露流派（CONFLICT-004） |
| P1-5 | 格局/起运/调候表未跨版本验证（CONFLICT-006/007/009） |
| P1-6 | 紫微双路径：iztro (`ziwei/algorithm`) vs yiqi-core 自研 — 未做字节级金案例对照 |
| P1-7 | zengshiqiang ASR-OCR 不可用仍被 CASE-013 / FENGSHUI 引用 |
| P1-8 | 复合 grade（S1-S3）与复合 source_id（SRC-082-SRC-086）破坏引用原子性 |
| P1-9 | 汇总 Tier 分布 A14/B6/C6 与 YAML A13/B7/C7 不符 |

### P2

| ID | 摘要 |
|---|---|
| P2-1 | fanguo `.TXT` 未计入 txt_count |
| P2-2 | CASE-011 `source_source_location` 字段拼写错误 |
| P2-3 | golden cases 使用 `candidate_id` 而非 `case_id` |
| P2-4 | fanguo→huangli=primary、mianxue→ziwei=secondary 路由偏宽 |
| P2-5 | ZIWEI-LIUNIAN-001 缺原典定位器 |
| P2-6 | 六爻 Tier A 卡仅为原则，无可测表 |
| P2-7 | SRC-S0-002..005 TSV 缺 local_path 列 |

---

## 3. 规则卡状态统计

对 `07-rule-card-drafts.yaml` **实际 27 条**逐条裁定（见 `02-rule-card-verdicts.tsv`）：

| verdict | count | rule_ids |
|---|---|---|
| **incorrect** | 3 | BAZI-SHISHEN-001, BAZI-SHISHEN-002, BAZI-SANHE-001 |
| **incomplete** | 6 | BAZI-SANXING-001, BAZI-TIAOHOU-001, ZIWEI-MINGGONG-001, ZIWEI-LIUNIAN-001, LIUYAO-SHIYAO/YONGYAO/DONGYAO-001 |
| **school_dependent** | 4 | BAZI-LIUQIN-001, BAZI-DAYUN-START-001, ZIWEI-SHENGONG-001, ZIWEI-TRUESOLAR-001 |
| **insufficient_evidence** | 1 | FENGSHUI-001 |
| **correct** | 12 | CANGGAN, LIUHE, LIUCHONG, SIHUA×2, HEALTH×2, CITATION, AI-BOUNDARY×4 等 |
| **cross_module_violation** | 0 整卡 | （若干 correct/incomplete 卡存在 **source 跨模块旁证** 问题，记在 finding 而非整卡 verdict） |

**Hermes 自报 29 条 / Tier A 14 — 不采信；以解析器 27 条为准。**

---

## 4. 算法实现差异统计

详见 `03-algorithm-crosscheck.tsv`。

| 类别 | 结果 |
|---|---|
| 十神 100 组：`tables.getShiShen` ↔ `ganzhi.SHISHEN_MAP` | **一致**（0 diff） |
| 十神：`bazi/bazi.ts` 五行简化表 | **不一致 — P0 错误** |
| 丑藏干顺序 | **多文件不一致 — P0** |
| 巳藏干顺序 | **不一致 — P1** |
| 六合/六冲/六害/三合四局/三会 | enrich 层与经典一致 |
| 十二长生 120 | tables ↔ zhangsheng **一致** |
| 纳音 60 | **齐全且与经典样本一致** |
| 紫微四化 10 干 | constants ↔ yiqi-core **一致** |
| 真太阳时 | **EOT 路径 vs 经度-only — P0 分裂** |
| 晚子换日 | bazi 与 ziwei share **同向**（晚子+1 日） |
| 命宫/身宫/五行局 | 双引擎（iztro vs yiqi）**未金案例对齐** |

### 完整正确十神 100 矩阵（本审计重算）

```
日干↓\目标→  甲    乙    丙    丁    戊    己    庚    辛    壬    癸
甲          比肩  劫财  食神  伤官  偏财  正财  七杀  正官  偏印  正印
乙          劫财  比肩  伤官  食神  正财  偏财  正官  七杀  正印  偏印
丙          偏印  正印  比肩  劫财  食神  伤官  偏财  正财  七杀  正官
丁          正印  偏印  劫财  比肩  伤官  食神  正财  偏财  正官  七杀
戊          七杀  正官  偏印  正印  比肩  劫财  食神  伤官  偏财  正财
己          正官  七杀  正印  偏印  劫财  比肩  伤官  食神  正财  偏财
庚          偏财  正财  七杀  正官  偏印  正印  比肩  劫财  食神  伤官
辛          正财  偏财  正官  七杀  正印  偏印  劫财  比肩  伤官  食神
壬          食神  伤官  偏财  正财  七杀  正官  偏印  正印  比肩  劫财
癸          伤官  食神  正财  偏财  正官  七杀  正印  偏印  劫财  比肩
```

依据：日干五行生克 + 同阴阳=偏/比/食/杀/枭，异阴阳=正/劫/伤/官/印。与 `yiqi-core/ganzhi.ts` 完全一致。

### 其他确定性矩阵（摘要）

- **天干阴阳/五行**: 甲阳木…癸阴水 — 各实现一致
- **藏干（tables 口径，推荐）**: 子癸；丑己辛癸；寅甲丙戊；卯乙；辰戊乙癸；巳丙庚戊；午丁己；未己丁乙；申庚壬戊；酉辛；戌戊辛丁；亥壬甲
- **六合**: 子丑、寅亥、卯戌、辰酉、巳申、午未
- **六冲**: 子午、丑未、寅申、卯酉、辰戌、巳亥
- **六害**: 子未、丑午、寅巳、卯辰、申亥、酉戌
- **三合**: 申子辰水、亥卯未木、寅午戌火、巳酉丑金
- **三会**: 寅卯辰木、巳午未火、申酉戌金、亥子丑水
- **三刑**: 子卯；寅巳申；丑戌未；自刑辰午酉亥（名称无恩/恃势见流派）
- **四化主流表**: 甲廉破武阳 … 庚太阳武曲太阴天同 … 癸破巨阴贪

---

## 5. 来源和模块路由问题

### 来源

- S0 中 **四化** 不应与 edition_conflict 并存而不加版本锚点（SRCQ-001）。
- Tier A 卡错误却挂 SRC-030 — **引文未支撑事实**（SRCQ-002）。
- 大六壬源用于八字规则（SRCQ-003）。
- zengshiqiang / zhongyi / fanguo 质量与 copyright 粒度不足（SRCQ-004..007）。
- 原子 grade 统计：实际 raw 分布 S0=6, S1=13, S2=7, S3=7, S1-S2=1, S1-S3=2（≠汇总「29 sources」话术）。

### 模块路由（`03-module-routing.tsv`）

| 边界 | 执行情况 |
|---|---|
| 六爻 ↛ 八字/紫微排盘事实 | 路由矩阵 **遵守**；但规则卡 source 有六壬渗八字 |
| 大六壬 ↛ 八字/紫微 | 路由 **遵守**；规则卡 source **违反精神** |
| 中医 ↛ 诊断 | **遵守**（health_reference_only + HEALTH 卡） |
| 道藏/诗词 ↛ 排盘算法 | yunqi not_applicable **遵守**；fanguo 文化 secondary **基本遵守**；huangli=primary **偏宽** |
| 现代课程 ↛ 覆盖原典 | kecheng/zeng secondary **字面遵守**；OCR 烂源仍被引用 **实质风险** |

---

## 6. 冲突主题结论

| conflict_id | 本审计结论 |
|---|---|
| CONFLICT-001 | 记录损坏（缺 status 列）；实质为跨体系术语，非同一规则两派硬冲突 |
| CONFLICT-002 | insufficient_evidence / 产品 convention — 维持；代码已有半刑标注 |
| CONFLICT-003 | 维持 insufficient_evidence；代码已区分合≠化 |
| CONFLICT-004 | school_difference — 维持；建议 UI 选项 |
| CONFLICT-005 | school_difference **且** 实现分裂 — 先统一算法再谈流派 |
| CONFLICT-006 | school_difference — 维持 |
| CONFLICT-007 | 字段错位；原则可共识，表需版本化 |
| CONFLICT-008 | school_difference — 维持；证据偏弱 |
| CONFLICT-009 | school_difference — 维持；需多案例 |
| CONFLICT-010 | edition_conflict — 维持；并修正 S0 登记 |

---

## 7. 金标准候选结论

14 个候选 **全部维持 `usable_as_gold=false` / `promote_to_gold=false`**（见 `06-golden-case-verdicts.jsonl`）。

- 无一具备：完整输入元数据 + 确定性 expected + **两个独立来源**。
- CASE-013 因 SRC-120 OCR 失败 **优先废弃或换源**。
- CASE-007/008/009/010/012 等解释性模块 **不应强行凑金标准数量**。

---

## 8. 可进入确定性测试的规则清单

| 规则/矩阵 | 条件 |
|---|---|
| 十神 100 组 | 以 `tables.getShiShen` / `ganzhi.SHISHEN_MAP` 为准；**排除** `bazi/bazi.ts` tenShen 直至修复 |
| 藏干顺序（tables 口径） | 丑己辛癸等；并加回归防止 bazi.ts 分叉 |
| 六合/六冲/六害/三合四局/三会 | `zhi-relations.ts` 常量 |
| 十二长生 120 | tables ↔ zhangsheng |
| 纳音 60 | nayin.ts |
| 十干四化主流表 | 双实现一致；测试需标注 **edition=mainstream_mingli** |
| 庚年四化单卡 | ZIWEI-SIHUA-001 |
| 流年四化查表 | ZIWEI-LIUNIAN-SIHUA-001（同表） |
| AI/健康/引用边界 | HEALTH/CITATION/AI-BOUNDARY 策略测试 |
| 晚子换日（mingli 现行） | 作为 **algorithm_id=mingli_late_zi** 测试，非唯一传统 |

---

## 9. 仍然证据不足 / 不得进唯一金标准 的规则清单

- 半刑是否独立论断（CONFLICT-002）
- 合化方向与条件（CONFLICT-003）
- 真太阳时是否默认启用（CONFLICT-005）+ 实现未统一
- 格局优先级细规则（CONFLICT-006）
- 调候 10×12 跨版本表（CONFLICT-007）
- 六亲取象（CONFLICT-008）
- 大运起运岁数算法变体（CONFLICT-009）
- 四化非主流版本（CONFLICT-010）
- 命宫/身宫具体历史案例（缺输入元数据）
- 六爻世应用神动变（无完整表）
- 全部 14 个 golden case candidates
- 风水/曾仕强讲义事实层

---

## 10. 实际执行命令和未完成事项

### 已执行

- 目录列举、TSV 列数/唯一性校验、js-yaml 解析规则卡、JSONL 逐行 parse
- 13 corpus 文件计数、关键路径存在性
- 十神 100 穷举、纳音 60、四化/长生双实现对照
- rg 抽查 SRC-030 / 紫微全书 / 大六壬 / zeng OCR
- 只读阅读算法源文件

### 未完成 / 有意跳过

- 未跑 `npm run verify:*` / `build`（防写缓存）
- 未全量重算 SHA-256
- 未对 iztro vs yiqi-core 做同一出生数据端到端数值 diff（需运行时）
- 未打开飞星策天木版逐页核对四化全表原文（用《紫微斗数全书》L1029 + 代码双实现交叉）

### 交付文件清单

```
grok-independent-corpus-audit-2026-07-15/
├── 00-status.md
├── 01-structure-findings.tsv
├── 02-rule-card-verdicts.tsv
├── 03-algorithm-crosscheck.tsv
├── 04-source-quality-findings.tsv
├── 05-conflict-verdicts.tsv
├── 06-golden-case-verdicts.jsonl
├── 07-independent-summary.md
└── evidence/
    ├── command-log.txt
    └── source-citations.tsv
```

### 业务代码与 git

- **未修改** `src/`、`scripts/`、`public/`、package.json、corpus skill 原文
- 仅写入本审计输出目录
- 完成后以 `git status` 核实（见 `00-status.md`）

---

## 总状态

```
READY_FOR_CODEX_COMPARISON: yes
```

说明：报告覆盖了任务单要求的结构校验、十神 100 校对、规则卡 27 条逐条裁定、算法分叉、冲突与金标准结论，可供 Codex 做三方差异比对。
**不表示** 规则可进生产，**禁止** `READY_FOR_PRODUCTION: yes`。
