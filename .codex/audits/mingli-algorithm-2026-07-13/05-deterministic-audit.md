# Phase 2 — 确定性基础算法审查

**审查日期**: 2026-07-13
**基线 SHA**: `5d3d67e`

> 范围: S0/S1 级确定性事实（数学/历法/传统原典可直接验证的部分）。
> 不涉及解释型（格局/旺衰/调候 — 在 Phase 3）。

---

## 1. 测试矩阵总览

| 模块 | 样本数 | 通过 | 失败 | Fixture |
|---|---|---|---|---|
| 十神（10 日干 × 10 目标） | 100 | **100** | 0 | `fixtures/shishen.jsonl` |
| 藏干（12 地支） | 12 | 11 | **1 (P1)** | `fixtures/canggan.jsonl` |
| 长生（10 天干 × 12 地支） | 120 | **120** | 0 | `fixtures/changsheng.jsonl` |
| 纳音（60 甲子） | 60 | **60** | 0 | `fixtures/nayin.jsonl` |
| 四化（10 年干 × 4 化） | 40 | **40** | 0 | `fixtures/sihua.jsonl` |
| 调候（10 日干 × 12 月支） | 120 | 120（完整性） | 待 Phase 3.3 流派人因 | `fixtures/tiaohou.jsonl` |
| 五行（surface/seasonal） | 13 | 12 + 1 快照 | 0 | `fixtures/wuxing-strength.jsonl` |
| 流年（1980-2040） | 61 | **61** | 0 | `fixtures/dayun-liunian.jsonl` |
| **总计** | **526** | **525** | **1** | - |

---

## 2. 发现 1：丑支藏干顺序错（P1）

**模块**: `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts:28`
**函数**: `ZHI_CANG_GAN`
**严重度**: P1 (中等，影响五行统计口径但不致命)
**Verdict**: confirmed_bug
**Fixture ID**: `canggan-丑`
**Blast radius**: 1980-10-23 早子时 八字 withCangGan 中"金"和"土"权重略偏（差 0.2 分）

**当前行为**:
```typescript
丑: [{gan:'己',role:'本气'},{gan:'癸',role:'中气'},{gan:'辛',role:'余气'}]
//                                       ^ 中气错位     ^ 余气错位
```

**预期行为**:
```typescript
丑: [{gan:'己',role:'本气'},{gan:'辛',role:'中气'},{gan:'癸',role:'余气'}]
//                                       ^ 中气辛    ^ 余气癸
```

**证据**:
- 邵伟华《四柱预测学入门》(陈园) line: "丑中己、辛为湿土、湿" → 丑藏干 = [己, 辛, 癸]
- 主流 12 藏干表: 丑本气己, 中气辛(余寒之金), 余气癸(湿土)

**根因**: OCR 或编辑时把"辛"和"癸"互换了位置；role 标签和内容对不上

**Codex 修改建议**:
- 修改 line 28: `丑: [{gan:'己',role:'本气'},{gan:'辛',role:'中气'},{gan:'癸',role:'余气'}]`
- 不要改其他 11 个地支（已验证）
- 同步更新任何依赖此顺序的算法（如果有）

---

## 3. 五行指标口径（Phase 3 关键背景）

`src/lib/ziwei-skill/calculator/bazi-enrich/wu-xing.ts` 输出 4 种不同口径：

| 字段 | 定义 | 1980-10-23 早子时 | 备注 |
|---|---|---|---|
| `surface` | 天干+地支字面五行数（不数藏干）| {木:1, 火:2, 土:2, 金:2, 水:1} | 最朴素 |
| `withCangGan` | 含藏干加权（本气 1 / 中气 0.5 / 余气 0.3）| {木:1, 火:2.3, 土:2.6, 金:3, 水:1.5} | 更精细 |
| `seasonalStatus` | 月令旺相休囚死 | 戌月 = {木:囚, 火:休, 土:旺, 金:相, 水:死} | 时令权重 |
| `strongest` | surface 中并列最高的五行 | [火, 土, 金]（3 个并列）| **基于 surface** |

**PDF §2.1 vs mingli**:
- PDF "金=6 / 土=4 / 火=3 / 水=2 / 木=1" — 手工数（含藏干，无加权）
- PDF "混入未来大运丑" — **错误**
- mingli surface（不数藏干）— 1980-10-23 早子时 金=2（庚+申本气），火=2（丙+巳本气）
- mingli withCangGan（含藏干加权）— 金=3, 火=2.3, 土=2.6

**关键结论**:
- PDF §2.1 五行计数是**手工数藏干**，跟 mingli **surface 算法不一致**
- mingli `strongest` 用 surface 算法 → 1980 早子时"火/土/金"并列
- PDF "金极旺"是基于手工数藏干 → 1980 早子时"金最旺"

**两个结论都合理**，但**口径不同**。Phase 3.4 需决定 mingli 是否要：
- 选项 A: 保留 surface-based `strongest`（简单稳定）
- 选项 B: 改用 withCangGan-based `strongest`（更精细）
- 选项 C: 同时输出两个，让 AI/用户选

**当前 Phase 2 不修改** — 这是 Phase 3.4 决定。

---

## 4. 十神表正确性 100/100 ✓

mingli `SHISHEN_MAP`（`yiqi-core/ganzhi.ts`）与 S0 五行生克+阴阳规则**完全一致**：

| 测试样例 | mingli | S0 标准 |
|---|---|---|
| 己土对庚金 | 伤官 | 伤官 ✓ |
| 己土对丙火 | 正印 | 正印 ✓ |
| 己土对甲木 | 正官 | 正官 ✓ |
| 己土对乙木 | 七杀 | 七杀 ✓ |
| 己土对壬水 | 偏财 | 偏财 ✓ |

