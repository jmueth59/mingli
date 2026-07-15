# 当前代码地图 — mingli 算法系统

**基线 SHA**: `5d3d67e416168714393b0f8e548308ce6f50de53`
**审查日期**: 2026-07-13

> 注意：本文只列**算法层**文件 + 输入/输出 + 现有验证脚本。
> 不评判正确性，不预设结论。

---

## 1. 排盘计算层（yiqi-core）

路径：`src/lib/ziwei-skill/calculator/yiqi-core/`

### 1.1 `ganzhi.ts` — 干支 + 十神基础映射

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `TIANGAN` | - | Tiangan[] | 10 天干常量 |
| `DIZHI` | - | Dizhi[] | 12 地支常量 |
| `TIANGAN_WUXING` | - | Record<Tiangan, WuXing> | 天干 → 五行 |
| `DIZHI_WUXING` | - | Record<Dizhi, WuXing> | 地支 → 五行 |
| `DIZHI_MONTH` | - | Record<Dizhi, number> | 地支 → 月份 |
| `SHISHEN_MAP` | - | Record<Tiangan, Record<Tiangan, ShiShen>> | **十神矩阵（核心表）** |
| `getTiangan(num)` | number | Tiangan | 序号 → 天干 |
| `getDizhi(num)` | number | Dizhi | 序号 → 地支 |
| `getTianganIndex(gan)` | Tiangan | number | 天干 → 序号 |
| `getDizhiIndex(zhi)` | Dizhi | number | 地支 → 序号 |

**审查入口**: Phase 2.2 十神穷举 100 组合

### 1.2 `time.ts` — 公历/干支转换

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `birthInfoToSolar(birthInfo)` | BirthInfo | Solar | 出生信息 → 农历对象 |

**审查入口**: Phase 2.1 历法 / 24 节气 / 早子晚子

### 1.3 `jieqi.ts` — 节气 + 月令

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `JIEQI_NAMES` | - | string[] | 24 节气名 |
| `JIEQI_MONTHS` | - | number[] | 节气 → 月份 |
| `calculateJieqi(year)` | number | number[] | 节气儒略日 |
| `getJieqiMonth(year, month, day)` | number x 3 | number | 节气月份 |
| `getMonthGanZhi(year, month, day)` | number x 3 | GanZhi | 月干支 |
| `getAccurateMonthGanZhi(solar)` | Solar | GanZhi | 精确月干支 |
| `getJieQiTime(solar, name)` | Solar, string | any | 节气时刻 |

**审查入口**: Phase 2.1 立春月令边界 / 跨节气样本

### 1.4 `bazi.ts` — 四柱排盘

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `getZhiCangGanFull(zhi, dayMaster)` | string x 2 | Array<{gan, shiShen}> | **地支藏干 + 十神** |
| `createBaziChart(birthInfo)` | BirthInfo | BaziChart | **四柱完整排盘（核心）** |
| `runBaziTests()` | - | void | 内部自测 |

**审查入口**: Phase 2.3 藏干 12 地支全验证

### 1.5 `ziwei-standard.ts` — 紫微盘

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `createZiweiChart(birthInfo)` | BirthInfo | ZiweiChart | **紫微盘完整排盘（核心）** |
| `runZiweiTests()` | - | void | 内部自测 |

**审查入口**: Phase 4 紫微排盘 12 时辰 / 男/女 / 阴/阳年 / 10 年干全覆盖

### 1.6 `sihua.ts` — 四化

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `getSiHuaByGan(gan)` | Tiangan | {lu, quan, ke, ji} | **生年四化表（核心）** |
| `calculateFeiHua(gan, allGongs)` | Tiangan, array | 飞化计算 | 宫干飞化 |
| `addBenMingSiHua(gongs, yearGan)` | array, Tiangan | array | 生年四化入宫 |
| `getSiHuaColor(hua)` | SiHua | string | 四化颜色 |
| `getSiHuaShort(hua)` | SiHua | string | 四化简称 |

**审查入口**: Phase 2.6 + Phase 4.4 四化 40 项 + 流派

### 1.7 `daxian.ts` — 大运流年

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `calculateDaXian(birthInfo)` | BirthInfo | DaXianInfo[] | **大运计算（核心）** |
| `getCurrentDaXian(daXianList, age)` | array, number | DaXianInfo \| null | 当前大运 |
| `getDaXianForGong(gongIndex, daXianList)` | number, array | DaXianInfo \| null | 大限宫位 |
| `calculateXuSui(birthYear, currentYear)` | number x 2 | number | 虚岁 |
| `getLiuNianGanZhi(year)` | number | {gan, zhi} | **流年干支（已有）** |
| `getGongIndexByZhi(zhi)` | Dizhi | number | 地支 → 宫位索引 |

**审查入口**: Phase 5 大运流年关系层（已有数据，缺关系）

