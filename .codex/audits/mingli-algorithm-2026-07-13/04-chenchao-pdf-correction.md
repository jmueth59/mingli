# Phase 1 — 1980 PDF 评估纠正

**审查日期**: 2026-07-13
**基线 SHA**: `5d3d67e`
**PDF 文件**: `/Users/chenchao/Documents/analysis_陈超_v1.pdf`
**匿名 fixture**: `fixture-person-1980-10-23-0000-male-utc8`
**mingli 算法**: `src/lib/ziwei-skill/calculator/yiqi-core` + `bazi-enrich`

---

## 0. PDF 来源等级

按审计计划 §3 证据等级：

| 字段 | 值 |
|---|---|
| source_id | `S4-pdf-chenchao-v1-2026-07-05` |
| title | 陈超乾造论局(v1) |
| author_or_project | `(anonymous)` |
| edition_or_version | v1 |
| year | 2026-07-05 23:29:09 +08 |
| local_path_or_url | `/Users/chenchao/Documents/analysis_陈超_v1.pdf` |
| page_or_section | 10 pages |
| **source_grade** | **S4（匿名 PDF + ReportLab 生成 + 残留其他用户内容）** |
| school | 民间派 + 子平派混合 |
| copyright_class | 不可作金标准 |
| ocr_status | 不适用（PDF 直接生成）|
| independence_notes | 跟 mingli + iztro 无独立来源关系 |
| allowed_use | **仅发现问题，不定义预期结果，不写入 fixture** |
| known_errors | 见下文 §1-§9 |

---

## 1. PDF §1.1 十神推导规则错误

**PDF 原文**:
> 十神推导:己阴土日主,异阴阳为正/伤/财/官,同阴阳为偏/食/比/杀。

**正确规则**（按传统子平派 / mingli `SHISHEN_MAP`）:

| 我与目标关系 | 同阴阳 | 异阴阳 |
|---|---|---|
| 同我 | **比肩** | 劫财 |
| 生我 | **偏印** | 正印 |
| 我生 | 食神 | 伤官 |
| 我克 | 偏财 | 正财 |
| 克我 | **七杀** | 正官 |

PDF 规则"异阴阳为正/伤/财/官"漏了"七杀"——**七杀也是异阴阳**（不是同阴阳）。**PDF 规则表述不完整**。

**PDF 表里"庚(阳金)= 正印"** — 实际推导：庚阳金生己阴土，**异阴阳** = 正印 ✓（这次推导对）。

**PDF "壬(藏于申中,阳水)被己克 = 正财"** — 实际：壬阳水被己阴土克，**异阴阳** = 正财 ✓（这也是对的，PDF 这里碰巧对了）。

但 §2.1 五行计数里 PDF 说"壬 = 金 6 个"——**这是错的**：壬是水（不是金），PDF 错把壬水计入金。

**verdict**: school_interpretation（表述不全）+ source_error（壬水误入金）

---

## 2. PDF §1.3 紫微盘"身宫:子"算法 vs mingli 身宫戌算法

**PDF 算法**：命宫逆数到生月支

```
命宫 = 戌 (索引 10)
生月 = 戌 (索引 10)
身宫 = (10 - 10 + 12) % 12 = 0 (子)
```

**mingli 算法**（yiqi-core `calculateShenGong`）：

```
shengYueGong = (2 + lunarMonth - 1) % 12 = (2 + 9 - 1) % 12 = 10 (戌)
shengShiZhiIndex = getHourZhiIndex(0) = 0 (子)
shenGongIndex = (10 + 0) % 12 = 10 (戌)
```

**两套不同算法**：
- **PDF 用**：命宫逆数到生月（标准紫微身宫）
- **mingli 用**：生月宫顺数 + 生时地支（另一种身宫法，文档注释说"标准算法"但实际上是另一流派）

**实际验证 PDF 身宫位的"主星"**：
- PDF 说身宫=子 → 子宫主星武曲天府（化权在福德）✓ mingli 也算福德宫=武曲天府
- mingli 算身宫=10(戌) → 戌宫主星破军（命宫）

**结论**：两套算法下，**"身宫位主星"是不同的**——PDF 在子宫看到武曲化权（吉），mingli 在戌宫看到破军（命宫主）。

**verdict**: school_difference（两种身宫算法的流派分歧，不能简单判定谁对）

