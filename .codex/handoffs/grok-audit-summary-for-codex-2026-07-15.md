# Grok 独立审计摘要 → 交 Codex 三方比对

**日期**: 2026-07-15
**来源**: Grok 盲审（未读你的 integration plan）
**完整报告目录**（请整目录读取，勿只看本摘要）:

```text
/Users/chenchao/mingli/.codex/audits/grok-independent-corpus-audit-2026-07-15/
```

| 文件 | 用途 |
|---|---|
| `07-independent-summary.md` | 主报告（P0/P1、十神 100 矩阵、测试清单） |
| `02-rule-card-verdicts.tsv` | 27 条规则卡逐条裁定 |
| `03-algorithm-crosscheck.tsv` | Mingli 多实现交叉 |
| `01-structure-findings.tsv` | Hermes 产物结构/统计错误 |
| `04-source-quality-findings.tsv` | 来源等级与证据链 |
| `05-conflict-verdicts.tsv` | 10 个 CONFLICT 重审 |
| `06-golden-case-verdicts.jsonl` | 14 金标准候选（全 false） |
| `evidence/` | 命令日志与引用 |

**状态**:

```text
READY_FOR_CODEX_COMPARISON: yes
# 禁止 READY_FOR_PRODUCTION
```

**边界**: Grok **未改** `src/` / `scripts/` / corpus skill；仅写入审计目录。工作区里原有的 `src/` 脏文件是 pre-existing，不是本次审计产物。

---

## 1. 你要比对的三方

1. **Hermes 治理产物**: `.codex/audits/corpus-governance-2026-07-15/`
2. **Grok 独立审计**: `.codex/audits/grok-independent-corpus-audit-2026-07-15/`
3. **Mingli 代码现状**: 重点见下文「代码 P0」路径

任务：列出 **一致 / Hermes 错 / Grok 错 / 代码错 / 仍不足**，再决定编码优先级。不要默认 Hermes 的 Tier A / confirmed_consensus / high confidence。

---

## 2. 必须优先处理的 P0（Grok 结论）

### 2.1 Hermes 规则卡事实错误（不可当测试金标准）

| rule_id | 问题 | 正确候选（摘要） |
|---|---|---|
| `BAZI-SHISHEN-001` | 己日主十神大面积错；却标 Tier A + high + confirmed | 甲正官 乙七杀 丙正印 丁偏印 戊劫财 己比肩 庚伤官 辛食神 壬正财 癸偏财 |
| `BAZI-SHISHEN-002` | 印/财对调；topic 误写「庚**土**」 | 庚(金)：甲偏财 乙正财 丙七杀 丁正官 戊偏印 己正印 庚比肩 辛劫财 壬食神 癸伤官 |
| `BAZI-SANHE-001` | 只写 3 局，**缺申子辰水** | 申子辰水 + 亥卯未木 + 寅午戌火 + 巳酉丑金 |

完整十神 100 矩阵见 `07-independent-summary.md` §4。
与 **正确** 实现对齐：`bazi-enrich/tables.ts` `getShiShen`、`yiqi-core/ganzhi.ts` `SHISHEN_MAP`（二者 100 组一致）。

### 2.2 Mingli 代码分叉（比 CONFLICT 登记更严重）

| 问题 | 正确 / 推荐 | 错误 / 分裂位置 |
|---|---|---|
| 十神 | 按**日干阴阳+五行** | `src/lib/bazi/bazi.ts` `tenShen` 只按日主**五行** → 己日误用戊表 |
| 丑藏干顺序 | 本己、中辛、余癸 | `tables.ts` 正确；`yiqi-core/bazi.ts`、`bazi/bazi.ts`、`zhouyi/wangshuai.ts`、`zhouyi/time-factor.ts` 为己**癸**辛 |
| 巳藏干顺序 | 丙庚戊（tables） | `bazi/bazi.ts` ZHI_HIDDEN 为丙戊庚 |
| 真太阳时 | 应统一口径并标注 | `solar-time.ts` = 经度+均时差；`ziwei/share.ts` = **仅经度** |

### 2.3 Hermes 产物结构（统计勿照抄）

- 规则卡 YAML **27** 条，不是 summary 写的 29
- Tier 实际 A13/B7/C7，不是 A14/B6/C6
- `05-conflict-register.tsv`：**CONFLICT-001 缺 status 列**；**CONFLICT-007 字段错位**（`confirmed_consensus` 写进了 source_ids_b）
- `02-source-register.tsv`：SRC-S0-002..005 缺 `local_path` 列；存在复合 grade `S1-S3` / 复合 ID `SRC-082-SRC-086`
- `SRC-S0-006` 四化标 **S0** 与 CONFLICT-010 **edition_conflict** 自相矛盾 → 四化最多「选定版本内查表」，不能当无争议公理

