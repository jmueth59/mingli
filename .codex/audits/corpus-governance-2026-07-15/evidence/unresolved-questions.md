# Unresolved Questions — 留给 Codex 或后续

**审查日期**: 2026-07-15

## 1. mianxue-corpus / 夫妻宫 smoke case 期望错

**现象**: `npm run verify:corpus` baseline 失败，期望 `mianxue-corpus / 夫妻宫` mustFind=true。

**根因** (本 audit 调查结论): 相书《天下第一相书.txt》中"夫妻宫"只出现 2 次（line 16 `·夫妻宫` + line 6105 `夫妻宫`），**都是 3 字章节标识**（目录/索引），不是真内容。相书用"夫妻"而不是"夫妻宫"。

**smoke case 文件位置**: `~/.hermes/profiles/gui/skills/corpus-smoke-cases.json`（**不在 mingli 仓库**）

**Codex 处理建议**:
- 选项 A: 改 smoke case query 为"夫妻"（mustFind）
- 选项 B: 改 smoke case status 为 mustFind=false（expected 0 hits）
- 选项 C: 接受 verify:corpus 失败直到 smoke case 改

## 2. zengshiqiang-jiangyi-corpus 内容 OCR 失败

**现象**: 332 个文件 OCR 内容质量极差，文件首行 = "===PAGE-1===\n听"，部分含 mojibake "马拉雅·扳听哈有"

**根因**: 这些文件是**音频转文字**（喜马拉雅）输出，OCR 工具把它当成扫描页处理。原始内容是曾仕强讲易 332 段音频。

**Codex 处理建议**:
- 选项 A: 重新跑 OCR（需要重新下载音频文件）
- 选项 B: 标 S4 (匿名/未校对)，移除 corpus adapter 引用
- 选项 C: 标 incomplete，在 SKILL.md 顶部注明"内容未校对"

## 3. CONFLICT-001/002/003/005/008/009 缺乏 cross_verify

**现象**: 6 个冲突主题登记了两种立场，但**缺乏独立来源验证**。

**Codex 处理建议**:
- CONFLICT-001: 大六壬"三传刑" vs 八字"三刑" - 找独立八字原典（如子平真诠）验证
- CONFLICT-002: 全刑 vs 半刑 - 找独立传统原典验证
- CONFLICT-003: 六合 vs 合化 - 找独立原典验证
- CONFLICT-005: 真太阳时 - 找传统派独立论证
- CONFLICT-008: 六亲取象 - 找传统派 vs 现代派对照
- CONFLICT-009: 起运年龄 - 用实测案例对照（PDF 5 岁 vs mingli 7 岁，1980-10-23 早子时男）

## 4. 14 个 golden case candidates 全部 usable_as_gold=false

**现象**: 金标准候选全部需要 cross_verify 才能升级。

**Codex 处理建议**:
- 优先升级 CASE-001/003/004/005 (有 S1/S2 来源)
- 至少 2 个独立来源确认才能升级 usable_as_gold=true
- 跨模块对照（八字 vs PDF、紫微 vs iztro）是关键

## 5. CONFLICT-004 早子时/晚子时 vs 换日

**现象**: mingli 修过 hour/timeIndex bug，但 23:00-00:59 是否换日仍按统一规则。

**Codex 处理建议**:
- 选项 A: 界面让用户选择"早子时换日/不换日"流派
- 选项 B: 默认按主流规则（晚子时换日，早子时不换日）
- 选项 C: 同时输出两种结果让用户自选

## 6. CONFLICT-006 mingli 劫财 vs PDF 伤官生财

**现象**: mingli 子平派劫财格 vs PDF 民间派伤官生财格，对 1980-10-23 早子时男盘判定不同。

**Codex 处理建议**:
- 选项 A: UI 标注两种流派结论
- 选项 B: 默认按 mingli 子平派劫财，附 PDF 伤官生财作参考
- 选项 C: 让用户选择流派

## 7. 调候表未跨版本交叉验证 (CONFLICT-007)

**现象**: mingli TIAO_HOU 表只覆盖 10 日干 × 12 月，需至少 2 个独立穷通宝鉴版本对照。

**Codex 处理建议**:
- 找 1 个独立穷通宝鉴版本（公版）
- 用 verify-stability 脚本做对照测试
- 若发现差异，标 school_difference + 列出两个版本的取值