**进入 Phase 4 紫微审查重点**：需要交叉验证 iztro 库（mingli 旧路径用）+ 至少一份独立规则来源。

---

## 3. PDF §1.3 庚年四化口诀 vs 末尾附典矛盾

**PDF §1.3 正文**:
> 本命四化(庚年): 天同化忌 → 父母宫(亥)

**PDF 末尾 附典**:
> 庚年四化: 太阳化禄、武曲化权、太阴化科、**贪狼化忌**

**贪狼化忌** 不属于庚年（属于戊年: 戊贪阴弼机 → 贪狼化禄）。

**正确庚年四化**（mingli `getSiHuaByGan('庚')`）:
- 太阳化禄 ✓
- 武曲化权 ✓
- 太阴化科 ✓
- **天同化忌** ← PDF §1.3 对，末尾附典错

**verdict**: source_error（PDF 内部矛盾 + 末尾附典抄错）

---

## 4. PDF §2.1 五行计数"金=6"错误

**PDF 表**:
| 五行 | 力量 | 来源 |
|---|---|---|
| 金 | 极旺(6 个) | 庚×3(年干、申本气、巳中藏)、辛(戌中藏)、壬(申中藏) |
| 水 | 弱(2 个) | 壬(申中藏)、癸(子藏) |

**PDF 把壬水同时计入金(6)又计入水(2)**——双重计数。

**正确金计数**（按天干 + 地支本气 + 藏干本气）:
- 庚(年干) + 庚(申本气) + 庚(巳中本气) + 辛(戌中藏) = **金 = 4**

**PDF "土=4"**:
- 己(日主) + 戊×3(申戌巳各 1) + 丑(待大运) = **混入了"待大运"丑——不当计入本命**

**PDF 还混用了三种五行统计口径**：
- surface（干支字面）
- withCangGan（含藏干权重）
- seasonalStatus（旺相休囚死）

mingli 输出区分得很清楚，PDF 没区分。

**verdict**: source_error（双重计数 + 混入未来大运 + 混用三种口径）

---

## 5. PDF §2.2 调候用神结论基本正确

**PDF 引用穷通宝鉴·三秋己土原文**:
> "三秋己土,万物收藏之际,外虚内实,寒气渐升,须丙火温之,癸水润之...癸先丙後"

**PDF 推论**:
> 第一用神癸水; 第二用神丙火; 疏土甲木; 辅助辛金

**mingli `getTiaoHou('己', '戌')`**:
```
['甲', '丙', '癸']
```

**对比**:
- mingli 给"甲/丙/癸"3 个
- PDF 给"癸(第一)/丙(第二)/甲(疏)/辛(辅)"4 个
- **核心 3 个一致**，PDF 额外加了辛金（"取辛辅癸"原文确实提了辛）

**verdict**: school_interpretation（mingli 简化版 / PDF 完整版含辛金）

**Phase 3.3 重点审查**：调候 120 格穷举，mingli 是否有"辛金辅癸"这种次用神。

---

## 6. PDF §2.4 格局"伤官生财格"学派分歧

**PDF 主格**: 伤官生财格（月干丙火伤官 + 申中藏壬水正财 + 流通有情）

**mingli `judgeGeJu`**:
```
primary: 劫财格
basis: 月支本气戊=日主劫财 — 劫财格
```

**PDF 论证错位**：
- PDF 说"申中藏壬水正财"——壬水对己阴土是**偏财**（我克者同阴阳），不是正财
- 但 PDF 用了"正财"标签是错的（基于 §1.1 错位表述的连锁错误）

**真实分歧**: mingli 走子平派（月支本气戊=劫财），PDF 走民间派"伤官生财"。

**verdict**: school_difference（**真实流派分歧**，不是 bug）

**Phase 3.1 重点审查**：mingli 是否提供"双派结论"展示选项。

---

## 7. PDF §2.4 "三合暗藏"判断

**PDF 写**:
> 三合暗藏: 申(庚壬戊)+ 巳(丙庚戊)+ 戌(戊辛丁)= 金局带火土,主"金火土一气贯通"

**问题**:
- 申巳戌**不是三合**——三合局是申子辰（水）、亥卯未（木）、寅午戌（火）、巳酉丑（金）
- 申巳戌**没有传统三合关系**（是"三会"或特殊组合）
- PDF 说"金局带火土"——巳酉丑才是金局，缺酉丑，不是金局

