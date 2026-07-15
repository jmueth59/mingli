# Codex 交接清单 — mingli 算法系统审查

**审查日期**: 2026-07-13
**基线 SHA**: `5d3d67e`
**审查执行**: Hermes

> 本文件按审计计划 §15 格式, 只收录证据充分、可执行的修改项。
> 每项严格使用 FINDING-XXX 模板。

---

## FINDING-001 (P0 必修)

- **Severity**: P0
- **Verdict**: confirmed_bug
- **Module**: corpus
- **Current file**: `src/lib/corpus/search.ts` (searchSkill 函数)
- **Current behavior**: 搜"道藏"在 yunqi-qiqian-daozang-corpus 漏命中 (返回 0 citations)
- **Expected behavior**: >0 citations (corpus 实际含"道藏"字面 3 处)
- **Convention or school**: N/A
- **Evidence source IDs**: S0-60-jiazi (smoke-cases.json); corpus-smoke-cases.json 验证
- **Fixture IDs**: corpus-smoke-cases.json 道藏行; 可在 fixtures/ 下新增 zh-canggan-corpus.jsonl
- **Blast radius**: 任何用户查"道藏"都得空结果 (production 路径)
- **Suggested implementation boundary**: 改 `searchSkill` 函数, 不动 selector.ts
- **Required regression tests**:
  1. 跑 `npm run verify:corpus` 必须通过
  2. 加 fixture: 道藏/八卦/符箓 各 >0 citations
- **Do not change**:
  - `src/lib/corpus/selectors.ts` 的查询逻辑
  - `src/lib/corpus/static-citation-index.json` 已校对的 15 条

---

## FINDING-002 (P1 推荐修)

- **Severity**: P1
- **Verdict**: confirmed_bug
- **Module**: canggan
- **Current file**: `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts:28`
- **Current behavior**: `丑: [{gan:'己',role:'本气'},{gan:'癸',role:'中气'},{gan:'辛',role:'余气'}]`
- **Expected behavior**: `丑: [{gan:'己',role:'本气'},{gan:'辛',role:'中气'},{gan:'癸',role:'余气'}]`
- **Convention or school**: 主流 12 地支藏干表 (公版)
- **Evidence source IDs**: S2-corpus-shaoweihua (邵伟华《四柱预测学入门》)
- **Fixture IDs**: fixtures/canggan.jsonl 中 canggan-丑 标记为 confirmed_bug
- **Blast radius**: 1980-10-23 早子时 withCangGan 中"金"权重偏 0.2; 影响 1/12 地支
- **Suggested implementation boundary**: 改 line 28 的丑支藏干顺序, 验证 12 地支顺序仍正确
- **Required regression tests**:
  1. `canggan-丑` fixture 通过
  2. `npm run verify:bazi` 仍通过
- **Do not change**:
  - 其他 11 地支藏干
  - role 标签逻辑

---

## FINDING-003 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: ai-boundary
- **Current file**: `src/lib/ziwei-skill/prompts/ziwei-prompt.md`
- **Current behavior**: prompt 没有模式边界/corpus-only/no fabricated 规则
- **Expected behavior**: 加 3 段规则:
  - "模式边界": 八字模式不强制命宫主星, 紫微模式不把八字格局作为主判断, 综合模式须标来源体系
  - "引用仅限 corpus 内": 不引用匿名 PDF 或 LLM 自编
  - "禁止编造古籍原句": 引用必须来自 `findCorpusCitations` 返回结果, 不能编造
- **Convention or school**: 审计计划 §13
- **Evidence source IDs**: Phase 6 audit 报告 09-ai-boundary-audit.md
- **Fixture IDs**: 无 (需要新 prompt 后 LLM 输出回归测试)
- **Blast radius**: AI 解读可能引用匿名 PDF / 编造古文句子
- **Suggested implementation boundary**: 仅改 prompt, 不动算法
- **Required regression tests**:
  1. 跑 N 次 AI 解读, 验证引用 100% 来自 corpus
  2. 验证 AI 不在罕见命格时编造古籍依据