---

## 3. 规则卡裁定速查（27）

| verdict | n | 含义（给编码） |
|---|---|---|
| incorrect | 3 | 先修规则卡/禁止进测试 |
| incomplete | 7 | 补条件或降 Tier |
| school_dependent | 4 | UI/配置暴露流派，勿写死 |
| insufficient_evidence | 1 | FENGSHUI-001，勿作事实源 |
| correct | 12 | 可考虑进确定性测试（仍要挂 source） |

详情：`02-rule-card-verdicts.tsv`（每条含 corrected_candidate / evidence / test_candidate）。

**可进确定性测试（Grok 白名单）**
十神 100、藏干（tables 口径）、六合冲害、三合四局、三会、十二长生、纳音 60、主流十干四化（标 edition）、AI/健康/引用边界策略测试。

**禁止当唯一金标准**
半刑、合化条件、真太阳时默认策略、格局细规则、调候跨版本表、六亲取象、起运岁数变体、非主流四化、14 个 golden case 全部、曾仕强 OCR、六爻原则卡（无表）。

---

## 4. 冲突主题（Grok 重审）

| ID | 建议 |
|---|---|
| CONFLICT-001 | 记录损坏；实质是六壬三传刑 vs 八字三刑 **跨体系同名**，勿硬合并 |
| 002 / 003 | 维持证据不足或 convention；代码已有半刑/(合≠化) 痕迹 |
| 004 早晚子 | school_difference；mingli 现行晚子换日一致，应 UI 可选 |
| 005 真太阳时 | **先统一双实现**，再谈流派默认 |
| 006 格局 | school_difference；`ge-ju.ts` 启发式 ≠ 传统唯一 |
| 007 调候 | 原则可共识；TSV 字段坏；表需双版本 |
| 008 六亲 / 009 起运 | school_difference；证据弱 |
| 010 四化版本 | edition_conflict 维持；改掉 S0 登记 |

---

## 5. 金标准候选

14/14 **保持 `usable_as_gold=false`**。
无一满足：完整历法/时区/经度/换日口径 + 确定性 expected + **两个独立来源**。
CASE-013（SRC-120 曾仕强烂 OCR）优先废弃或换源。

---

## 6. 来源 / 路由红线（编码时）

- 六爻、大六壬资料 **不得** 写入八字/紫微排盘事实（Hermes 路由字面 OK；规则卡 source 用了 SRC-040 属旁证污染）
- 中医只文化背景，禁诊断/用药/检查
- 道藏/诗词/戏曲禁作排盘算法
- 现代课程（kecheng / zeng）禁覆盖原典；zeng ASR-OCR **不可引用**
- fanguo→huangli=primary、mianxue→ziwei=secondary 偏宽，建议收紧

---

## 7. 建议 Codex 编码优先级（仅建议，非替你做计划）

若进入修复阶段，Grok 建议顺序：

1. **P0 代码**: 统一十神到 `getShiShen`/`SHISHEN_MAP`；统一丑/巳藏干到 `tables.ts`；统一真太阳时 API
2. **P0 资料治理**: 作废/重写 3 张错误规则卡；修正 conflict TSV 列；四化降 S0
3. **P1**: 回归测试锁死 100 十神 + 藏干顺序 + 三合四局；UI 标注早晚子/真太阳时/流派
4. **不要**: 为凑数把 golden case 升 true；不要用商业站结果当唯一金标准

---

## 8. 未做 / 你可补

- Grok 未跑 `npm run verify:*` / build（防写缓存）
- 未对 iztro vs yiqi-core 做同盘端到端数值 diff
- 未全量复验 1228 文件 SHA-256
- 未读你的 `codex-corpus-integration-plan-2026-07-15.md`（禁止 blind 污染）

比对时请以 **解析器重算** 为准，勿照抄 Hermes `09-final-summary.md` 数字。

---

**一句话**: Hermes 框架可用但统计与多张 Tier A 卡不可信；Mingli 主路径十神/长生/四化/三合大体对，但 **bazi 简化十神 + 丑藏干多处写反 + 真太阳时双实现** 是编码侧 P0。完整证据在审计目录，请整包比对后再写补丁。
