# Unresolved Questions — 留给 Codex 或后续

**审查日期**: 2026-07-13

## 1. corpus 道藏漏命中的根因（FINDING-P0-001）

**现象**: `verify:corpus` baseline 失败, 搜"道藏"在 `yunqi-qiqian-daozang-corpus` 返回 0 citations, 但 references/云笈七签-1.txt line 1261/1268/1268 含"道藏"字面

**可能根因** (Codex 需确认):
- 选项 A: 简体 query 在繁体 OCR txt 上漏匹配 (没有 expandToTrad)
- 选项 B: 目录/索引过滤过激 (hanCount < 25 或 25-60 无标点过滤跳过)
- 选项 C: registry 配置错误 (skill 没挂载到 corpus)
- 选项 D: file encoding 问题 (UTF-8 vs GBK)

**Codex 调查路径**:
1. 跑 `findCorpusCitationsInSkill('yunqi-qiqian-daozang-corpus', ['道藏'], { maxResults: 3 })` 直接看返回
2. 如果 0 → 看 loadedVolumes 加载是否成功 (dump loadedVolumes 调试)
3. 如果 loaded 不空 → 看每行过滤逻辑为什么跳过含"道藏"行
4. 如果 loaded 空 → 看 registry 配置

## 2. mingli 身宫算法 vs 标准紫微身宫算法

**现象**: 1980-10-23 早子时, mingli 身宫 = 戌(生月宫+生时), PDF 身宫 = 子(命宫逆数生月)

**两个学派都合理**, 但 Codex 是否应该:
- 选项 A: 保留 mingli 算法, 接受"mingli 是倪海厦一气流派身宫"事实
- 选项 B: 加"流派身份卡"让用户选
- 选项 C: 给两种身宫法同时输出, 让 AI/用户选

**Codex 调查路径**:
1. iztro npm 库身宫算法用哪种
2. 至少 1 份独立规则来源 (S1/S2) 验证 mingli 算法是否传统有据

## 3. mingli 旺衰权重溯源

**现象**: `wang-shuai.ts` 启发式权重 +5/+3/-3/-2/-1/+0.7/+0.3 等无显式 S1/S2 来源

**Codex 调查路径**:
1. 是否有任何 mingli 历史 commit / issue / doc 解释权重来源
2. 至少 1 份独立命理参考书 (邵伟华/李涵予/任铁樵) 给出类似的"月令权重"
3. 如果找不到 → 标"heuristic", prompt 给用户说明"权重是工程启发式"

## 4. 流年与大运四化缺算法

**现象**: mingli 有 `getSiHuaByGan` 但没有 `getDaXianSiHua` / `getLiuNianSiHua`

**Codex 调查路径**:
1. 复用 `getSiHuaByGan(daXianGan)` 实现 `getDaXianSiHua(daXianGan)`
2. 复用 `getSiHuaByGan(yearGan)` 实现 `getLiuNianSiHua(year)`
3. 这两个函数相对简单, 应该 1-2 天可实现

## 5. 紫微大限/流年宫叠加

**现象**: ziwei-standard.ts 没叠加层

**Codex 调查路径**:
1. 紫微大限计算: 按命宫逆数 + 步数 = 大限宫索引
2. 紫微流年: 按流年地支查宫位
3. 三宫叠加: 本命宫 + 大限宫 + 流年宫 三层四化/主星合并
4. 复杂度高, 需要独立验证

## 6. 1980-10-23 早 1 点男 vs 00:00 早子时男

**现象**: 你之前 (今天会话之前) 用 1980-10-23 早 1 点男的 mingli 排盘 + corpus 注入;
但 PDF + 本次 audit 用 1980-10-23 00:00 (早子时)

**两个不同时辰不同命盘** (时柱不同):
- 早 1 点 = 丑时 → 时柱乙丑
- 00:00 = 子时 → 时柱甲子

**Codex 调查路径**:
1. 之前的 corpus 注入 (15 条) 是针对早 1 点还是 00:00?
2. 两种命盘都需要独立验证 corpus 命中

## 7. PDF 穷通宝鉴·三秋己土原文 = 独立 S1 来源

**现象**: PDF §2.2 完整引用穷通宝鉴原文 (4 句), 但 PDF 整体是 S4 来源

**矛盾**: 原文本身是公版经典 (S1), 但 PDF 上下文不可信

**Codex 调查路径**:
1. 把这 4 句原文作为独立 S1 来源登记到 source-register.tsv
2. 单独引用,不绑定 PDF 文件
3. 用于调候 fixture 验证

## 8. v1.1 prompt 改动 vs baseline SHA

**现象**: 我之前改的 v1.1 prompt (YAML + 触发词 + 流派身份卡 + 金标准约束 + 决策树 + 诚实边界) 在 git stash `audit-baseline-2026-07-13` 里, **未应用**到 baseline SHA `5d3d67e`

**Codex 决定**:
- 选项 A: 接受 baseline `5d3d67e` 作为 Phase 0 锚点, Codex 接手后单独提 v1.1 改动
- 选项 B: Codex 接手时 `git stash pop` 接受 v1.1, 然后跑 audit 看是否需要再补 fixture

## 9. stability.ts 的"调候用神"字段口径

**现象**: PDF "先癸后丙 + 辛辅" 4 字, mingli `getTiaoHou` 给 3 字, stability 用 normalized intersection 比较

**Codex 调查路径**:
1. mingli 的 `getTiaoHou` 是否完整覆盖穷通宝鉴原典?
2. 120 格调候是否每个格至少 1 个主用神?
3. 如果调候表本身是启发式, stability 的"调候匹配"价值有限

## 10. Vercel 部署链 vs audit base

**现象**: commit `c4c53b8` + `4ac3bd5` + `89852e5` + `42ec1d4` + `4a6fea1` push 成功, 但 mingli.dev prod bundle hash 仍是 `page-43ad84dfc3cc4d02.js` (10 小时前的 build)

**可能原因**:
- Vercel webhook 没监听 `jmueth59/mingli` 仓库
- Vercel 关联的是其他 git 仓库

**Codex 调查路径**:
1. 去 Vercel 后台 → mingli 项目 → Settings → Git → 检查关联仓库
2. 如果关联错, 重新关联并 Redeploy

---

**这些 unresolved questions 不会阻塞 Codex 接手 (Phase 7 已经 READY_FOR_CODEX), 但每个问题都需要 Codex 单独决策。**