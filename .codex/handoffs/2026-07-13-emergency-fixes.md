# 2026-07-13 紧急修复交接 — Codex 接管

**日期**: 2026-07-13
**紧急度**: P0 (生产 AI 解读功能 broken)
**执行者**: Hermes (已 commit + push) → Codex (请接手剩余部署 + 验证)
**审计计划**: `.codex/audits/mingli-algorithm-2026-07-13/`（已完成的 9 phase 审计）

---

## 0. 紧急情况摘要

**生产 AI 解读功能 broken**——用户跑紫微盘解读，105 秒后看到 "AI 未生成符合所选语言的可用解读，请重试"。

**根因**（dev server 日志 hard 证据）：
```
[ziwei-skill] thinking chars=0, preview=""
POST /api/ziwei-skill/analyze 200 in 103s
```
M3 thinking=adaptive 模式下，所有 token 进 `reasoning` 字段，`content` 字段始终空 → `!full` → 抛错。

**触发 commit**: `c4c53b8` "Enable M3 thinking (adaptive) + separate sanitizer buffer for thinking" (2026-07-12, 推 main)

**修法**: `thinking: { type: 'disabled' }`（回退到 `c4c53b8` 之前的状态）。LLM 恢复直接生成 content。

**已 commit + push 但 prod 还没更新**——Vercel 部署链问题（详见 §5）。

---

## 1. 4 个 commit 全部已 push 到 jmueth59/mingli

```
d5435fb Fix AI not generated: revert M3 thinking to disabled
f6bf412 Loosen language detection + add chartText fallback on AI retry failure
c25a5e1 Fix P0 corpus daozang + P1 canggan + Phase 5 L1-L4 (liunian/dayun shishen+sihua)
b6382d4 chore: trigger Vercel rebuild for d5435fb (空 commit, 测试)
```

| commit | 改了 | 状态 |
|---|---|---|
| `c25a5e1` | 3 文件 (search.ts + tables.ts + bazi.ts) | pushed |
| `f6bf412` | 1 文件 (analyze/route.ts) | pushed |
| `d5435fb` | 1 文件 (analyze/route.ts) | pushed |
| `b6382d4` | 空 commit (触发 Vercel rebuild) | pushed |

`git log --oneline -5` 在 jmueth59/mingli 上确认。

---

## 2. 4 个改动的技术细节

### 2.1 `c25a5e1` — P0 corpus 道藏 + P1 丑支藏干 + Phase 5 L1-L4

**文件 1: `src/lib/corpus/search.ts`**
- 改 `hanCount` 阈值: 25 → 18
- 加标点集含弯引号 U+2018 / U+2019（相书/古籍常用）
- 保留"hanCount 18-30 + 0 标点 = 目录"过滤
- 改后: yunqi-qiqian-daozang-corpus 搜"道藏"命中 line 1261/1268 (修前 0 hits)

**文件 2: `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts:28`**
- 改前: `丑: [{gan:'己',role:'本气'},{gan:'癸',role:'中气'},{gan:'辛',role:'余气'}]`
- 改后: `丑: [{gan:'己',role:'本气'},{gan:'辛',role:'中气'},{gan:'癸',role:'余气'}]`
- 证据: 邵伟华《四柱预测学入门》"丑中己、辛为湿土、湿"

**文件 3: `src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts`**
- 加 import: `import { getSiHuaByGan } from './sihua';`
- 加流年十神字段: `liuNian[].ganShiShen` (天干对日主)
- 加流年地支十神: `liuNian[].zhiShiShen` (本气对日主)
- 加大运四化: `dayun[].daXianSiHua` (复用 getSiHuaByGan)
- 加流年四化: `liuNian[].liuNianSiHua`

**验证** (实测 1980-10-23 早子时):
```
2026 丙午  干=正印  支=偏印  四化={天同禄,天机权,文昌科,廉贞忌}
2027 丁未  干=偏印  支=比肩  四化={太阴禄,天同权,天机科,巨门忌}
```

### 2.2 `f6bf412` — 4 字母阈值 + fallback 退还 credit

**文件: `src/app/api/ziwei-skill/analyze/route.ts`**

**改动 1: `violatesRequestedLanguage` 放宽**:
- 整行英文词: 3+ 字母 → 4+ 字母
- 英文短语: 3+3 字母 → 4+4 字母
- 原因: M3 偶尔输出"flow", "see", "good" 等短英文词, 3 字母阈值误判

**改动 2: LLM retry 失败 fallback**:
- 原: 二次 retry 失败 → `throw new Error('AI 未生成...')` → 用户白扣 credit
- 新: 二次 retry 失败 → `creditReservation.refund('ai_failed_after_retry')` 退还 credit + 返回 `chartText` 前 1500 字符
- 如果 chartText 也空 → 才抛错