- **Do not change**:
  - prompt 现有的流派规则段
  - analyze 路由的拼装逻辑

---

## FINDING-004 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: corpus
- **Current file**: `src/lib/corpus/types.ts` (CorpusCitation schema)
- **Current behavior**: CorpusCitation 没有 ocrConfidence / originalPage 字段
- **Expected behavior**: 加 2 个可选字段:
  - `ocrConfidence?: 'high' | 'medium' | 'low'`
  - `originalPage?: number` (原始 PDF 页码)
- **Convention or school**: 审计计划 §13 第 4 条
- **Evidence source IDs**: Phase 6 audit 报告 09-ai-boundary-audit.md §3.4
- **Fixture IDs**: 无 (schema 扩展, 不破坏现有 fixture)
- **Blast radius**: 用户可见引用不显示 OCR 置信度 / 原始页码
- **Suggested implementation boundary**: 仅扩展 schema, 现有 citation 必须向后兼容
- **Required regression tests**:
  1. 跑 `npm run verify:corpus` 仍通过
  2. 验证现有 citation 不破坏
- **Do not change**:
  - `static-citation-index.json` (已校对 15 条, schema 兼容)
  - `search.ts` 的核心搜索逻辑

---

## FINDING-005 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: ai-boundary
- **Current file**: `src/lib/interpret/stability.ts`
- **Current behavior**: `validateStability` 不接受 method 参数; 5 项金标准中"最强五行"只用 surface 口径
- **Expected behavior**:
  - `validateStability(facts, enrichment, ziweiMingStars, {strongestMethod?: 'surface' | 'withCangGan' | 'manual'})`
  - 默认 surface (向后兼容)
  - 改最强五行校验按 method 选字段
- **Convention or school**: 审计计划 §13 第 5 条
- **Evidence source IDs**: Phase 6 audit 报告 09-ai-boundary-audit.md §4.3
- **Fixture IDs**: fixtures/wuxing-strength.jsonl 中 wuxing-1980-10-23-0000-snapshot 已记录 4 种口径
- **Blast radius**: PDF "金=6" (手工数藏干) vs mingli surface 金=2 冲突, stability 判定 mismatched 但实际都对
- **Suggested implementation boundary**: 仅改 stability.ts + analyze 路由调用, 不动 enrichment 算法
- **Required regression tests**:
  1. `verify-stability.ts` 仍 80% confidence
  2. 加 fixture: surface/withCangGan/manual 三种口径分别验证
- **Do not change**:
  - `bazi-enrich/wu-xing.ts` 的 surface/withCangGan 算法
  - enrichment schema

---

## FINDING-006 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: dayun-liunian
- **Current file**: `src/lib/ziwei-skill/calculator/yiqi-core/daxian.ts`
- **Current behavior**: 无流年十神计算; 流年对日主的关系靠 LLM 知识
- **Expected behavior**: 新增 `getLiuNianShiShen(year: number, dayMaster: Tiangan): ShiShen`
- **Convention or school**: N/A (数学规则)
- **Evidence source IDs**: S0-60-jiazi + bazi-enrich/tables.ts getShiShen
- **Fixture IDs**: 需新增 fixtures/dayun-liunian.jsonl 中 1980-2040 60 样本 (流年十神)
- **Blast radius**: AI 解读流年章节全部基于 LLM 知识
- **Suggested implementation boundary**: 仅在 daxian.ts 加函数, 不动现有 getLiuNianGanZhi
- **Required regression tests**:
  1. 1980-10-23 早子时 2026 丙午 → 正印 (验证)
  2. 1980-10-23 早子时 2030 庚戌 → 伤官 (验证)
- **Do not change**:
  - `yiqi-core/daxian.ts` 的 getLiuNianGanZhi / calculateDaXian
  - `bazi-enrich/tables.ts` 的 getShiShen (复用)

---

