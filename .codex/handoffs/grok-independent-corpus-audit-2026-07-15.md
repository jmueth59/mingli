# Grok 独立资料与算法校对审计任务单

日期：2026-07-15
项目：`/Users/chenchao/mingli`
任务性质：只读、独立、盲审
执行者：Grok

## 1. 任务目标

独立审计 Hermes 整理的传统术数资料治理产物，并与 Mingli 当前确定性算法进行事实核对。

你的职责是发现：

1. 数据结构、数量统计和引用关系错误。
2. 基础术理规则中的事实错误、遗漏或表述歧义。
3. 来源等级、模块路由和证据链不合理之处。
4. Mingli 不同算法实现之间的不一致。
5. 哪些规则可以进入确定性测试，哪些必须保留为流派差异或证据不足。

本任务不要求增加功能，也不允许直接修复代码。

## 2. 独立盲审要求

为避免结论相互影响：

- 不读取 Codex 已生成的审计结论或编码计划。
- 不询问 Codex 已发现了哪些错误。
- 先独立完成全部检查，再提交报告。
- 不因为 Hermes 将某条规则标记为 `Tier A`、`high confidence` 或 `confirmed_consensus` 就默认其正确。
- 不因为 Mingli 当前代码已经实现某个规则就默认代码正确。

禁止读取：

```text
/Users/chenchao/mingli/.codex/handoffs/codex-corpus-integration-plan-2026-07-15.md
```

## 3. 允许读取的输入

### 3.1 Hermes 审计产物

审计根目录：

```text
/Users/chenchao/mingli/.codex/audits/corpus-governance-2026-07-15/
```

必须读取：

```text
00-status.md
01-corpus-inventory.tsv
02-source-register.tsv
03-module-routing.tsv
04-duplicate-and-ocr-findings.tsv
05-conflict-register.tsv
06-terminology-glossary.tsv
07-rule-card-drafts.yaml
08-golden-case-candidates.jsonl
09-final-summary.md
evidence/command-log.txt
evidence/file-counts.txt
evidence/unresolved-questions.md
```

### 3.2 Corpus skill 元数据与必要原文

允许只读访问：

```text
/Users/chenchao/.hermes/profiles/gui/skills/
```

只检查以下 13 个 corpus skill：

```text
liuyao-quanshu-corpus
fanguo-zonghe-corpus
yunqi-qiqian-daozang-corpus
shaoweihua-zhouyi-corpus
dlr-liuren-corpus
zou-xuexi-yixue-corpus
mianxue-corpus
zhanxing-zhongxi-corpus
ziwei-doushu-corpus
kecheng-jiangyi-corpus
zhongyi-guyi-corpus
zhongguo-juexue-quanji-corpus
zengshiqiang-jiangyi-corpus
```

可以读取 `SKILL.md`、references、索引及被规则卡引用的必要原文。不要改写、移动或重新 OCR。

### 3.3 Mingli 确定性算法与验证脚本

重点读取：

```text
/Users/chenchao/mingli/src/lib/ziwei-skill/calculator/bazi-enrich/
/Users/chenchao/mingli/src/lib/ziwei-skill/calculator/yiqi-core/
/Users/chenchao/mingli/src/lib/ziwei/
/Users/chenchao/mingli/src/lib/corpus/
/Users/chenchao/mingli/src/lib/ziwei-skill/analysis-facts.ts
/Users/chenchao/mingli/src/lib/interpret/stability.ts
/Users/chenchao/mingli/scripts/verify-bazi-baseline.ts
/Users/chenchao/mingli/scripts/verify-ziwei-baseline.ts
/Users/chenchao/mingli/scripts/verify-ziwei-ai-facts.ts
/Users/chenchao/mingli/scripts/verify-corpus-adapter.ts
```

仅做静态阅读和只读测试。不得编辑这些文件。

## 4. 必做审计项目

### A. 文件结构与统计校验

逐项检查：

- 规定文件是否全部存在。
- TSV 每行列数是否与表头一致。
- YAML 是否可以被标准解析器完整解析。
- JSONL 是否每行都能独立解析。
- `source_id`、`conflict_id`、`rule_id`、`case_id` 是否唯一。
- 汇总文件中的来源数、等级数、规则卡数、案例数是否与实际文件一致。
- 来源等级是否符合登记表定义。
- 所有规则引用的 source/conflict ID 是否真实存在。
- 是否存在字段错位、空字段、复合枚举或状态统计错误。