**改后行为**:
- LLM 偶尔输出不稳 → 退还 credit + 给命盘基础数据
- 用户不会白花钱

### 2.3 `d5435fb` — **关键：回退 M3 thinking=adaptive**

**文件: `src/app/api/ziwei-skill/analyze/route.ts:333`**

**改前** (commit c4c53b8 引入的):
```ts
reasoning_split: true,
thinking: { type: 'adaptive' },
```

**改后**:
```ts
// 关闭 thinking: 之前 commit c4c53b8 切到 'adaptive' 让 M3 流式输出无 content
// (M3 thinking=adaptive 模式下, 所有 token 进 reasoning 字段, content 始终空)
// 切回 'disabled' 让 LLM 直接生成 content
thinking: { type: 'disabled' },
```

**dev server 实测验证**:
- 修前: `thinking chars=0, preview=""` (LLM 不输出 content)
- 修后: 待 Codex 验证（应该是正常 content 输出）

### 2.4 `b6382d4` — 空 commit（触发 Vercel rebuild 失败）

Vercel 仍然不响应 push——见 §5。

---

## 3. Codex 必须做的（必做）

### 3.1 **P0**: 让 Vercel 重建 prod bundle

**症状**: 4 个 commit push 到 jmueth59/mingli 成功，但 prod bundle hash 仍是 `page-b07b3780412d0bf5.js`（老代码）。

**诊断步骤**:
1. 登录 Vercel dashboard → mingli 项目
2. **Settings → Git → Connected Git Repository** 查关联的 git 仓库
3. **Deployments tab** 查最近 deploy 的 commit hash
4. 看是否有 commit `b6382d4` / `d5435fb` / `f6bf412` / `c25a5e1`

**最可能根因**: Vercel 关联的 git 仓库**不是 jmueth59/mingli**——之前 Codex 交接文档 (.codex/handoffs/) 提到 mingli.dev 是 `svenshop` 账号（不是 jmueth59）。

**修法** (按优先级):
1. **改关联**: Vercel → Settings → Git → 改成 `jmueth59/mingli` → 主分支 `main` → Save
2. **手动 Redeploy**: Deployments tab → 找 commit `d5435fb` → "..." 菜单 → Redeploy
3. **等自动 rebuild**: 已 push 4 个 commit, 等 5-30 分钟

**验证**:
```bash
curl -sL https://mingli.dev/ziwei-deep | grep -oE 'page-[a-f0-9]+\.js' | head -1
# 期望: 新 hash (不是 page-b07b3780412d0bf5.js)
```

### 3.2 **P1**: 验证修复生效

dev server 已加载 `d5435fb`。验证步骤:

```bash
cd /Users/chenchao/mingli
git status  # 工作区干净
git log --oneline -5  # 看到 d5435fb

# dev 路径测试 (需要登录 — dev OAuth 未配, 跳到 prod)
# 用户应在 prod 测试
```

**用户反馈**: "换登录账号就跳到 mingli.dev" — dev path 没法登录（auth 跳 prod 域名 + dev OAuth 未配）。

**用户已用新 prod 账户测** — 仍遇到 "AI 未生成"（因为 prod 还是老代码）。修 Vercel 后再测。

### 3.3 **P2**: 完成 Phase 5 剩余 gap

`.codex/audits/mingli-algorithm-2026-07-13/08-dayun-liunian-gap.md` 列了 5 项未做:

- 跨层天干合克 (Phase 5 L5) — 2-3 天
- 跨层地支关系 (Phase 5 L6) — 3 天
- 换大运交界年 (Phase 5 L7) — 2 小时
- 紫微三宫叠加 (Phase 5 L9) — 5 天
- 用户测 L1-L4 修复在 AI 解读里是否显示流年十神+四化

### 3.4 **P3**: 应用 stash 里的 v1.1 prompt 改动

之前 audit 时 stash 出去，没应用。Vercel 没拉所以不紧急，prod 仍是 v1.0 prompt。

**改动**:
- YAML frontmatter
- 触发词路由
- 流派身份卡（mingli 倪海厦一气流派）
- 金标准硬约束（5 项 enrichment 字段）
- 决策树 (judgeGeJu 流程)
- 诚实边界（罕见命格/超范围/非命理问题）

**位置**: `src/lib/ziwei-skill/prompts/ziwei-prompt.md` (现 v1.0)

**风险**: 决策需 Codex 拍板（"mingli 是倪海厦一气流派"是产品定位选择）。

---

## 4. 相关文件清单

### 4.1 已修改（4 个）

- `src/lib/corpus/search.ts` (P0 道藏阈值)
- `src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts` (P1 丑支)
- `src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts` (Phase 5 L1-L4)
- `src/app/api/ziwei-skill/analyze/route.ts` (3 次改动: 4 字母 + fallback + thinking=disabled)