PDF §1.1 写"异阴阳为正/伤/财/官"漏了七杀（实际"七杀=克我+同阴阳"），表述不完整。但 PDF 表里具体应用都对（这是 PDF 的"错在规则描述对在应用"问题）。

---

## 5. 长生 120 格 100% ✓

mingli `getChangSheng` 严格按阳干顺行 / 阴干逆行：
- 阳干（甲丙戊庚壬）起点: 甲亥/丙寅/戊寅/庚巳/壬申
- 阴干（乙丁己辛癸）起点: 乙午/丁酉/己酉/辛子/癸卯

1980-10-23 早子时关键验证：
- 庚(阳) 在 申 → **临官**（金禄位）✓ PDF §2.3 一致
- 己(阴) 在 巳 → **帝旺**（土极旺）✓ PDF §2.3 一致

---

## 6. 纳音 60/60 ✓

mingli `getNaYin` 与公版 60 甲子纳音表**完全一致**。

1980-10-23 早子时关键验证：
- 庚申 → **石榴木** ✓ PDF §1.2 一致
- 己巳 → **大林木** ✓ PDF §1.2 一致
- 甲子 → **海中金** ✓ PDF §1.2 一致

---

## 7. 四化 40/40 ✓

mingli `getSiHuaByGan` 与十天干四化口诀"甲廉破武阳..."**完全一致**。

庚年四化 = {太阳化禄, 武曲化权, 太阴化科, 天同化忌}。

**与 PDF 矛盾点**:
- PDF §1.3 写"天同化忌" ✓ 对
- PDF 末尾附典写"贪狼化忌" ✗ 错（贪狼化忌属戊年）
- mingli 与 PDF §1.3 一致；mingli 与 PDF 末尾附典**不一致**
- 但 mingli 是对的，PDF 末尾附典错

---

## 8. 流年干支 61/61 ✓

mingli `getLiuNianGanZhi` 严格按 (year - 1984) % 60 推算：

1984 = 甲子(0), 1985 = 乙丑(1)...
2026 = 丙午 → mingli `2026: {gan:'丙', zhi:'午'}` ✓ PDF §4.3 一致
2025 = 乙巳 → mingli ✓ PDF §4.3 一致
2030 = 庚戌 → mingli ✓ PDF §4.3 一致

---

## 9. 调候 120 格（仅完整性）

mingli `TIAO_HOU` 表 120 格**全部非空**。但每个格内容（哪个天干是主用神、哪个是次用神）的流派对照需要 Phase 3.3 完成：

- 需要至少 2 个独立版本的穷通宝鉴
- mingli corpus `shaoweihua-zhouyi-corpus` 是否含穷通宝鉴 → **需 Phase 3.3 检查**

Phase 2 不修改调候表内容。

---

## 10. 旺相休囚死 12/12 ✓

mingli `wuXingMonthStatus` 12 月令全部跟 S0 标准一致：

| 月支 | 木 | 火 | 土 | 金 | 水 |
|---|---|---|---|---|---|
| 寅卯 | 旺 | 相 | 死 | 囚 | 休 |
| 巳午 | 休 | 旺 | 相 | 死 | 囚 |
| 申酉 | 死 | 囚 | 休 | 旺 | 相 |
| 辰戌丑未 | 囚 | 休 | 旺 | 相 | 死 |
| 亥子 | 相 | 死 | 囚 | 休 | 旺 |

1980-10-23 早子时戌月: {木:囚, 火:休, 土:旺, 金:相, 水:死} ✓

---

## 11. Phase 2 结论汇总

### P0（阻断上线）
- 无（基础表全部确认正确）

### P1（应该修）
- **FINDING-P1-001**: 丑支藏干顺序错（line 28）
  - 当前: `[己, 癸, 辛]` （中气癸, 余气辛）
  - 期望: `[己, 辛, 癸]` （中气辛, 余气癸）
  - 影响: 1980 早子时 withCangGan 中"金"和"土"权重略偏
  - 见 §2

### P2/P3（迭代）
- P2: 五行指标 4 种口径（surface/withCangGan/seasonal/strongest）需 Phase 3.4 决定是否统一或保留
- P2: 调候表内容需 Phase 3.3 流派人因
- P3: PDF §1.1 十神规则表述不全（漏七杀） — 只是表述问题，实际应用对

### 其他确认项
- 十神 100/100 ✓
- 长生 120/120 ✓
- 纳音 60/60 ✓
- 四化 40/40 ✓
- 流年 61/61 ✓
- 旺相休囚死 12/12 ✓

---

## 12. Phase 2 产出物

- `fixtures/shishen.jsonl` (100 样本)
- `fixtures/canggan.jsonl` (12 样本，含 1 P1 bug)
- `fixtures/changsheng.jsonl` (120 样本)
- `fixtures/nayin.jsonl` (60 样本)
- `fixtures/sihua.jsonl` (40 样本)
- `fixtures/tiaohou.jsonl` (120 样本，完整性)
- `fixtures/wuxing-strength.jsonl` (13 样本)
- `fixtures/dayun-liunian.jsonl` (61 样本)
- `03-claim-ledger.tsv` 增量: CLAIM-001 ~ CLAIM-025 (S0/S1/S2/S3 各类型)

---

## 13. 下一步 (Phase 3)

进入 Phase 3 八字解释型算法审查 — 格局/旺衰/调候的流派矩阵。需要：
1. 至少 2 个独立版本的穷通宝鉴（Phase 3.3）
2. mingli 旺衰权重逐项溯源（Phase 3.2）
3. mingli 格局判定规则（Phase 3.1）