不能只使用 `wc -l` 判断 JSONL 数量；必须实际解析。

### B. 八字基础确定性规则

逐项校对并给出完整正确矩阵：

- 十天干阴阳和五行属性。
- 十天干 × 十天干共 100 组十神映射。
- 十二地支藏干及本气、中气、余气顺序。
- 五行生克。
- 地支六合、六冲、六害。
- 四组三合局。
- 三会局。
- 三刑、相刑和自刑的准确分类及适用条件。
- 十二长生。
- 纳音表。

同时比较 Mingli 中所有重复实现，列出同一规则在不同文件中的差异。

### C. 紫微基础确定性规则

逐项校对：

- 十干四化表及采用版本。
- 命宫、身宫定位基础规则。
- 五行局。
- 主星安置中可确定的基础关系。
- 大限起法中确定部分与流派部分。
- 真太阳时、早晚子时等是否被错误包装成唯一规则。

发现版本差异时不得自行合并，必须分别记录来源、版本和当前 Mingli 行为。

### D. 来源质量与证据链

检查：

- S0-S4 等级是否与来源性质相符。
- 所谓 S0 是否真的是可穷举、无流派争议的基础关系。
- 现代讲义、二手整理、OCR 文本是否被错误升级为原典证据。
- 引文是否真实支持规则，不得只因包含相同关键词就算支持。
- 是否存在来源不明、乱码、错分段、标题与正文不符。
- 同一内容是否在不同 skill 中重复出现。
- 每条 Tier A 规则是否至少有一个合格的直接来源，而不是跨模块旁证。

### E. 模块路由边界

确认以下边界是否被严格执行：

- 六爻规则不得作为八字或紫微排盘事实。
- 大六壬规则不得作为八字或紫微排盘事实。
- 中医资料只能作文化背景，不得生成疾病诊断。
- 道藏、诗词、戏曲和国学资料不得作为排盘算法依据。
- 现代课程讲义不能直接覆盖传统原典和确定性算法。
- 跨模块引用必须说明只用于术语比较还是事实验证。

逐行审查 `03-module-routing.tsv`，指出允许和禁止用途之间的冲突。

### F. 冲突与流派差异

逐条审计 `05-conflict-register.tsv`：

- 双方观点是否被准确描述。
- 引用是否真的支持对应观点。
- `status` 是否合理。
- 是否把“证据不足”错误标成“共识”。
- 是否把当前代码行为误写成传统规则。
- 是否存在应该拆成多个问题的复合冲突。

重点检查：

```text
早子时/晚子时与换日
真太阳时
格局判定优先级
调候用神与扶抑喜用神
六亲取象
大运起运岁数
紫微四化版本
```

### G. 规则卡逐条裁定

对 `07-rule-card-drafts.yaml` 的每一张卡逐条输出：

```text
correct
incorrect
incomplete
school_dependent
insufficient_evidence
cross_module_violation
```

每条裁定必须包含：

- `rule_id`
- 裁定状态
- 具体错误或缺失
- 正确候选表达
- 直接证据 source ID
- 原文文件路径和定位
- 是否适合进入确定性测试
- 置信度

不能把“高置信度”当作证据；必须解释置信度来自哪里。

### H. Golden case 候选审计

逐条检查 14 个候选案例：

- 输入是否完整。
- 历法、时区、地点、经度、真太阳时、换日口径是否明确。
- expected 是否为确定性事实，还是解释性判断。
- 是否有两个真正独立的来源。
- 是否可以晋级为金标准。

除非证据充分，否则保持 `usable_as_gold=false`。不得为了凑数量而晋级。

## 5. 外部资料使用规则

如果需要外部交叉验证：

- 优先使用可追溯的古籍影印、权威出版物或明确版本资料。
- 每个外部来源记录书名、作者、版本、页码或章节、访问地址和访问日期。
- 搜索摘要、论坛、短视频、营销文章、AI 回答不得作为规则证据。
- 网络资料只能补充验证，不得覆盖本地原始资料而不说明原因。
- 找不到可靠来源时，结论必须是 `insufficient_evidence`。