### 4.2 未入仓（不 commit）

- `scripts/_debug-cang-ocr.ts` 等调试脚本 — 已删
- `scripts/_simulate-*.ts` — 已删
- `scripts/curate-ziwei-1980-citations.ts` — 之前 audit 时写的（含个人出生信息）— 应不入仓
- `scripts/verify-*-stability.ts` 等 — audit dev 脚本
- `.codex/handoffs/chenchao-vs-pdf-2026-07-13.md` — 撤回对比文档 (含违规判断)

### 4.3 相关（参考）

- `.codex/audits/mingli-algorithm-2026-07-13/` — 完整审计
- `.codex/audits/.../12-codex-coding-handoff.md` — 审计阶段的 Codex 交接（10 个 FINDING）
- `.codex/audits/.../08-dayun-liunian-gap.md` — Phase 5 gap
- `.codex/handoffs/HANDOVER-HERMES-CORPUS-PREP-2026-07-08.md` — 之前 corpus 蒸馏交接
- `.codex/handoffs/HANDOVER-DAY12-16.md` — 之前 dev 交接（含 v1.1 prompt 来源）

---

## 5. 关键问题 (Codex 必须解决)

### 5.1 Vercel 部署链断了

**症状**:
- 4 个 commit push 到 jmueth59/mingli 成功（main branch）
- prod bundle hash 仍是 `page-b07b3780412d0bf5.js`（**5d3d67e 之前**的版本）
- Vercel CLI 在 Hermes sandbox 联网失败（`fetch failed`）
- Vercel API 需 token

**最可能根因**: Vercel 关联的 git 仓库**不是 jmueth59/mingli**——之前 Codex 交接文档提到 mingli.dev 是 `svenshop` 账号。

**Codex 必须做**:

1. 登录 Vercel（用 Vercel API token 或浏览器）
2. 检查 mingli 项目的 Connected Git Repository
3. 如果是 `svenshop/mingli` 或其他 → 改关联 → 或把我 commit 推到正确仓库
4. 触发 Redeploy

**推仓库**（如果是 svenshop）:
```bash
git remote add svenshop https://github.com/svenshop/mingli.git  # 实际 URL 待确认
git push svenshop main
```

**或**:
```bash
# 改 origin 到 svenshop (如果 Vercel 真关联 svenshop)
git remote set-url origin https://github.com/svenshop/mingli.git
git push origin main
```

### 5.2 dev OAuth 未配置

**症状**: 用户说"换登录账号就跳到 mingli.dev" — dev 路径 login 跳 prod 域名。

**根因**:
- `src/app/api/auth/*/route.ts` 都用 `process.env.NEXT_PUBLIC_SITE_URL || 'https://mingli.dev'`
- `.env.local` 没设 `NEXT_PUBLIC_SITE_URL`
- dev OAuth client_id/secret 也没设

**Codex 修法**:
- 加 `.env.development.local` 设 `NEXT_PUBLIC_SITE_URL=http://localhost:3000` (已加, 但没 commit)
- dev OAuth client_id/secret 需要从 Google/Apple 开发者控制台另开 dev 凭据

### 5.3 mianxue / 夫妻宫 smoke case 错

**症状**: `npm run verify:corpus` 仍 fail — `mianxue-corpus / 夫妻宫` smoke case 期望 mustFind。

**根因** (Phase 2 调查): 相书 `天下第一相书.txt` 里 "夫妻宫" 只出现 2 次 (line 16 `·夫妻宫`, line 6105 `夫妻宫`)，**都是 3 字章节标识** (目录)，不是真内容。**smoke case 期望错**——相书用"夫妻"不用"夫妻宫"。

**smoke case 文件位置**: `~/.hermes/profiles/gui/skills/corpus-smoke-cases.json`（**不在 mingli 仓库**——Hermes 改不了）。

**Codex 修法**: 让用户**修改 smoke case** — 或给"夫妻"加 mustFind，或改 query 为 "夫妻"。或**接受 verify:corpus 失败**（道藏 P0 已修）。

---

## 6. 当前 baseline 状态

### 6.1 跑通的 baseline

```bash
cd /Users/chenchao/mingli
git checkout 5d3d67e  # baseline
npm run verify:bazi       # ✓
npm run verify:ziwei      # ✓
npm run verify:hexagram   # ✓
npm run verify:credits     # ✓
npm run verify:naming      # ✓
npm run verify:fengshui   # ✓
npm run verify:dream       # ✓
npm run verify:qian        # ✓
npm run verify:yinyuan     # ✓
npm run verify:daily       # ✓
npm run verify:account     # ✓
npx tsx scripts/verify-ai-output-sanitize.ts  # ✓
npm run lint               # 1 warning (0 errors)
npx tsc --noEmit           # ✓
```

