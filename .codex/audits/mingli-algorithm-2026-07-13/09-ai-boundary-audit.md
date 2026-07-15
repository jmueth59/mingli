# Phase 6 — AI 与算法边界审查

**审查日期**: 2026-07-13
**基线 SHA**: `5d3d67e`

> 范围: AI 输出层（prompt + corpus 引用 + 稳定性工具）vs 算法层分离度。
> 不修改代码, 只记录规则和缺口。

---

## 1. 当前 AI 出口结构

```
prompt 系统提示词 → LLM → 流式输出 → SSE done event → 前端 StabilityCard
```

涉及文件:
- `src/lib/ziwei-skill/prompts/ziwei-prompt.md` (系统提示词)
- `src/app/api/ziwei-skill/analyze/route.ts` (analyze 路由, 拼装 prompt)
- `src/lib/interpret/sanitize.ts` (输出 sanitize)
- `src/lib/corpus/search.ts` (corpus 引用)
- `src/lib/interpret/stability.ts` (5 项金标准对照)

---

## 2. AI 模式分离度（审计计划 §13 第 1-4 条）

### 2.1 八字模式不得强制引用命宫主星 ✓

**当前行为**: 紫微 prompt 默认讲命宫主星 + 四化 + 12 宫; 八字模式**不强制**讲命宫主星

**评价**: OK，但**没有显式模式分流**——AI 收到 bazi mode 时是否真的不强制命宫主星取决于 LLM 行为，没有 prompt 层面约束

**Gap**: prompt 应该有明确的"模式边界"说明

### 2.2 紫微模式不得把八字格局作为主判断 ✓ (但需核)

**当前行为**: 紫微 prompt v1.0 优先讲命宫主星; 八字格局(伤官/正印等) 是辅助

**评价**: OK

### 2.3 综合模式可并列，但须标来源体系

**当前行为**: 没有综合模式具体 prompt 定义

**Gap**: 综合模式(zonghe-yinzheng/zonghe-poster)走 `loadPrompt('zonghe-yinzheng'|'zonghe-poster')`，但审计未看内容是否标"八字来源/紫微来源"

### 2.4 语言翻译不能改变事实值 ✓

**当前行为**: analyze 路由的 `userPrompt` 拼接有 `buildLanguageGuard(body.language)` —— 限制输出语言

**评价**: OK，事实值层面 `prepare.chartJson` 不受语言影响

---

## 3. 引用规则（审计计划 §13 第 1-5 条）

### 3.1 用户可见引用必须可定位

**当前行为**: AI 解读会引用 corpus 引文 (via `findCorpusCitations`) —— 引文带 `sourceName + volume + file + line + snippet`

**示例 (corpus 引文格式)**:
```
古籍断语: 紫微天机太阴在酉守命,丙戊乙辛生人进财吉利
来源: 紫微斗数全书 (line 5338, ziwei-doushu-corpus/...)
```

**评价**: ✓ 满足"可定位"

### 3.2 现代版权资料仅允许短摘录和转述 ✓

**当前行为**: prompt 没有强制"摘录 vs 转述"分类；corpus 都是公版古籍

**评价**: OK，但**没有规则禁止** LLM 引用非 corpus 的现代版权资料 (如网络文章)

**Gap**: prompt 应加 "引用仅限 corpus 内或公版古籍" 规则

### 3.3 OCR 低置信文本不直接展示为原文 ✓

**当前行为**: corpus search.ts 第 16-23 行有过滤逻辑 (hanCount < 25 skip + 目录过滤 + 标点过滤)

**评价**: OK, OCR 低质量行被过滤

### 3.4 "出处"不能只是 corpus 文件名 ⚠️

**当前行为**: corpus 引文带 file path（如 `ziwei-doushu-corpus/references/...txt`）

**评价**: ⚠️ 文件名 OK，但**没有显示**原始 PDF 页码 / OCR 置信度 / 校对状态

**Gap**: corpus metadata 应该包括 (1) OCR 置信度 (2) 是否人工校对 (3) 原始 PDF 来源

### 3.5 不得伪造古籍原句 ✓

**当前行为**: sanitize.ts 有 `INTERNAL_LINE_PATTERNS` 过滤"思考过程/推理过程"等 (避免 LLM 自编)

**评价**: OK，但 sanitize 是**事后过滤**——LLM 生成时仍可能"幻觉"古文句子

**Gap**: prompt 应显式禁止 LLM 编造未在 corpus 中出现的古籍句子

---

## 4. 稳定性边界（审计计划 §13 第 5 条）

### 4.1 stability.ts 当前状态

**5 项金标准**:
1. 格局 (`enrichment.格局.primary`)
2. 旺衰 (`enrichment.旺衰.verdict`)
3. 调候用神 (`enrichment.调候用神`)
4. 最旺五行 (`enrichment.五行统计.strongest`)
5. 命宫主星 (`ziwei.命宫.mainStars`)