## 6. 明确禁止事项

### 禁止修改

- 不修改 `/Users/chenchao/mingli/src/`。
- 不修改 `/Users/chenchao/mingli/scripts/`。
- 不修改 `/Users/chenchao/mingli/public/`。
- 不修改 `package.json`、lockfile、数据库 schema。
- 不修改任何 corpus skill、`SKILL.md`、references 或 OCR 文件。
- 不格式化、覆盖或清理现有未提交文件。

### 禁止外部写操作

- 不 commit。
- 不 push。
- 不创建 Pull Request。
- 不 deploy。
- 不调用生产 API。
- 不写数据库。
- 不增加或扣除 credit。
- 不发送邮件、微信或第三方通知。

### 禁止接触敏感信息

- 不读取或输出 `.env*`。
- 不读取 Vercel、Resend、Google、Waffo 等密钥。
- 不读取真实用户资料、session、cookie、支付记录或账户数据。
- 报告中不得出现任何 token、private key、密码或个人隐私。

### 禁止方法

- 不通过多数投票裁决流派差异。
- 不用当前 AI 输出反推算法正确性。
- 不把另一个商业网站的结果当作唯一金标准。
- 不把相关性、象意或文化解释写成确定性计算规则。
- 不因一条规则看起来合理就跳过来源核验。

## 7. 允许执行的命令

允许执行只读命令：

```text
rg
find
sed
awk
wc
shasum
git status
git diff --stat
git diff -- <path>
```

允许运行现有本地验证：

```bash
npm run verify:bazi
npm run verify:ziwei
npm run verify:ziwei-ai
npm run verify:corpus
npm run verify:all
npx tsc --noEmit
npm run lint
npm run build
```

若命令可能写入缓存或生成文件，先跳过并在报告说明。不得安装依赖。

## 8. 输出目录与交付文件

只能在以下新目录写审计报告：

```text
/Users/chenchao/mingli/.codex/audits/grok-independent-corpus-audit-2026-07-15/
```

必须交付：

```text
00-status.md
01-structure-findings.tsv
02-rule-card-verdicts.tsv
03-algorithm-crosscheck.tsv
04-source-quality-findings.tsv
05-conflict-verdicts.tsv
06-golden-case-verdicts.jsonl
07-independent-summary.md
evidence/command-log.txt
evidence/source-citations.tsv
```

### `02-rule-card-verdicts.tsv` 最低字段

```text
rule_id
verdict
severity
finding
corrected_candidate
source_ids
evidence_path
evidence_locator
test_candidate
confidence
```

### `03-algorithm-crosscheck.tsv` 最低字段

```text
topic
implementation_a
implementation_b
same_or_different
expected
evidence
severity
```

## 9. 最终报告格式

`07-independent-summary.md` 必须按以下顺序：

1. 审计范围和未读取内容。
2. P0/P1/P2 findings，严重问题优先。
3. 规则卡状态统计。
4. 算法实现差异统计。
5. 来源和模块路由问题。
6. 冲突主题结论。
7. 金标准候选结论。
8. 可进入测试的规则清单。
9. 仍然证据不足的规则清单。
10. 实际执行命令和未完成事项。

每个 finding 必须包含文件路径和行号或记录 ID。不要只写概括性评价。

最终只允许给出以下两个总状态之一：

```text
READY_FOR_CODEX_COMPARISON: yes
READY_FOR_CODEX_COMPARISON: no
```

这个状态只表示报告是否完整到可以交给 Codex 交叉比对，不代表规则可以直接进入生产。

禁止使用：

```text
READY_FOR_PRODUCTION: yes
```

## 10. 完成标准

满足以下条件才算完成：

- 所有审计输入都已按要求读取。
- 所有规则卡逐条有 verdict。
- 十神 100 组已完整校对。
- 八字和紫微重复实现已逐项比较。
- 所有统计通过解析器重新计算，而非照抄汇总。
- 所有结论有可定位证据。
- 未修改任何业务代码、资料原文和敏感配置。
- `git status` 证明审计目录之外没有产生 Grok 修改。
- 没有 commit、push 或 deploy。

完成后，将整个输出目录交给 Codex 做三方差异比对；不要自行进入编码阶段。
