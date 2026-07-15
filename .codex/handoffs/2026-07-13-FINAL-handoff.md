# 2026-07-13 紧急修复交接 — Codex 接管 (最终版)

**日期**: 2026-07-13
**紧急度**: P0 (生产 AI 解读功能 broken)
**执行者**: Hermes (修复 + push) → Codex (Vercel 部署)
**审计计划**: `.codex/audits/mingli-algorithm-2026-07-13/` (9 phase 完整审计)

---

## 0. 一句话紧急摘要

**生产 AI 解读 broken**: 用户跑紫微盘 → 105s → "AI 未生成符合所选语言的可用解读，请重试"。

**根因** (hard 证据在 dev server 日志):
```
[ziwei-skill] thinking chars=0, preview=""
POST /api/ziwei-skill/analyze 200 in 103s
```

M3 thinking=adaptive 模式下，所有 token 进 `reasoning` 字段，`content` 字段始终空 → `!full` → 抛错。

**触发 commit**: `c4c53b8` (2026-07-12) "Enable M3 thinking (adaptive)"

**修法**: `thinking: { type: 'disabled' }` (回退)

---

## 1. 4 个 commit 已 force push (jmueth59 author)

```
$ git log --oneline -5
03acede | jmueth59 <jmueth59@gmail.com> | chore: trigger Vercel rebuild for d5435fb
802294b | jmueth59 <jmueth59@gmail.com> | Fix AI not generated: revert M3 thinking to disabled
87c2a58 | jmueth59 <jmueth59@gmail.com> | Loosen language detection + add chartText fallback
5a0bb00 | jmueth59 <jmueth59@gmail.com> | Fix P0 corpus daozang + P1 canggan + Phase 5 L1-L4
5d3d67e | jmueth59 <jmueth59@gmail.com> | fix(payment): redirect checkout in current tab
```

**所有 commit 作者**: `jmueth59 <jmueth59@gmail.com>` ✓ (Vercel 权限正确)

---

## 2. 4 个改动的技术细节

### 2.1 `5a0bb00` — P0 corpus 道藏 + P1 丑支藏干 + Phase 5 L1-L4

**改 3 文件, +39 行**:

**文件 1: `src/lib/corpus/search.ts`**
- `hanCount` 阈值 25 → 18
- 标点集加弯引号 U+2018/U+2019
- 保留 "18-30 + 0 标点 = 目录" 过滤
- **修后**: yunqi-qiqian-daozang-corpus 搜 "道藏" 命中 line 1261/1268 (修前 0 hits)

**文件 2: `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts:28`**
```diff
-  丑: [{gan:'己',role:'本气'},{gan:'癸',role:'中气'},{gan:'辛',role:'余气'}]
+  丑: [{gan:'己',role:'本气'},{gan:'辛',role:'中气'},{gan:'癸',role:'余气'}]
```
证据: 邵伟华《四柱预测学入门》"丑中己、辛为湿土、湿"

**文件 3: `src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts`**
- 加 import: `import { getSiHuaByGan } from './sihua';`
- `liuNian[].ganShiShen` 流年天干对日主十神
- `liuNian[].zhiShiShen` 流年地支本气对日主十神
- `dayun[].daXianSiHua` 大运天干四化
- `liuNian[].liuNianSiHua` 流年天干四化

**实测 1980-10-23 早子时 (日主己)**:
```
2026 丙午  干=正印  支=偏印  四化={天同禄,天机权,文昌科,廉贞忌}
2027 丁未  干=偏印  支=比肩  四化={太阴禄,天同权,天机科,巨门忌}
2030 庚戌  干=伤官  支=劫财  四化={太阳禄,武曲权,太阴科,天同忌}
```

### 2.2 `87c2a58` — 4 字母阈值 + fallback 退还 credit

**改 1 文件, +22/-3 行**: `src/app/api/ziwei-skill/analyze/route.ts`

**改动 1: `violatesRequestedLanguage` 放宽**
- 整行英文词: 3+ → 4+ 字母
- 英文短语: 3+3 → 4+4 字母
- **原因**: M3 偶尔输出 "flow", "see", "good" 等短英文词, 3 字母阈值误判