### 6.2 失败的 baseline

```bash
npm run verify:corpus      # ✗ mianxue/夫妻宫 smoke case 错 (见 §5.3)
```

**其他** (Hermes 写的 dev 脚本) 在 stash 里:
```bash
npx tsx scripts/verify-searchskill-bucketing.ts  # 模块未找到 (被 stash)
npx tsx scripts/verify-stability.ts               # 模块未找到
```

---

## 7. dev server 状态

- **进程**: `proc_1f7b9b68bea8` (pid 36876, 跑 ~2 小时)
- **URL**: `http://localhost:3000/ziwei-deep`
- **代码**: 已加载 `d5435fb` (含 thinking=disabled)
- **用户访问**: 跳 prod — 用户不会在 dev 测试

**Codex 不需要 kill dev server**——保留便于 Codex 本地验证。

---

## 8. 关键证据文件

### 8.1 dev server 日志 (last 10 lines)

```
[ziwei-skill] thinking chars=0, preview=""
POST /api/ziwei-skill/analyze 200 in 103s
POST /api/ziwei-skill/analyze 402 in 19ms
GET /api/user/credits 200 in 24ms
GET /api/user/credits 200 in 30ms
GET /api/user/credits 200 in 62ms
```

**关键**: 第一次 103s 请求触发 `thinking chars=0`（LLM 不输出 content）。第二次 19ms 立刻 402 (subscription_required，新账户 0 credit)。

### 8.2 prod bundle

```bash
curl -sL https://mingli.dev/ziwei-deep | grep -oE 'page-[a-f0-9]+\.js' | head -1
# 当前: page-b07b3780412d0bf5.js
# 期望: 新 hash (修后)
```

### 8.3 4 个 commit diff stat

```
src/lib/corpus/search.ts                                    +23 -8
src/lib/ziwei-skill/calculator/bazi-enrich/tables.ts        +1 -1
src/lib/ziwei-skill/calculator/yiqi-core/bazi.ts            +15 -2
src/app/api/ziwei-skill/analyze/route.ts                   +22 -3
```

---

## 9. 立即执行顺序 (Codex 必做)

### Step 1: 验证 Vercel 关联
```bash
# Codex 用浏览器或 Vercel API token
# 检查 mingli 项目的 Connected Git Repository
```

### Step 2: 修复 Vercel 关联 (如果不是 jmueth59)
```bash
# 改 Vercel → Settings → Git → jmueth59/mingli → main
# 或推到正确仓库
```

### Step 3: 触发 Redeploy
```bash
# Vercel → Deployments → d5435fb → Redeploy
# 或: 改 Vercel 后自动 rebuild
```

### Step 4: 验证修复生效
```bash
curl -sL https://mingli.dev/ziwei-deep | grep -oE 'page-[a-f0-9]+\.js' | head -1
# 期望: 新 hash (不是 b07b3780412d0bf5)

# 用户在 prod 跑 1980-10-23 早子时男盘 AI 解读
# 期望: 正常生成, 不再 "AI 未生成"
```

### Step 5: 验证流年十神+四化在 AI 输出中
```bash
# 用户在 prod 跑 1980-10-23 早子时男盘
# 检查输出: "2026 丙午 干=正印, 支=偏印, 四化={天同禄,天机权,文昌科,廉贞忌}" 是否出现
```

---

## 10. 时间紧迫度

| 任务 | 紧迫 | 工作量 |
|---|---|---|
| Vercel 部署修复 | **P0 (今天)** | 5-10 分钟 |
| 验证修复 | **P0 (今天)** | 5 分钟 |
| 应用 v1.1 prompt 改动 | P1 (本周) | 半天 |
| Phase 5 剩余 gap | P2 (本月) | 10+ 天 |
| 修 mianxue/夫妻宫 smoke case | P3 (待定) | 5 分钟 (用户侧) |

**今天必做**: Vercel 部署修复 + 验证。

---

## 11. Code 状态总览

- **工作区**: 干净 (已 commit 所有改动)
- **Untracked**: `.codex/audits/` (审计目录, 452KB)
- **stash**: 之前的 dev 脚本 (verify-searchskill-bucketing 等) — 不需要应用
- **dev server**: 跑着, 加载 d5435fb, 不需 kill

**Codex 启动指南**:
1. 读 `.codex/handoffs/2026-07-13-emergency-fixes.md` (本文) — 紧急情况
2. 读 `.codex/audits/.../12-codex-coding-handoff.md` — 长期规划
3. **立即**修 Vercel 部署 (Step 1-3)
4. 验证 (Step 4-5)
5. **报告给用户**: 修复是否生效

---

**最终状态**: READY_FOR_CODEX — 4 commit 已 push, 待 Vercel 部署生效。