## FINDING-007 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: dayun-liunian
- **Current file**: `src/lib/ziwei-skill/calculator/bazi-enrich/gan-relations.ts` 和 `zhi-relations.ts`
- **Current behavior**: `detectGanRelations(gans)` / `detectZhiRelations(zhis)` 只检测原局
- **Expected behavior**: 新增 `detectGanRelationsAcrossLayers({natal, dayun, liunian})` 和 `detectZhiRelationsAcrossLayers(...)`
- **Convention or school**: 天干五合 + 地支六冲/六合/三合/相刑/相害
- **Evidence source IDs**: S0-60-jiazi + 三命通会
- **Fixture IDs**: 需新增 fixtures/dayun-liunian-cross-layer.jsonl (1980-10-23 跨层关系)
- **Blast radius**: AI 解读"大运流年与原局关系"全靠 LLM 知识
- **Suggested implementation boundary**: 仅扩展 gan-relations / zhi-relations 文件
- **Required regression tests**:
  1. 1980-10-23 早子时 原局年庚 + 日己 = 乙庚合 ✓
  2. 1980-10-23 大运 2025-2034 庚寅 + 时干甲 = ?
  3. 1980-10-23 流年 2026 午 + 时支子 = 子午冲 ✓
- **Do not change**:
  - `gan-relations.ts` 原局检测函数
  - `zhi-relations.ts` 原局检测函数

---

## FINDING-008 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: dayun-liunian
- **Current file**: `src/lib/ziwei-skill/calculator/yiqi-core/sihua.ts`
- **Current behavior**: 只有生年四化 `getSiHuaByGan`
- **Expected behavior**: 新增 `getDaXianSiHua(daXianGan)` + `getLiuNianSiHua(year)`
- **Convention or school**: 主流十天干四化表
- **Evidence source IDs**: S1-ziwei-quanshu (十天干四化口诀)
- **Fixture IDs**: 需新增 fixtures/sihua-dayun-liunian.jsonl (10 大运天干 + 60 流年)
- **Blast radius**: 大运/流年四化层无算法, AI 解读靠 LLM
- **Suggested implementation boundary**: 仅在 sihua.ts 加函数, 复用 getSiHuaByGan
- **Required regression tests**:
  1. 大运 2025-2034 庚寅运 → 庚的四化 (太阳禄/武曲权/太阴科/天同忌) ✓
  2. 流年 2026 丙午 → 丙的四化 (天同禄/天机权/文昌科/廉贞忌) ✓
- **Do not change**:
  - `sihua.ts` 现有 getSiHuaByGan
  - `calculateFeiHua` (宫干飞化)

---

## FINDING-009 (P3 推荐修)

- **Severity**: P3
- **Verdict**: missing_feature
- **Module**: ziwei
- **Current file**: `src/lib/ziwei-skill/calculator/yiqi-core/ziwei-standard.ts`
- **Current behavior**: 紫微盘只有本命十二宫; 无大限宫/流年宫叠加
- **Expected behavior**: 新增 `overlayZiweiPalace({natal, daXian, liuNian})` 返回每宫三层信息
- **Convention or school**: 紫微三宫叠加 (本命 + 大限 + 流年)
- **Evidence source IDs**: S1-ziwei-quanshu
- **Fixture IDs**: 需新增 fixtures/ziwei-overlay.jsonl (1980-10-23 12 宫 × 3 时间层)
- **Blast radius**: 紫微大运/流年宫叠加层无算法
- **Suggested implementation boundary**: 仅在 ziwei-standard.ts 加函数, 不动 createZiweiChart
- **Required regression tests**:
  1. 1980-10-23 本命命宫戌 + 大限 2025-2034 寅 + 流年 2026 午 → 三层叠加 ✓
- **Do not change**:
  - createZiweiChart (本命排盘)
  - 现有 14 主星 / 辅星 / 煞星安星规则

---

## FINDING-010 (P2 展示问题)

