# Corpus 三方校对审计最终裁定

日期：2026-07-15
比对对象：Hermes 治理产物、Grok 独立审计、Mingli 当前代码
本次性质：只读复核；未修改生产代码，未提交、未推送、未部署。

## 1. 总结

```text
HERMES_READY_FOR_REVIEW: yes
GROK_READY_FOR_CODEX_COMPARISON: yes
RULES_READY_FOR_PRODUCTION: no
CODE_FIXES_REQUIRED_BEFORE_RULE_IMPORT: yes
```

Grok 的主要 P0 结论经代码核对成立；Hermes 产物当前不能作为测试金标准或运行时规则源。

最优先的问题不是导入更多资料，而是修复已经影响现有功能的阴干十神错误，并建立可以检测这些错误的穷举测试。

## 2. 三方一致结论

以下问题由 Hermes 原始文件、Grok 审计和 Codex 独立解析共同确认：

1. `07-rule-card-drafts.yaml` 实际 27 条，不是 29 条。
2. 实际 Tier 分布为 A13/B7/C7，不是 A14/B6/C6。
3. `BAZI-SHISHEN-001` 己日主映射错误。
4. `BAZI-SHISHEN-002` 庚日主映射错误，且标题误写“庚土”。
5. `BAZI-SANHE-001` 漏掉申子辰水局。
6. `02-source-register.tsv` 存在 13/14 列错位、复合 grade 和复合 source ID。
7. `05-conflict-register.tsv` 的 CONFLICT-001 缺列，CONFLICT-007 字段错位。
8. 14 个 golden case 全部必须保持 `usable_as_gold=false`。
9. 大六壬、六爻、中医、道藏和现代课程不能越权成为八字/紫微排盘事实源。

## 3. 确认的代码错误

### P0：简化八字路径阴干十神系统性错误

文件：

```text
src/lib/bazi/bazi.ts:145-171
```

`tenShen()` 只用日主五行选择一张阳干表，因此：

- 乙日误用甲日表。
- 丁日误用丙日表。
- 己日误用戊日表。
- 辛日误用庚日表。
- 癸日误用壬日表。

影响调用链：

```text
/api/bazi/cast
naming/suggest
yinyuan/red
fengshui/bazi
```

实测现有基准案例 `1979-05-04 06:00 男` 为辛日主：

```text
己：当前正印，正确偏印
丁：当前正官，正确七杀
乙：当前正财，正确偏财
戊：当前偏印，正确正印
癸：当前伤官，正确食神
辛：当前劫财，正确比肩
```

这是当前生产数据错误，不是仅有代码风格问题。

### P1：藏干顺序分叉

正确基准表当前位于：

```text
src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts
```

分叉位置：

```text
src/lib/bazi/bazi.ts
  丑：己癸辛，应为己辛癸
  巳：丙戊庚，应为丙庚戊

src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts
  丑：己癸辛，应为己辛癸

src/lib/zhouyi/wangshuai.ts
src/lib/zhouyi/time-factor.ts
  丑：己癸辛，应规范为己辛癸
```

影响分级：

- `src/lib/bazi/bazi.ts`：会显示错误的藏干顺序；本气仍在首位，因此 `branchStar` 暂未错。
- `yiqi-core/bazi.ts`：会让深度页输出的丑藏干顺序错误；enrichment 计算另用正确表。
- `zhouyi/*`：当前给每个藏干相同权重，因此顺序暂不改变数值；属于数据一致性问题，不是现网 P0。

## 4. Grok 结论需要修正之处

### 4.1 真太阳时双实现不是当前调用链 P0

Grok 指出的两个实现确实不同：

```text
src/lib/solar-time.ts
  经度校正 + 均时差

src/lib/ziwei/share.ts
  仅经度校正
```

但全仓搜索确认 `formToBirthInfo()` 和 `calcTrueSolarBranch()` 当前没有调用者。`share.ts` 只对外导出分享参数函数，因此经度-only 实现目前不是活动生产路径。

真正需要后续处理的是产品路径不一致：

- `/ziwei` 使用 iztro 老路径和时辰索引，不做地点校正。
- `/ziwei-deep` 使用 yiqi-core，并强制采用经度 + 均时差；未选地点时按项目约定使用隐藏默认经度。

因此该问题调整为 P1“两个紫微产品入口采用不同时间口径”，不能简单归因于 `share.ts`。

### 4.2 Grok 主报告有一处计数笔误

`07-independent-summary.md` 写 `incomplete=6`，但其 `02-rule-card-verdicts.tsv` 实际为：

```text
correct=12
incomplete=7
incorrect=3
insufficient_evidence=1
school_dependent=4
total=27
```

