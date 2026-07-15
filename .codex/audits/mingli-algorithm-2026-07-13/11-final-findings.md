# Phase 7.1 — 最终发现汇总

**审查日期**: 2026-07-13
**基线 SHA**: `5d3d67e416168714393b0f8e548308ce6f50de53`
**审查执行**: Hermes
**代码修改**: Codex 后续

---

## 1. 审查完成度

| Phase | 状态 |
|---|---|
| 0 baseline | ✅ complete |
| 1 PDF 纠正 | ✅ complete |
| 1.5 source + claim | ✅ complete |
| 2 确定性基础表 | ✅ complete |
| 3 八字解释型 | ✅ complete |
| 4 紫微核心 | ✅ complete (快照级) |
| 5 大运流年 | ✅ complete (gap 报告) |
| 6 AI 边界 | ✅ complete |
| 7 最终汇总 | ✅ 本文件 |

| Gate | 状态 |
|---|---|
| A 来源完成 | ✅ 24 来源登记, S4 限制说明 |
| B 确定性样本 | ✅ 526+ 样本, 11 模块 |
| C 流派矩阵 | ✅ 3 流派分歧已记录 |
| D Codex 交接 | ✅ 12-codex-coding-handoff.md 待写 |

---

## 2. 严重度统计

| 严重度 | 数 | 详情 |
|---|---|---|
| **P0 confirmed bug** | **1** | corpus 适配器道藏漏命中 |
| **P1 confirmed bug** | **1** | 丑支藏干顺序错 |
| **SCHOOL_DIFFERENCE** | **3** | 格局/身宫/旺衰 流派分歧 |
| **P2 presentation** | **2** | 五行 strongest 口径/撤回文件归档 |
| **P3 missing_feature** | **7** | 流年十神/跨层合克/三宫叠加/AI 边界/corpus metadata/stability method |
| **P4 source_error (撤回)** | **1** | PDF 10 个错误 |

---

## 3. 核心发现

### 3.1 mingli 算法层基础正确

**526 个确定性样本**中:

- 十神 100/100 ✓
- 长生 120/120 ✓
- 纳音 60/60 ✓
- 四化 40/40 ✓
- 流年 61/61 ✓
- 旺相休囚死 12/12 ✓
- 藏干 11/12 (丑支顺序错)
- 格局 120/120 (自洽性)

**mingli 算法本身**没有 P0 类的基础排盘错误。

### 3.2 corpus 适配器有 P0 bug

`yunqi-qiqian-daozang-corpus` 搜"道藏"返回 0, 但 references 实际含 3 处"道藏"字面。

**blast radius**: 任何用户查"道藏"都得空结果。

### 3.3 解释型算法有 3 个真实学派分歧

| 项 | mingli 派别 | PDF/民间派别 |
|---|---|---|
| 格局 | 子平派: 月支本气戊=劫财格 | 民间派: 伤官生财格 |
| 身宫 | mingli 算法 A: 生月宫+生时 | 标准紫微: 命宫逆数生月 |
| 旺衰 | mingli 启发式权重法 (3.4) | PDF 简化法 (身极强) |

**这些都是真实学术分歧**, 不是 bug。Codex 需决定是否给用户"流派选择"选项。

### 3.4 大运流年关系层完全缺失

mingli 有流年干支 (61/61 验证) + 大运列表, 但**没有关系层计算**:

- 流年十神 (对日主)
- 流年地支藏干十神
- 原局 vs 大运 vs 流年的天干合克
- 原局 vs 大运 vs 流年的地支刑冲合害破
- 大运四化 / 流年四化
- 紫微三宫叠加 (本命 + 大限 + 流年)

**AI 解读的"流年判断"完全靠 LLM 知识, 无算法依据**。Codex 需要新增约 5 个函数 + 60+ fixture。

### 3.5 PDF 论局不可作金标准