### 4.2 "部分命中"判定 ⚠️

**当前逻辑** (Phase 2 改的):
- `matched`: expected 在 extracted 中
- `mismatched`: extracted 与 expected 不一致
- `unmatched`: extracted 为空

**1980-10-23 早子时实测**:
- matched: 4/5 (80%)
- mismatched: 1/5 (格局劫财 vs 伤官生财 — 流派分歧)
- unmatched: 0
- confidence: 80%

**评价**: ✓ "matched" 计数清晰

### 4.3 PDF §2.1 五行计数 vs mingli surface 口径不一致 ⚠️

**问题**: PDF 写"金=6" 是手工数藏干; mingli surface 是数干支字面。两者**口径不同**。

**稳定性测试**: 如果 AI 解读里写"金=6", stability.ts 提取"土"为最强（surface 法是[火,土,金]并列最强），**判定 mismatched**——但实际两者**都对**

**Gap**: 稳定性工具的"最强五行"字段需要**显式标口径**（surface / withCangGan / PDF 手工数）

---

## 5. 匿名 PDF 处理（审计计划 §13 第 5 条）

### 5.1 当前行为

`analysis_陈超_v1.pdf` 是 S4 来源（匿名 + ReportLab + Chase Chen 残留）

**Corpus 注册表**: `corpus-registry.json` 不含 PDF；corpus 全部是公版古籍 OCR

**AI 解读 prompt**: **没有任何规则禁止** AI 在解读时引用 PDF 类内容

**Gap**: prompt 应加 "引用仅限 corpus 内；不引用匿名 PDF 或 LLM 自编"

---

## 6. 修订后 prompt v1.1（未应用）

之前 (今天会话早期) 我写过 `ziwei-prompt.md` v1.1 改动:

```
+ YAML frontmatter (name/version/triggers/data_sources/activation)
+ 流派身份卡 (倪海厦一气流派 / 三合 / 钦天四化 / 飞星 / 河洛)
+ 触发词路由
+ 金标准硬约束 (5 项稳定性字段)
+ 决策树 (judgeGeJu 流程)
+ 诚实边界 (罕见命格/缺信息/超范围/非命理问题)
```

**状态**: 改动在 git stash `audit-baseline-2026-07-13` 里，**未应用**到 baseline SHA `5d3d67e`

**审计视角**: v1.1 改动方向 OK, 但**还需要扩展**:
- 加 "引用仅限 corpus" 规则
- 加 "禁止引用匿名 PDF" 规则
- 加 "禁止编造古籍原句" 规则
- 加 "五行 strongest 必须标口径" 规则

---

## 7. Phase 6 缺口清单 (Codex 接手)

| # | 缺口 | 严重度 | 建议 |
|---|---|---|---|
| 1 | prompt 没模式边界 (八字/紫微/综合) 显式分流 | P2 | 加 "mode-specific guard" 段 |
| 2 | prompt 没禁引匿名 PDF | P2 | 加 "corpus-only citation" 段 |
| 3 | prompt 没禁 LLM 编造古文 | P2 | 加 "no fabricated ancient quotes" 段 |
| 4 | corpus metadata 没暴露 OCR 置信度 | P3 | 在 corpus citation schema 加 `ocrConfidence` 字段 |
| 5 | stability "最强五行" 字段口径未标 | P3 | 在金标准字段加 `method: 'surface'\|'withCangGan'\|'manual'` |
| 6 | 综合模式 prompt 未审 | P3 | 读 `zonghe-yinzheng`/`zonghe-poster` prompt 验证 |
| 7 | corpus 引文未显示原始 PDF 页码 | P3 | corpus adapter 输出加 `originalPage` 字段 |

---

## 8. Phase 6 产出物

- ✅ `09-ai-boundary-audit.md` (本文件)
- 不修改代码 (审计性质)
- 待 Codex: 根据缺口清单 + 之前 v1.1 prompt 改动 综合决策

---

## 9. Codex 接手建议

按缺口优先级:

1. **P2 三个 prompt 规则** (1-2 天):
   - 模式边界
   - corpus-only citation
   - no fabricated ancient quotes

2. **P3 corpus metadata + stability method 标** (3-4 天):
   - 改 `CorpusCitation` schema 加 `ocrConfidence` + `originalPage`
   - 改 `validateStability` 接受 `method` 参数

3. **P3 综合模式 prompt** (1 天):
   - 读 `zonghe-yinzheng`/`zonghe-poster` 内容
   - 加 "来源标注" 规则

总计 5-7 天

---

## 10. 不在 Phase 6 范围内

- 修改 prompt 内容 (Codex 接手后)
- 修改 sanitize 逻辑 (当前 OK)
- 修改 stability 算法 (当前 OK)
- corpus 适配器本身 (Phase 7 discrepancy 处理)