Grok handoff 中写的 incomplete=7 正确。后续以 TSV 解析结果为准。

### 4.3 藏干顺序影响不能一概标为 P0

顺序必须统一，但当前不同模块对数组顺序的使用方式不同：

- 用于展示本中余时是事实错误。
- 只做无差别遍历计数时不会改变当前数值。

修复时仍统一数据，但测试应分别验证“顺序语义”和“数值结果”，不能把两者混为一类。

## 5. Hermes 错误裁定

### 事实错误

- 两张十神 Tier A 卡错误。
- 三合 Tier A 卡不完整。
- 三刑卡引用大六壬资料支撑八字事实，证据越界。

### 结构错误

- 规则数、Tier 数、来源数统计错误。
- 来源 TSV 行宽错误。
- 冲突 TSV 行宽和字段语义错误。
- 复合 grade、复合 source ID 破坏机器校验。

### 治理错误

- 错误规则仍标 `high confidence + confirmed_consensus`。
- 主流四化表标为无争议 S0，同时又登记 edition conflict。
- OCR 不合格的曾仕强资料仍进入候选案例和风水规则来源。

Hermes 的目录结构和路由框架可保留，但内容必须重新通过解析器和事实测试。

## 6. 仍然证据不足

以下问题不得在本轮写成唯一算法规则：

- 半刑是否作为独立论断。
- 六合的合化条件和化气成立条件。
- 早晚子时换日流派。
- 真太阳时默认启用策略。
- 格局判定优先级。
- 调候十干十二月表的版本差异。
- 六亲取象口径。
- 大运起运算法变体。
- 非主流紫微四化版本。
- 14 个 golden case 候选。

## 7. 当前验证结果

实际执行：

```text
npm run verify:bazi       PASS
npm run verify:ziwei      PASS
npm run verify:ziwei-ai   PASS
npm run verify:corpus     FAIL
npx tsc --noEmit          PASS
```

`verify:corpus` 失败原因：

```text
expected hit for mianxue-corpus / 夫妻宫
```

已有 `verify:bazi` 和 `verify:ziwei` 虽然通过，但没有覆盖阴干十神和藏干顺序，因此不能证明上述事实正确。

## 8. 最终编码顺序

### Batch 1：先修现有生产错误

1. 给十神建立 10×10 共 100 组穷举测试。
2. 让 `src/lib/bazi/bazi.ts` 使用完整日干阴阳十神规则。
3. 增加至少一个阴干真实案例回归，覆盖 API 使用的数据结构。
4. 统一丑、巳藏干顺序。
5. 验证八字、起名、姻缘、风水调用链没有输出回归。

### Batch 2：建立治理门禁

1. 新增 `scripts/verify-corpus-governance.ts`。
2. 校验 TSV 行宽、枚举、唯一 ID、引用完整性和汇总计数。
3. 校验 YAML/JSONL 结构。
4. 当前 Hermes 产物必须按预期失败，不能伪装成绿色。

### Batch 3：锁定确定性矩阵

1. 藏干 12 支顺序。
2. 六合、六冲、六害。
3. 四组三合和四组三会。
4. 三刑只锁定分组，不锁定争议名称或半刑解释。
5. 十二长生 120 组、纳音 60 组。
6. 四化测试带 `edition=mainstream_mingli`，不标无版本 S0。

### Batch 4：紫微双入口对账

1. 对 `/ziwei` iztro 与 `/ziwei-deep` yiqi-core 做同盘差异报告。
2. 对比命宫、身宫、五行局、主星、四化、大限。
3. 分开记录“引擎差异”和“真太阳时输入口径差异”。
4. 在未获得金标准前不强行统一结果。

### Batch 5：资料路由和 verified registry

只有通过 Batch 1-4 的规则，才允许从 `draft` 晋级为仓库自有 `verified` 规则。Hermes YAML 不直接加载到运行时。

## 9. 下一步

立即执行 Batch 1。该批次只修复已由公式、两套正确实现和实际案例共同证明的十神/藏干错误，不处理流派争议，不导入 corpus draft 规则。

Batch 1 完成后必须运行：

```bash
npm run verify:bazi
npm run verify:naming
npm run verify:yinyuan
npm run verify:fengshui
npm run verify:ziwei
npm run verify:ziwei-ai
npx tsc --noEmit
npm run lint
npm run build
```

## 10. 禁止范围

- 不修改支付、登录、credit、数据库或环境变量。
- 不修改 corpus 原文。
- 不把 Grok 或 Hermes 的报告直接当运行时数据。
- 不修改流派争议算法。
- 不提交、不推送、不部署，除非用户另行明确要求。
- 不覆盖工作区已有未提交修改。