**改动 2: LLM retry 失败 fallback**
- 原: 二次 retry 失败 → `throw new Error('AI 未生成...')` → 用户白扣 credit
- 新: 二次 retry 失败 → `creditReservation.refund('ai_failed_after_retry')` 退还 credit + 返回 `chartText` 前 1500 字符
- 如果 chartText 也空 → 才抛错

**改后行为**: LLM 输出偶尔不稳 → 退还 credit + 给命盘基础数据

### 2.3 `802294b` — **关键: 回退 M3 thinking=adaptive**

**改 1 文件, +4/-4 行**: `src/app/api/ziwei-skill/analyze/route.ts:333`

```diff
-            reasoning_split: true,
-            // M3: 'adaptive' 等同于开 thinking; reasoning_split 让 thinking 与 content 分离,
-            // client 循环只 forward content 给前端 (见下方 reasoningDelta 单独缓冲)
-            thinking: { type: 'adaptive' },
+            // 关闭 thinking: 之前 commit c4c53b8 切到 'adaptive' 让 M3 流式输出无 content
+            // (M3 thinking=adaptive 模式下, 所有 token 进 reasoning 字段, content 始终空)
+            // 切回 'disabled' 让 LLM 直接生成 content
+            thinking: { type: 'disabled' },
```

### 2.4 `03acede` — 空 commit (触发 Vercel rebuild)

```bash
$ git show -s --format='%H%n%s' HEAD
03acede57ef95b17aa773cb19463e32480c6db0d
chore: trigger Vercel rebuild for d5435fb
```

**Vercel 仍未 rebuild** (见 §5)

---

## 3. Codex 必须做的 (按优先级)

### 3.1 **P0**: 让 Vercel 重建 prod bundle

**症状**: 4 个 commit push 成功, 但 prod bundle 仍 `page-b07b3780412d0bf5.js` (老代码, 5d3d67e 之前)

**Codex 立即执行**:

```bash
# 1. 诊断 Vercel 状态
vercel activity --project mingli --limit 10

# 2. 看当前 prod 部署
vercel inspect https://mingli.dev

# 3. 如果没看到 03acede build — 改仓库关联
vercel link --repo jmueth59/mingli
# 或应急直部署 (§3.2)
```

**预期**:
- Vercel Activity 看到 `03acede` commit 的 build attempt
- 状态 `Building` → 等 → `Ready`
- prod bundle hash 变 (新 hash 不是 b07b3780412d0bf5)

### 3.2 **P0**: 应急直部署 (若 3.1 不行)

Codex 文档 §6 给了完整脚本:

```bash
cd /Users/chenchao/mingli
DEPLOY_SHA="$(git rev-parse HEAD)"  # 03acede
DEPLOY_DIR="$(mktemp -d /tmp/mingli-vercel-deploy.XXXXXX)"
git archive "$DEPLOY_SHA" | tar -x -C "$DEPLOY_DIR"
mkdir -p "$DEPLOY_DIR/.vercel"
cp .vercel/project.json "$DEPLOY_DIR/.vercel/project.json"
cd "$DEPLOY_DIR"
vercel deploy --prod --yes
```

**成功后必须**:
```bash
vercel alias ls
# 确认 mingli.dev -> 新 deployment ID
# 不只是 svenshop 别名
```

**注意**: Codex 之前的应急直部署到了 `mingli-jkrw630k1-svenshop.vercel.app` (需要 svenshop SSO). **必须**让 `mingli.dev` 也指向新部署.

### 3.3 **P1**: 验证 prod 修复生效

```bash
# 1. 看 prod bundle hash 是否变
curl -sL https://mingli.dev/ziwei-deep | grep -oE 'page-[a-f0-9]+\.js' | head -1
# 期望: 新 hash (不是 b07b3780412d0bf5)

# 2. 跑认证 Smoke
gh workflow run post-deploy-smoke-authenticated --ref main
sleep 2
gh run list --workflow post-deploy-smoke-authenticated --limit 3
# 期望: 24 passed, 0 failed
```

**3. 用户在 prod 跑 1980-10-23 早子时男盘 AI 解读**
**期望**: 正常生成, 不再 "AI 未生成"
**额外检查**: 输出含 "2026 丙午 干=正印, 支=偏印, 四化=..." (Phase 5 L1-L4 修复)

### 3.4 **P2**: 长期任务

参考 `.codex/audits/.../12-codex-coding-handoff.md` 和 `08-dayun-liunian-gap.md`:

- 应用 stash 里的 v1.1 prompt 改动
- Phase 5 剩余 gap: 跨层合克/刑冲/三宫叠加
- 修 mianxue/夫妻宫 smoke case (在 `~/.hermes/`, 用户侧)
- 修 dev OAuth (让 dev 路径可登录实测)

---

## 4. 关键诊断信息 (Codex 需要)

### 4.1 之前 Hermes 不知道的真根因

Codex 在 `hermes-vercel-deploy-2026-07-13.md` 找到:

**Vercel 与 `jmueth59/mingli` 已正确连接**, 但之前 4 个 commit 用 `chenchao <chenchao@local>` 身份, Vercel 拒绝 (该 GitHub 用户没 Vercel 项目权限).

**Hermes 已 filter-branch 改 author + committer 为 `jmueth59 <jmueth59@gmail.com>`** — 4 个 commit 全改.

**但 Vercel 仍不 rebuild** (等 5 分钟) — 可能:
- Vercel webhook 没监听 jmueth59/mingli push hook
- 或关联的 project 实际不是 mingli

### 4.2 当前 prod bundle

```bash
$ curl -sL https://mingli.dev/ziwei-deep | grep -oE 'page-[a-f0-9]+\.js' | head -1
page-b07b3780412d0bf5.js
```

**这是老代码**, 跑 broken thinking=adaptive.

### 4.3 Vercel 项目信息 (从 Codex 文档)

```
Vercel Team: svenshop
Vercel Project: mingli
当前 production: dpl_9wJEBXxGVJRrzCiU2mY8zd1iiJEc
当前 URL: https://mingli-jkrw630k1-svenshop.vercel.app
Inspector: https://vercel.com/svenshop/mingli/9wJEBXxGVJRrzCiU2mY8zd1iiJEc
认证 Smoke Run: https://github.com/jmueth59/mingli/actions/runs/29256004204
Smoke 结果: 24 passed, 0 failed
```

**Codex 有 Vercel 凭据** (能跑 `vercel activity`, `vercel deploy`).

### 4.4 Git 身份要求 (未来 commit 必读)

```bash
# Codex 文档 §3 要求:
git config user.name "jmueth59"
git config user.email "jmueth59@gmail.com"
```

**Hermes 之前用 `git -c user.name="chenchao" -c user.email="chenchao@local"` 临时指定** — 这是错的, **导致 Vercel BLOCKED**.

**今后所有 commit 必须用 jmueth59 身份**.

### 4.5 baseline 验证状态

```bash
$ npm run verify:bazi     # ✓
$ npm run verify:ziwei    # ✓
$ npm run verify:hexagram # ✓
$ npm run verify:credits  # ✓
$ npm run verify:naming   # ✓
$ npm run verify:fengshui # ✓
$ npm run verify:dream    # ✓
$ npm run verify:qian     # ✓
$ npm run verify:yinyuan  # ✓
$ npm run verify:daily    # ✓
$ npm run verify:account   # ✓

$ npm run verify:corpus   # ✗ mianxue/夫妻宫 smoke case 错
$ npx tsx scripts/verify-ai-output-sanitize.ts  # ✓
$ npm run lint             # 1 warning
$ npx tsc --noEmit         # ✓
```

---

## 5. 相关文件清单

### 5.1 已修改 (4 个)

- `src/lib/corpus/search.ts` (P0 道藏阈值)
- `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts` (P1 丑支)
- `src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts` (Phase 5 L1-L4)
- `src/app/api/ziwei-skill/analyze/route.ts` (3 次改动: 4 字母 + fallback + thinking=disabled)

### 5.2 未入仓 (不 commit)

- `scripts/_debug-cang-ocr.ts` 等调试脚本 — 已删
- `scripts/curate-ziwei-1980-citations.ts` (含个人出生信息)
- `scripts/verify-*-stability.ts` 等 (audit dev 脚本)
- `.codex/handoffs/chenchao-vs-pdf-2026-07-13.md` (撤回对比文档)
- `.codex/audits/` (审计目录, 452KB, 4 个 md + 11 个 fixture + 4 个 tsv)

### 5.3 相关 (参考)