### 1.8 `nayin.ts` — 纳音

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `getNaYin(gan, zhi)` | Tiangan, Dizhi | NaYin | **纳音计算** |
| `getSiZhuNaYin(siZhu)` | SiZhu | Record<Pillar, NaYin> | 四柱纳音 |
| `getNaYinWuXing(nayin)` | NaYin | WuXing | 纳音 → 五行 |
| `getNaYinRelation(...)` | - | - | 纳音关系 |

**审查入口**: Phase 2.5 纳音 60 甲子全验证

### 1.9 `zhangsheng.ts` — 十二长生

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `getChangSheng(gan, zhi)` | Tiangan, Dizhi | ChangSheng | **长生位置（核心）** |
| `getSiZhuChangSheng(siZhu)` | SiZhu | Record<Pillar, ChangSheng> | 四柱长生 |
| `getChangShengLevel(cs)` | ChangSheng | number | 长生强度 |

**审查入口**: Phase 2.4 长生 10 天干 × 12 地支 = 120 全验证

### 1.10 `index.ts` — 顶层入口

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `createChart(birthInfo)` | BirthInfo | ChartResult | **顶层排盘入口（综合八字 + 紫微）** |
| `validateBirthInfo(birthInfo)` | BirthInfo | {valid, errors[]} | 输入校验 |
| `runAllTests()` | - | object | 全自测 |
| `formatChartResult(chart)` | ChartResult | string | 排盘文本格式化 |

---

## 2. 解释算法层（bazi-enrich）

路径：`src/lib/ziwei-skill/calculator/bazi-enrich/`

### 2.1 `tables.ts` — 基础映射表

| Export | 说明 |
|---|---|
| `TIANGAN` / `DIZHI` / `GAN_WUXING` / `GAN_YINYANG` / `ZHI_WUXING` | 干支 + 五行 + 阴阳映射 |
| `ZHI_CANGGAN` / `ZHI_CANGGAN_WEIGHTS` | 藏干表 + 权重 |

**审查入口**: Phase 2.1-2.6 全部基础表

### 2.2 `ge-ju.ts` — 格局判定

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `judgeGeJu(siZhu)` | Record<Pillar, GanZhi> | GeJuResult | **格局判定（核心）** |

`GeJuResult` 字段: `primary`, `basis`, `透干`, `confidence`, `notes`

**审查入口**: Phase 3.1 格局流派矩阵（10 主格 × 3 + 比劫建禄月刃 + 透干分类 + 多派冲突 ≥ 30 样本）

### 2.3 `wang-shuai.ts` — 旺衰判定

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `judgeWangShuai(siZhu)` | Record<Pillar, GanZhi> | WangShuaiResult | **旺衰判定（核心）** |

`WangShuaiResult` 字段: `verdict` (极旺/偏旺/中和/偏弱/极弱), `score`, `confidence`

**审查入口**: Phase 3.2 旺衰 60 样本覆盖五档；不调权重，只解释每个权重的来源

### 2.4 `tiao-hou.ts` — 调候用神

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `getTiaoHou(dayMaster, monthZhi)` | Tiangan, Dizhi | string[] | **调候用神（核心）** |

**审查入口**: Phase 3.3 调候 10 日干 × 12 月支 = 120 格 + 对照至少 2 个可定位版本

### 2.5 `wu-xing.ts` — 五行强度

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `countWuXing(siZhu)` | SiZhu | WuXingCount | **五行统计（含 surface / withCangGan）** |
| `wuXingMonthStatus(monthZhi)` | Dizhi | object | **五行旺相休囚死** |

**审查入口**: Phase 3.4 五行指标语义拆分（surface / withCangGan / seasonalStatus / overallStrength）20+ 样本

### 2.6 `gan-relations.ts` + `zhi-relations.ts` — 干支关系

| Export | 说明 |
|---|---|
| `detectGanRelations(gans)` | **天干关系（合克等）** |
| `judgePillars(siZhu)` | 四柱整体判断 |
| `detectZhiRelations(zhis)` | **地支关系（刑冲合害破）** |

**审查入口**: Phase 2.5/2.6 干支基础表

### 2.7 `enrich.ts` — 顶层入口

| Export | 输入 | 输出 | 说明 |
|---|---|---|---|
| `enrichBazi(siZhu)` | Record<Pillar, GanZhi> | BaziEnrichment | **解释层入口（核心）** |

`BaziEnrichment` 字段（**待 audit 阶段完整列出**）:
- `格局` (GeJuResult)
- `旺衰` (WangShuaiResult)
- `调候用神` (string[])
- `五行统计` (WuXingCount + surface + withCangGan)
- `五行旺相` (旺相休囚死)
- `天干关系` (GanRelation[])
- `地支关系` (ZhiRelation[])
- `整柱` (PillarVerdict[])
- ...

---

## 3. 紫微旧路径（src/lib/ziwei/）

路径：`src/lib/ziwei/`

> 注意：此路径有 **已知 bug** (`algorithm.ts:74` 把 hour 直接当 iztro timeIndex)。
> 审计不修复此 bug，但需记录。