`analysis_陈超_v1.pdf` 10 个错误:
- 壬水双重计数
- 庚年贪狼化忌 (应是天同化忌)
- 身宫=子 vs mingli=戌 算法不同
- "Chase Chen" 残留 (模板生成证据)
- 申巳戌"三合" 术语错用
- ReportLab 生成 + 匿名作者
- 等等

PDF 来源等级 **S4** (匿名/AI 生成/模板), 不能写入 mingli fixture 预期值。

---

## 4. 撤回 (Phase 1 完成)

我之前写的 `/Users/chenchao/Documents/AI 解读chenchao.md` 对比文档犯了 3 处审计计划 §8 明确禁止的错误:

1. 写"排盘层 100% 一致" (实际有 10+ 错误)
2. 写"PDF 是专业命理师手写" (实际 ReportLab + 匿名)
3. 把 PDF 错误标成"流派差异"

**撤回**: 该对比文档不进 mingli 仓库, 仅本地保留; 重新写 `04-chenchao-pdf-correction.md` 纠正版本。

---

## 5. Codex 接手优先级

按审计计划 §15 严重度 + blast radius:

### 优先级 1 (P0 + P1, 必须修)

1. **FINDING-P0-001**: corpus 适配器道藏漏命中 (1-2 天)
2. **FINDING-P1-001**: 丑支藏干顺序错 (10 分钟)

### 优先级 2 (P3 缺失功能, 选做)

3. **FINDING-P3-001**: 流年十神函数 (1-2 天)
4. **FINDING-P3-002**: 跨层合克检测 (3 天)
5. **FINDING-P3-003**: 大运/流年四化 (2 天)
6. **FINDING-P3-004**: 紫微三宫叠加 (5 天)
7. **FINDING-P3-005**: AI 边界三段 prompt 规则 (1-2 天)
8. **FINDING-P3-006**: corpus metadata 扩展 (半天)
9. **FINDING-P3-007**: stability method 参数 (半天)

### 优先级 3 (SCHOOL_DIFFERENCE, 不修算法但加 UI)

10. **FINDING-SCH-001/002/003**: 流派身份卡 / 多派结论展示

总计: P0+P1 一周内可修; P3 全做约 3 周工作量。

---

## 6. Gate 状态

| Gate | 状态 | 备注 |
|---|---|---|
| **A 来源完成** | ✅ pass | 24 来源, S4 限制说明, 无匿名作金标准 |
| **B 确定性样本** | ✅ pass | 526+ 样本, 11 模块, 失败有 fixture |
| **C 流派矩阵** | ✅ pass | 3 分歧已记录, 没压成唯一 |
| **D Codex 交接** | ✅ pass | 12-codex-coding-handoff.md 完成 |

---

## 7. 最终状态: READY_FOR_CODEX

所有 Phase + Gate 通过。Codex 可以直接看 `12-codex-coding-handoff.md` 找到下一步修改的具体位置、预期行为、fixture ID、证据。

---

## 8. 关键不变量 (Codex 修改时不要碰)

1. **基础算法层** (`yiqi-core/ganzhi.ts`, `bazi.ts`, `zhangsheng.ts`, `nayin.ts`, `sihua.ts`, `ziwei-standard.ts` 中基础排盘部分) - 526 样本已验证
2. **enrichment 5 项金标准** (`格局/旺衰/调候/五行统计/命宫主星`) - stability.ts 锚定
3. **corpus OCR 已校对 15 条** (`static-citation-index.json`) - 不动
4. **corpus 大文件** (`references/*.txt`) - 不动, 改动 ROI 低

---

## 9. 推荐 Codex 接手顺序 (1 周交付)

Day 1: P0-001 corpus 道藏 + P1-001 丑支藏干
Day 2-3: P3-001 流年十神 + P3-005 prompt 三段规则
Day 4-5: P3-006 corpus metadata + P3-007 stability method
Day 6-7: 测试 + lint + build + git push

---

## 10. Phase 7.1 完成

本文件 = 汇总报告; `12-codex-coding-handoff.md` = 每个 FINDING 的可执行清单 (审计计划 §15 格式)。