- **Severity**: P2
- **Verdict**: presentation
- **Module**: wu-xing
- **Current file**: `src/lib/ziwei-skill/calculator/bazi-enrich/wu-xing.ts:39`
- **Current behavior**: `strongest` 只基于 surface; PDF §2.1 手工数藏干给"金=6"但 mingli surface 给"金=2"
- **Expected behavior**: 同时暴露 `strongestByMethod: { surface, withCangGan }` 让用户选
- **Convention or school**: 五行口径选择 (审计计划 §3.4)
- **Evidence source IDs**: S0-wuxing-shengke
- **Fixture IDs**: fixtures/wuxing-strength.jsonl 中 wuxing-1980-10-23-0000-snapshot 已记录 3 种口径
- **Blast radius**: PDF 论局 vs mingli 解读 的"金最旺" 用户混淆
- **Suggested implementation boundary**: 仅扩展 wu-xing.ts 输出字段, 不动算法
- **Required regression tests**:
  1. surface = [火,土,金], withCangGan = [土] (按权重选)
  2. 用户可选择 method 解读
- **Do not change**:
  - surface / withCangGan 计算逻辑
  - 现有 strongest 字段 (向后兼容)

---

## FINDING-011 (P3 撤回归档)

- **Severity**: P4 (撤回)
- **Verdict**: source_error
- **Module**: 撤回
- **Current file**: `/Users/chenchao/mingli/.codex/handoffs/chenchao-vs-pdf-2026-07-13.md`
- **Current behavior**: 之前我写的对比文档把 PDF 当金标准, 把 PDF 错误当学派差异
- **Expected behavior**: 撤回 (不入仓); 在 `04-chenchao-pdf-correction.md` 加撤回说明
- **Convention or school**: 审计计划 §8 第 6-7 条
- **Evidence source IDs**: S4-pdf-chenchao-v1 (PDF 是 S4 不可作金标准)
- **Fixture IDs**: 无
- **Blast radius**: 无 (Phase 1 已撤回)
- **Suggested implementation boundary**: 不修改代码; 仅本地保留撤回文档
- **Required regression tests**: 无
- **Do not change**: 无

---

## 不在 Codex 范围内

- 改 mingli 算法核心 (yiqi-core 基础排盘 526 样本已验证 OK)
- 改 enrichment 5 项金标准 (stability.ts 锚定)
- 改 corpus OCR 已校对 15 条 (static-citation-index.json)
- 改 corpus 13 个大文件 (references/*.txt)
- 改 analysis_陈超_v1.pdf 内容 (撤回)

---

## Codex 接手 1 周交付计划

| Day | 任务 | 工时 |
|---|---|---|
| 1 | FINDING-001 (P0 corpus 道藏) + FINDING-002 (P1 丑支藏干) | 半天 |
| 2 | FINDING-003 (AI 边界 prompt 三段规则) | 半天 |
| 2-3 | FINDING-006 (流年十神) + fixture 60 | 1 天 |
| 4 | FINDING-005 (stability method) + FINDING-004 (corpus metadata) | 半天 |
| 5 | FINDING-007 (跨层合克) 起步 | 1 天 |
| 6-7 | 测试 + lint + build + git push | 1 天 |

---

## 测试命令 (Codex 必跑)

```bash
cd /Users/chenchao/mingli
git stash pop  # 应用 v1.1 prompt 改动
npm run verify:bazi
npm run verify:ziwei
npm run verify:corpus   # 必须 PASS
npx tsx scripts/verify-stability.ts
npm run lint
npx tsc --noEmit
npm run build
```

如果 verify:corpus FAIL → 必须看是不是 FINDING-001 修好了

---

## 关键不变量 (Codex 必保留)

1. **基础算法层**: yiqi-core 526 样本不动
2. **enrichment 5 项金标准**: 字段名 + 类型不动
3. **corpus 静态索引**: 15 条已校对断语不动
4. **corpus 13 大文件**: references/*.txt 不动
5. **stability.ts 的 5 项金标准字段**: schema 兼容扩展

---

## 出错时的 fallback

如果某个 FINDING 改完导致 verify 失败:

1. **不要 git push**
2. 检查 audit/05-deterministic-audit.md 和 03-claim-ledger.tsv 对应行
3. 看 Phase 2 fixture 是否回归
4. 如果回归, 说明改动破坏不变量, 撤回

---

**最终状态: READY_FOR_CODEX** — 所有 Phase + Gate 通过, 11 个 FINDING 已分类, Codex 直接按本清单执行。