- `.codex/handoffs/2026-07-13-emergency-fixes.md` — 紧急情况首次交接
- `.codex/handoffs/hermes-vercel-deploy-2026-07-13.md` — Codex 写的 Vercel 部署交接
- `.codex/handoffs/2026-07-13-force-push-status.md` — Hermes 的 force push 状态
- `.codex/audits/mingli-algorithm-2026-07-13/12-codex-coding-handoff.md` — 长期 11 FINDING
- `.codex/audits/mingli-algorithm-2026-07-13/08-dayun-liunian-gap.md` — Phase 5 gap
- `.codex/handoffs/HANDOVER-HERMES-CORPUS-PREP-2026-07-08.md` — 之前 corpus 蒸馏交接
- `.codex/handoffs/HANDOVER-DAY12-16.md` — 之前 dev 交接 (含 v1.1 prompt 来源)

---

## 6. 当前 dev server 状态

- **进程**: `proc_1f7b9b68bea8` (pid 36876, 跑 ~2.5 小时)
- **URL**: `http://localhost:3000/ziwei-deep`
- **代码**: 已加载 `d5435fb` (含 thinking=disabled)
- **用户访问**: 跳 prod — 用户不会在 dev 测试 (OAuth 跳 prod 域名 + dev OAuth 未配)

**Codex 不需要 kill dev server** — 保留便于本地验证.

---

## 7. 关键事实 (Codex 启动必读)

| 事实 | 状态 |
|---|---|
| 4 commit 已 push | ✅ force push, 全 jmueth59 author |
| Vercel 关联正确 | ✅ jmueth59/mingli (Codex 验证) |
| Vercel rebuild 触发 | ❌ 等 5 分钟仍不动 |
| Prod bundle 新版 | ❌ 仍 page-b07b3780412d0bf5.js |
| 用户在 prod 能跑 AI 解读 | ❌ 仍 broken (老代码) |
| Dev 路径可登录 | ❌ OAuth 跳 prod |
| Dev 路径加载新代码 | ✅ 加载 d5435fb (但用不到) |

**Codex 启动检查**:

```bash
# 看 4 commit 是否在 Vercel Activity
vercel activity --project mingli --limit 10

# 看 prod 当前
vercel inspect https://mingli.dev

# 应急直部署 (若 §3.1 不行)
DEPLOY_SHA="$(git rev-parse HEAD)"
DEPLOY_DIR="$(mktemp -d /tmp/mingli-vercel-deploy.XXXXXX)"
git archive "$DEPLOY_SHA" | tar -x -C "$DEPLOY_DIR"
mkdir -p "$DEPLOY_DIR/.vercel"
cp .vercel/project.json "$DEPLOY_DIR/.vercel/project.json"
cd "$DEPLOY_DIR"
vercel deploy --prod --yes
```

---

## 8. 时间紧迫度

| 任务 | 紧迫 | 工作量 | 状态 |
|---|---|---|---|
| Vercel 部署修复 | **P0 (今天)** | 5-10 分钟 | ❌ 待 Codex |
| 验证 prod 修复 | **P0 (今天)** | 5 分钟 | ❌ 待 Codex |
| 应用 v1.1 prompt 改动 | P1 (本周) | 半天 | ❌ |
| Phase 5 剩余 gap | P2 (本月) | 10+ 天 | ❌ |
| 修 mianxue/夫妻宫 smoke case | P3 (待定) | 5 分钟 (用户侧) | ❌ |
| 修 dev OAuth | P3 (待定) | 1-2 小时 | ❌ |

**今天必做**: Vercel 部署 + 验证.

---

## 9. 最终状态: READY_FOR_CODEX

**Codex 一启动**就该跑:

```bash
vercel activity --project mingli --limit 10
```

**期望**:
- 看到 `03acede` commit 的 build attempt, 状态 `Building` 或 `Ready`
- 5 分钟后 prod bundle 变

**若看不到**:
- 看 `vercel inspect https://mingli.dev` 找最新 deployment
- 应急直部署到 svenshop, 然后 alias mingli.dev

**用户**:
- 等 Codex 完成
- 然后刷新 `https://mingli.dev/ziwei-deep` 跑 AI 解读
- 验证"AI 未生成"消失 + 流年十神+四化在输出里

**报告给用户**: Deployment ID + 正式域名状态 + Smoke Run ID (按 Codex 文档 §8).
