# Hermes 审查状态 — mingli 算法系统审查

**Audit root**: `/Users/chenchao/mingli/.codex/audits/mingli-algorithm-2026-07-13/`
**日期**: 2026-07-13
**审查执行**: Hermes (资料研究 + 证据整理 + 金标准样本准备)
**代码修改**: Codex (后续实现，不在本期范围内)

---

## Phase 状态

| Phase | 内容 | 状态 | 完成日期 |
|---|---|---|---|
| Phase 0 | 当前基线冻结 (git SHA / 现有验证脚本 / 代码地图) | **complete** | 2026-07-13 |
| Phase 1 | 1980 PDF 评估纠正 (匿名 fixture, 不从 PDF 提预期值) | **complete** | 2026-07-13 |
| Phase 1.5 | source register + claim ledger | **complete** | 2026-07-13 |
| Phase 2 | 确定性基础算法审查 (历法/十神/藏干/长生/纳音/四化/五行) | **complete** | 2026-07-13 |
| Phase 3 | 八字解释型算法审查 (格局/旺衰/调候) - 流派矩阵 | **complete** | 2026-07-13 |
| Phase 4 | 紫微确定性 + 流派审查 (核心排盘/辅星/身宫/四化) | **complete** (快照级) | 2026-07-13 |
| Phase 5 | 大运流年关系层 | **complete** (gap 报告) | 2026-07-13 |
| Phase 6 | AI 与算法边界 | **complete** | 2026-07-13 |
| Phase 7 | 最终汇总 + Codex 交接 | **complete** | 2026-07-13 |

---

## Gate 状态

| Gate | 验收条件 | 状态 |
|---|---|---|
| Gate A | 来源完成 (所有引用登记; S3/S4 限制说明; 无匿名作金标准) | pending |
| Gate B | 确定性样本完成 (十神 100/100, 长生 120/120, 四化 40/40, 纳音 60/60, 藏干 12/12) | pending |
| Gate C | 流派矩阵完成 (格局/旺衰/调候不压成唯一; 冲突有流派条件) | pending |
| Gate D | Codex 交接完成 (每项修改有文件/行为/fixture ID/证据) | pending |

---

## Phase 0 已确认基线

**Git SHA**: `5d3d67e416168714393b0f8e548308ce6f50de53`
**分支**: `main`
**工作区**: clean (改动 stash 在 `audit-baseline-2026-07-13`)

### Baseline 验证结果

| 验证脚本 | 退出码 | 备注 |
|---|---|---|
| `npm run verify:bazi` | 0 | pass |
| `npm run verify:ziwei` | 0 | pass |
| `npm run verify:hexagram` | 0 | pass |
| `npm run verify:credits` | 0 | pass |
| `npm run verify:naming` | 0 | pass |
| **`npm run verify:corpus`** | **1** | **FAIL**: `expected hit for yunqi-qiqian-daozang-corpus / 道藏` |
| `npm run verify:fengshui` | 0 | pass |
| `npm run verify:dream` | 0 | pass |
| `npm run verify:qian` | 0 | pass |
| `npm run verify:yinyuan` | 0 | pass |
| `npm run verify:daily` | 0 | pass |
| `npm run verify:account` | 0 | pass |
| `verify-ai-output-sanitize.ts` | 0 | pass |
| `npm run lint` | 0 | pass |
| `npx tsc --noEmit` | 0 | pass |

### Phase 0 期间发现

**FINDING-P0-001**: mingli corpus 适配器搜"道藏"在 `yunqi-qiqian-daozang-corpus` 漏命中。

- **证据**:
  - smoke case `corpus-smoke-cases.json` 要求 mustFind
  - `yunqi-qiqian-daozang-corpus/references/云笈七签-1.txt` line 1261/1268 含"道藏"字面
  - `mingli.findCorpusCitationsInSkill('yunqi-qiqian-daozang-corpus', ['道藏'], ...)` 返回 0 hits
- **根因待查**: 可能原因 (1) 简体 query 在繁体 OCR txt 上漏匹配 (2) 目录/索引过滤过激 (3) registry 配置错误
- **进入 discrepancy register**: yes (Phase 2.1 完成后)

---

## 硬边界（每次操作前自检）

1. ✅ 不修改 `src/`、`public/`、`package.json`、数据库、环境变量或生产配置
2. ✅ 不提交、不推送、不部署
3. ✅ 不调用收费 AI，不消耗用户 credit
4. ✅ 只读取代码、运行只读验证脚本、读取本地 corpus/PDF、创建审查文档和结构化样本
5. ✅ 所有新产物写入 `/Users/chenchao/mingli/.codex/audits/mingli-algorithm-2026-07-13/`
6. ✅ 匿名 PDF、AI 生成内容不得标为"算法权威"
7. ✅ 不写用户姓名/邮箱/账户/支付信息；1980 命盘用匿名 fixture ID `fixture-person-1980-10-23-0000-male-utc8`
8. ✅ 不复制现代版权资料长段原文，只存定位信息 + 结论摘要 + 必要短摘录