文件:
- `algorithm.ts` (旧排盘, iztro 包装)
- `constants.ts` / `types.ts` / `locations.ts` (常量)
- `sihua.ts` (四化)
- `daxian.ts` (大运)
- `history.ts` / `db-analysis.ts` / `share.ts` / `famous.ts` / `patterns.ts` (应用层)

**审查入口**: Phase 4.5 与 yiqi-core 紫微比对（72 样本）

---

## 4. corpus 适配层（src/lib/corpus/）

路径：`src/lib/corpus/`

| 文件 | 说明 |
|---|---|
| `types.ts` | CorpusCitation / CorpusRegistrySkill 类型 |
| `registry.ts` | corpus skills 注册表 |
| `static-index.ts` | 静态索引 fallback |
| `static-citation-index.json` | 静态索引数据 |
| `search.ts` | **核心：findCorpusCitations / searchSkill** |
| `selectors.ts` | buildXxxCorpusQueries |

**审查入口**: Phase 6.2 corpus 引用 + Phase 2.6 (P0 bug 在此)

---

## 5. 现有验证脚本

| 命令 | 状态 (基线) | 说明 |
|---|---|---|
| `npm run verify:bazi` | ✓ pass | 八字 baseline |
| `npm run verify:ziwei` | ✓ pass | 紫微 baseline |
| `npm run verify:hexagram` | ✓ pass | 周易 baseline |
| `npm run verify:credits` | ✓ pass | AI credits baseline |
| `npm run verify:naming` | ✓ pass | 起名 baseline |
| **`npm run verify:corpus`** | **✗ FAIL** | **P0-001: yunqi-qiqian-daozang-corpus / 道藏 漏命中** |
| `npm run verify:fengshui` | ✓ pass | 风水 baseline |
| `npm run verify:dream` | ✓ pass | 解梦 baseline |
| `npm run verify:qian` | ✓ pass | 金钱 baseline |
| `npm run verify:yinyuan` | ✓ pass | 姻缘 baseline |
| `npm run verify:daily` | ✓ pass | 黄历 baseline |
| `npm run verify:account` | ✓ pass | 账号 baseline |
| `npx tsx scripts/verify-ai-output-sanitize.ts` | ✓ pass | AI 输出 sanitize |

---

## 6. 当前未入仓脚本（dev 用）

| 文件 | 用途 |
|---|---|
| `scripts/curate-ziwei-1980-citations.ts` | 手工校对 1980 盘 15 条断语（**含个人出生信息，不入仓**）|
| `scripts/curated-citations-1980.json` | 校对产物 |
| `scripts/verify-corpus-coverage.ts` | corpus 覆盖率 |
| `scripts/verify-corpus-prod-1980.ts` | prod corpus 路径 |
| `scripts/verify-corpus-ziwei-1980.ts` | 静态索引路径 |
| `scripts/verify-searchskill-bucketing.ts` | searchSkill 桶逻辑 |
| `scripts/verify-stability.ts` | 稳定性工具验收 |
| `scripts/verify-ziwei-1980.ts` | 三方排盘对照 |
| `scripts/verify-tianji-completeness.ts` | 天纪完整性 |
| `scripts/verify-chenchao-vs-pdf.ts` | **撤回: 把 PDF 当学派差异 — 违反审计计划** |
| `scripts/verify-chenchao-vs-pdf-analysis.ts` | **撤回: 同上** |
| `scripts/verify-chenchao-chart-00.ts` | 1980 早子时排盘（**可能保留**）|

---

## 7. 关键文件入口表（Codex 接手用）

| 改什么 | 看哪个文件 |
|---|---|
| 历法/节气/时区 | `yiqi-core/time.ts` + `yiqi-core/jieqi.ts` + `src/lib/solar-time.ts` |
| 十神表 | `yiqi-core/ganzhi.ts` + `bazi-enrich/tables.ts` |
| 藏干表 | `yiqi-core/bazi.ts` + `bazi-enrich/tables.ts` |
| 长生表 | `yiqi-core/zhangsheng.ts` |
| 纳音表 | `yiqi-core/nayin.ts` |
| 紫微核心排盘 | `yiqi-core/ziwei-standard.ts` + `src/lib/ziwei/algorithm.ts` |
| 四化表 | `yiqi-core/sihua.ts` + `src/lib/ziwei/sihua.ts` |
| 大运流年 | `yiqi-core/daxian.ts` |
| 格局算法 | `bazi-enrich/ge-ju.ts` |
| 旺衰算法 | `bazi-enrich/wang-shuai.ts` |
| 调候表 | `bazi-enrich/tiao-hou.ts` |
| 五行统计 | `bazi-enrich/wu-xing.ts` |
| 干支关系 | `bazi-enrich/gan-relations.ts` + `bazi-enrich/zhi-relations.ts` |
| corpus 适配 | `src/lib/corpus/search.ts` + `selectors.ts` |

---

## 8. 不在审查范围

- 应用层（routes / pages / components）
- 数据库（mingli.db）
- 鉴权 / 计费
- Vercel 部署
- Hermes / Codex 工具栈
- 用户文件 (`交付1.md`, `交付2.md`, `未命名.md.rtf`)