**verdict**: source_error（PDF 三合术语用错）

---

## 8. PDF §3.2 三大格局（实际是命理解读段，非传统格局术语）

PDF "格局一/二/三" 实际是三段独立命理解读：
1. 武曲化权在身宫（子）
2. 田宅双化
3. 七杀在财帛

**不是紫微传统格局**——这是 PDF 作者的解读章节分段。

**mingli 对比**:
- 1 武曲化权在福德（子）✓ mingli 也算福德宫主星武曲天府 ✓
- 2 太阳化禄 + 太阴化科在田宅（丑）✓ mingli 一致
- 3 七杀在财帛（午）✓ mingli 一致

**verdict**: presentation（解读章节命名不严谨，事实层一致）

---

## 9. PDF 元数据：模板生成 + 残留其他用户

**关键事实**:
- ReportLab 生成（不是手写）
- Author `(anonymous)` / Creator `(unspecified)`
- PDF 正文 line 212-213 出现 "Chase Chen" 残留：
  > "陈超的调候比 Chase Chen 完整 —— Chase Chen 是'枯木逢春差丙火一透',陈超是'调候合格、差癸水大运补足'。Chase Chen 在 2023-2033 癸巳运补丙火"

**含义**: PDF 是模板批量生成，原案例 Chase Chen 被替换为陈超，但 §2.2 调候对比段落没改。

**verdict**: source_error（PDF 模板残留 + ReportLab 自动生成 + 匿名作者 → 不能作"专业命理师手写权威"）

---

## 10. 总结：PDF 已知错误清单

| # | 位置 | 错误 | verdict |
|---|---|---|---|
| 1 | §1.1 十神推导规则表述 | 漏"七杀" | school_interpretation |
| 2 | §1.3 / §末尾 | 庚年四化贪狼化忌（应是天同化忌）| source_error |
| 3 | §2.1 五行计数 | 壬水双重计数入金 | source_error |
| 4 | §2.1 五行计数 | "丑（待大运）"混入本命土 | source_error |
| 5 | §2.1 口径混用 | surface / withCangGan / seasonalStatus 混 | source_error |
| 6 | §2.4 申巳戌"三合暗藏" | 不是三合 | source_error |
| 7 | §2.2/§3.2 残留 "Chase Chen" | 模板残留 | source_error |
| 8 | §1.3 / §3.2 身宫=子 | 流派分歧（PDF 用标准紫微 / mingli 用生月生时法）| school_difference |
| 9 | §2.4 伤官生财格 | 流派分歧（PDF 民间派 / mingli 子平派劫财格）| school_difference |
| 10 | §2.4 申中壬水"正财" | 推导错位（应是偏财）| source_error |

**不进入 mingli fixture 的预期值**——按审计计划 §17 停止条件：
> "只有匿名 PDF 支持某个结论" → 不写入 fixture

---

## 11. 撤回我自己之前 `chenchao-vs-pdf-2026-07-13.md` 的错误判断

我之前写的对比文档有 3 处违反审计计划：

1. **"排盘层 100% 一致"** — 审计计划 §8 明确禁止。实际：身宫=子 vs 戌 是真实算法分歧；格局=伤官生财 vs 劫财 是真实流派分歧；五行计数金=6 vs 金=3 是 PDF 错误。

2. **"PDF 是'专业命理师手写'"** — 审计计划 §8 明确禁止。实际：ReportLab 生成 + 匿名作者 + 残留 Chase Chen。

3. **"PDF 是'民间派 Mingli 伤官派'"** — 审计计划 §8 明确禁止把 PDF 错误标成流派差异。

**撤回**: `/Users/chenchao/Documents/AI 解读chenchao.md` 旁边新增 `chenchao-vs-pdf-2026-07-13.md` 的撤回说明（不进仓库，仅本地）。

---

## 12. Phase 1 产出物

- ✅ 本文档 `04-chenchao-pdf-correction.md`（纠正 10 个错误 + 撤回之前的判断）
- ✅ 不写入任何 fixture 预期值
- ✅ 不作为 mingli 算法"流派差异"的标准
- 下一步：进入 Phase 1.5（source register + claim ledger）和 Phase 2（确定性基础表）