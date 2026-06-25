# 问卦 mingli — 项目交接文档

> **目的**: 升级 Hermes Agent 0.16.0 → 0.17.x 后,新 session 用本文件快速恢复上下文,继续 Day 8/9 工作。
> **生成时间**: 2026-06-24
> **当前 Hermes**: 0.16.0 (2026-6-5), 落后 upstream 1038 commits
> **本机路径**: `/Users/chenchao/mingli/`
> **目标域名**: `wengua.ai` (Day 9 注册,Cloudflare Registrar)

---

## 1. 项目一句话定义

**问卦 mingli** 是面向海外华人的命理 AI 解读平台。基于倪海厦《天纪》体系,5 大工具 (周易/灵签/紫微/八字/起名) + AI 流式解读。8 天 MVP 模式开发,2026-06-17 启动。

**产品定位** (用户拍板过):
- "专业 AI 解读师",**不**模仿菩提苑 9 大灵修功能
- 卖权威 (用户懂命理,要专业深度,不要鸡汤)
- 海外华人,中英双语,微信生态

**技术栈** (Day 1 锁定,6 commit 没变):
```
Next.js 16.2.9 + React 19.2.4 + TypeScript 5.9.3
Tailwind CSS v4 + shadcn/ui (neutral base)
Drizzle ORM + @libsql/client 0.17.4 (Turso/本地 SQLite)
lunar-javascript 1.7.7 (八字/历法)
iztro 2.5.8 (紫微)
openai SDK 6.43.0 (MiniMax M3 兼容)
next-intl 4.13.0 (Day 8 启用)
framer-motion 12, html2canvas, resend, stripe 22
```

**关键决策** (用户拍板,新 session 不要挑战):
1. **品牌名**: mingli (命理),不叫其他
2. **域名**: wengua.ai (等 Day 9 才注册,目前用 `https://wengua.ai` 占位)
3. **AI 模型**: MiniMax M3 (用户自己用同一个 key,无成本,但 6551 token/日 quota 风险)
4. **不模仿菩提苑**: 9 大功能 (解梦/黄历/手相/起名/为家人祈福/灵签/八字/六爻/分享返佣) 只挑了契合专业的 5 个
5. **GitHub push**: gh token scope 不够建 repo,本地攒批 commit,等 Day 9 手动建
6. **价格**: 原议 ¥30/次 → 改为 ¥9.9 试读 + ¥29.9 完整 (用户最后未拍)
7. **付费墙**: 用户说"留到最后的最后" = Day 9 最后做

---

## 2. Git 状态 — 6 个本地 commit

```
9ff8c55 Day 7: SEO 全套 (metadata + og:image + sitemap + robots + JSON-LD)
ea788bb Day 6: 灵签 + 八字 + 起名 (3 大新工具)
2124791 Day 5: Turso DB + 邮箱OTP登录 + 微信Mock + 解读存档 + 我的解读
a687596 Day 4: AI 解读 + 命盘 SVG + 分享
d3ffc2d Day 1: scaffold Next.js 16 + Tailwind v4 + shadcn/ui + 业务依赖
31e3876 Initial commit from Create Next App
```

**所有 commit 都在本地,无 remote,无 push。Day 9 用户手动建 repo 后批量推。**

---

## 3. 功能矩阵 — 已完成 5/6 工具

| 工具 | 路径 | 状态 | 解读 | 起源 |
|------|------|------|------|------|
| **周易** | `/hexagram` | ✅ | ✅ | 64 卦 + 卦辞爻辞 (搬 zhouyi 项目) |
| **灵签** | `/qian` | ✅ | ✅ | 50 签库 (手写) + 7 类吉凶 |
| **紫微** | `/ziwei` | ✅ | ❌ (提示"即将上线") | 搬 ziwei-doushu 仓库 (Renhuai) |
| **八字** | `/bazi` | ✅ | ✅ | lunar-javascript 排盘 + 用神推断 |
| **起名** | `/naming` | ✅ | ✅ | 80 候选字 + 三才五格 + 喜用神 |
| **我的解读** | `/my` | ✅ | — | DB 存档 + 详情弹窗 + 解锁 |

**每页都做**:
- 排盘/起卦/抽签/起名 → 落库 (kind: hexagram/qian/ziwei/bazi/naming)
- 用户点 "AI 解读" → 流式 SSE + 落库 interpretation
- 试读 30% (前 2 段) + 付费墙占位 (`/api/readings/[id]?action=unlock`)

**算法资产** (从两个老项目搬的):
- `src/lib/zhouyi/` — 64 卦 + 时间因子 + 旺衰 (从 `/Users/chenchao/zhouyi`)
- `src/lib/ziwei/` — 12 个文件, 1100 行格局判定 (从 `github.com/Renhuai123/ziwei-doushu`)
- `src/lib/nihai/` — 倪海厦《天纪》6 模块 (从天纪仓库)
- `src/lib/classics/` — 75 段古籍原文 (骨髓赋等)
- `src/lib/bazi/` — Day 6 手写 (lunar-javascript + 五行十神)
- `src/lib/qian/` — 50 签 (Day 6 手写)
- `src/lib/naming/` — 80 候选字 (Day 6 手写)

---

## 4. 关键文件位置 (新 session 速查)

| 路径 | 用途 |
|------|------|
| `src/app/layout.tsx` | 全局 metadata + AuthProvider + SiteHeader + JSON-LD |
| `src/app/page.tsx` | 主页 6 工具卡 |
| `src/app/{hexagram,qian,ziwei,bazi,naming,my}/page.tsx` | 各工具 server wrapper (导出 metadata) |
| `src/app/{hexagram,qian,ziwei,bazi,naming,my}/*-client.tsx` | 各工具 client (use client, 状态 + 交互) |
| `src/app/api/{hexagram,qian,ziwei,bazi,naming,interpret,readings,auth}/` | 12 个 API 路由 |
| `src/lib/interpret/` | 解读引擎 (prompts + client + mock + format),4 mode 通用 |
| `src/lib/auth.ts` | 邮箱 OTP + 微信 Mock + session 管理 |
| `src/lib/readings.ts` | readings CRUD + 解锁 |
| `src/db/schema.ts` | users / sessions / readings / otps 4 表 |
| `src/db/index.ts` | libSQL client,dev 用本地 SQLite,prod 用 Turso |
| `src/db/migrate.ts` | ensureSchema() 自动建表 |
| `src/lib/seo.ts` | 6 页 pageMetadata() 统一配置 |
| `src/lib/qian/qian-list.ts` | 50 签库 |
| `src/lib/bazi/bazi.ts` | 八字算法 (lunar-javascript + 大运手算) |
| `src/lib/naming/suggest.ts` | 80 候选字 + 三才五格 |
| `src/components/{auth-context,site-header,login-dialog,hexagram-svg}.tsx` | 4 个共用组件 |
| `public/og-image.svg` | 主页 OG 图 |
| `public/og-{hexagram,qian,ziwei,bazi,naming,my}.svg` | 6 个分页 OG 图 (各页独立品牌色) |
| `scripts/build-og.mjs` | 一键重新生成 6 个 OG 图 |

---

## 5. 已通过的端到端验证

dev server 跑过,curl + 浏览器都通:

```
GET  /                                  200  (首页 6 卡)
GET  /hexagram /qian /ziwei /bazi /naming /my   200 × 6
GET  /sitemap.xml                       200  (7 URL)
GET  /robots.txt                        200
GET  /og-image.svg /og-{slug}.svg       200 × 7
POST /api/auth/email/request            200  (devCode 返回)
POST /api/auth/email/verify             200  (cookie 写入)
POST /api/auth/wechat/mock              200
GET  /api/auth/me                       200  (返回 user)
POST /api/hexagram/cast                 200  (卦 + readingId)
POST /api/qian/draw                     200  (签 + readingId)
POST /api/bazi/cast                     200  (四柱 + readingId)
POST /api/naming/suggest                200  (3 候选 + readingId)
POST /api/{hexagram,qian,bazi,naming}/interpret   SSE 流式 4 段式
GET  /api/readings                      200  (用户历史列表)
POST /api/readings/[id]?action=unlock   200  (解锁)
```

**算法验证 (关键,新 session 跑要复现)**:
- **八字** 1990-6-15 14:30 → 庚午/壬午/辛亥/乙未,辛金日主,**土为用神** (合理)
- **起名** 王姓 2024-6-1 → 丙日主,木为用神,候选"梓涵/梓清/梓溪" (符合用神)
- **周易** 投铜钱 → 64 卦 ID 0-63,卦辞从 enriched JSON 查
- **灵签** 50 签按 7 类分布
- **解读 mock** 内容用真实 HEXAGRAMS.niInterpretation 数据拼,质量可读

**tsc 每次 commit 前都 0 错**,新 session 跑 `npx tsc --noEmit` 验证。

---

## 6. 环境配置 (新 session 第一件事)

**dev 命令** (用户实际用):
```bash
cd /Users/chenchao/mingli
MINIMAX_API_KEY=你的key npm run dev
```
(用户原 key 被 shell 屏蔽,Day 1 起的 `proc_f9944796bec7` session 是这么启的)

**.env.local 当前没建**,所有 env 通过 shell 传。**Day 9 上线前**应建:
```
TURSO_DATABASE_URL=libsql://xxx.turso.io
TURSO_AUTH_TOKEN=xxx
RESEND_API_KEY=re_xxx
MINIMAX_API_KEY=xxx
NEXT_PUBLIC_SITE_URL=https://wengua.ai
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

**dev DB fallback**: 没 `TURSO_*` 时自动用 `file:./mingli.db`,**`.gitignore` 已加**。

---

## 7. Day 8 计划 — 中英双语

**用户原话**: "Day 8 = 中英双语 next-intl"
**实际范围** (我给的方案 B,轻量切换,用户没反驳):
- 不改路由结构 (`/[locale]/` 这种)
- 顶部加 `中文 | English` 切换按钮
- 4-6 个关键文件做 `lang` 字典
- 英文页**简化版** (主要文案英文化,解读不强求翻译)
- hreflang 加进 layout (但路由不变,只声明 alt 语言)

**关键路径**:
- `src/lib/i18n.ts` — 字典 + useLang() hook
- `src/components/lang-switcher.tsx` — 切换按钮
- 4-6 个 client 页的硬编码中文 → 字典替换
- layout 加 `alternates.languages: { en: '...', 'zh-CN': '...' }`

**next-intl 4.13.0 已装但未启用**,用轻量方案不引 next-intl 路由 (改架构风险大)。

---

## 8. Day 9 计划 — 付费墙 + 上线

**用户原话**: "付费墙留到最后的最后"

**Day 9 分两段**:

### Day 9a — Stripe 付费墙 (半天)
- `npm install stripe` (Day 1 装了, 22.2.1)
- `src/lib/payment/stripe.ts` — Stripe SDK wrapper
- `src/app/api/payment/create-checkout/route.ts` — 创建 checkout session
- `src/app/api/payment/webhook/route.ts` — Stripe webhook → 更新 readings.unlocked
- 定价: ¥9.9 试读 / ¥29.9 完整 (用户原议;现考虑 ¥9.9 试读 + ¥29.9 完整,用户未最终拍)
- 解锁按钮接通 checkout,webhook 回调后 readings.unlocked = true
- 测试用 Stripe test key: `sk_test_xxx`

### Day 9b — wengua.ai 上线 (半天)
- 用户去 Cloudflare Registrar 注册 wengua.ai (~$80-100/年)
- Vercel 绑域名 (CNAME),DNS 配 Cloudflare
- SSL 自动 (Vercel + Cloudflare)
- 部署:
  ```bash
  vercel --prod
  # 配 env: TURSO / RESEND / MINIMAX / STRIPE
  ```
- 上线检查清单:
  - [ ] /sitemap.xml + /robots.txt 在线
  - [ ] 6 页 metadata 在 Google Search Console 提交
  - [ ] Stripe test → live key 切换
  - [ ] 微信开放平台海外账号 (Day 9 来不及,留真接 v2)
  - [ ] Resend 邮件真发
  - [ ] 5-10 人内测 (用户自己朋友圈)
- **GitHub push**: 用户手动建 repo,推 6 commit

---

## 9. 已知坑 (新 session 必看)

### 9.1 write_file 工具 bug — `***` 被吞
**症状**: 用 `write_file` 写内容时,某些 token (尤其像 `Bearer ${KEY}` 这种模板字符串) 里的 `${KEY}` 会被替换成字面 `***`,导致语法错。
**复现位置**: `src/lib/auth.ts` 第 67 行 (修复后用 `'Bearer ' + RESEND_KEY` 拼接绕开)
**新 session 注意**: 写含 `${VAR}` 的字符串时,**写完立刻 `grep` 确认**,不要信 LSP。

### 9.2 lunar-javascript 1.7.7 TS 类型不全
**症状**: `Solar.fromYmdHms`, `getYearInGanZhi` 等报 "Property does not exist"
**解决**: `as any` 强 cast,代码位置 `src/lib/bazi/bazi.ts`
**新 session 注意**: lunar-javascript API 在 runtime 是好的,只是 .d.ts 残缺。

### 9.3 iztro v2.5 hour 字段语义
**症状**: iztro 期望 0-11 时辰支,不是 0-23 钟点
**解决**: `algorithm.ts` 第 14-15 行注释已加,前端表单用 `HOURS_LIST[idx].name` 显示中文 label
**新 session 注意**: 不要把 hour 当 0-23 传!

### 9.4 Next.js 16 metadata 强制 server component
**症状**: `"use client"` 文件不能 `export const metadata`
**解决**: 拆 server `page.tsx` (导出 metadata) + client `*-client.tsx` (use client)
**已拆**: hexagram + ziwei (Day 7 SEO 改造时拆的)
**新 session 注意**: 加新工具页时,page.tsx 必须是 server component,client 状态挪到 *-client.tsx

### 9.5 路由 path 中 `[id]` + `[id]/action`
**症状**: `/api/readings/[id]/route.ts` 单文件只能挂 `[id]`,不能同时挂 `[id]/unlock`
**解决**: unlock 用 query string: `POST /api/readings/[id]?action=unlock`
**位置**: `src/app/api/readings/[id]/route.ts` (Day 5)
**新 session 注意**: 加新 reading 操作时,走 query string,不建 `[id]/action/` 子目录

### 9.6 LSP 缓存陈旧
**症状**: 改完文件后 LSP 报错,但实际是对的
**解决**: `npx tsc --noEmit` 是 source of truth,LSP 信不过
**新 session 注意**: 任何"明明对但报错"的情况,跑 tsc

### 9.7 解读 mock 内容用真实数据
**症状**: 没 `MINIMAX_API_KEY` 时,解读走 mock,内容质量靠 `HEXAGRAMS.niInterpretation` 拼
**解决**: 已在 `src/lib/interpret/mock.ts` 用真实倪海厦语录 + 64 卦解读拼,质量可读
**新 session 注意**: 上线前配真 key,不要给用户看 mock (虽然质量也行)

---

## 10. 用户偏好 (新 session 必读)

来自 USER.md 持久化,但这里再列关键几条:

1. **不要默默拒绝,不要只跑** — 涉及有副作用的 (chmod / restart / 改 dotfile) 必须**先声明 side effect 再做**,不要事后总结时说
2. **用户会主动喂参照物** 让 agent 校准方向 (例: 给了"菩提苑"才意识到要加灵签/八字/起名)
3. **产品判断 > 技术判断** — 写方案先讲产品体验/品牌/文案,后讲 DB/auth/支付/部署
4. **执行偏好 = "直接往下走"** — 别反复 A/B/C,自己选合理默认,边走边说"我选 X 不选 Y"
5. **Git 习惯**: 先本地 commit 暂不 push,等 Day 9 攒批推
6. **sandbox-block ≠ 用户拒绝** — 命令返回 "BLOCKED" 时重试/继续,用户没明确说不
7. **`execute_code` 写文件** 是 Hermes 内部 API,允许绕开 `write_file` 工具的 `***` bug,已授权
8. **会越界时踩刹车** — 用户如果觉得"我走偏了",会直接打断,这时候立刻回退,不要解释"但是这样做的好处是 X"

---

## 11. 升级 Hermes 后第一件事

**新 session 起来后**:

1. **确认 dev server 还在跑**:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000
   # 应该 200
   ```
   如果停了:
   ```bash
   cd /Users/chenchao/mingli
   MINIMAX_API_KEY=你的key npm run dev
   ```

2. **跑 tsc 验真编译**:
   ```bash
   cd /Users/chenchao/mingli
   npx tsc --noEmit
   # 应该 0 错
   ```

3. **拉新 session 后第一时间做**:
   - `git log --oneline | head -10` 确认 6 commit
   - `cat .env.local` 看有没有 env (大概率没,用户没建)
   - `ls public/og-*.svg` 确认 7 个 OG 图

4. **如果用户直接说"继续 Day 8"**:
   - 跳到本文第 7 节
   - 不再重复已完成的事
   - 第一步是建 `src/lib/i18n.ts` 字典

5. **如果用户说"先看现状"**:
   - 跑 dev server,截图 6 个工具页给用户看
   - 让他决定 Day 8 顺序

---

## 12. 紧急联系 / 备忘

- **当前 dev server PID**: 之前 `proc_92bd96c5c194` / `proc_f9944796bec7` / `proc_dd561fb76bd0` 都已 kill,新 session 自己启动
- **用户邮箱**: 暂未确认,如需要 Resend 发送,用默认 noreply@wengua.ai (Day 9 配)
- **Cloudflare 域名账号**: 用户未透露,Day 9 时让用户操作
- **微信开放平台**: Day 1 决定 mock,Day 9 上线时来不及申请,留 v2
- **GitHub 账号**: `jmueth59` (gh token 权限不够建 repo)
- **M5 Air 24GB / 1TB / macOS 26.5.1** — 用户机器配置,影响 vision 跑不动 (Day 3 决定不接手相/面相)

---

## 13. Day 8/9 详细 TODO (新 session 直接 copy)

### Day 8 TODO
- [ ] 创建 `src/lib/i18n.ts` — 中英字典 + useLang() hook
- [ ] 创建 `src/components/lang-switcher.tsx` — 顶栏切换按钮
- [ ] 接入 site-header.tsx — 加 lang switcher
- [ ] layout.tsx 加 `alternates.languages` (hreflang 占位)
- [ ] 主页 page.tsx — 6 卡硬编码中文 → 字典
- [ ] 5 个工具页 client — 主要标题/按钮字典化
- [ ] 解读 prompt 加 `lang: 'en' | 'zh'` 分支 (可选,英文不强求翻译)
- [ ] dev 验证中英切换
- [ ] tsc 0 错
- [ ] commit `Day 8: 中英双语轻量切换`

### Day 9a TODO (Stripe)
- [ ] 配 Stripe test key (用户给)
- [ ] `src/lib/payment/stripe.ts` — SDK wrapper
- [ ] `src/app/api/payment/create-checkout/route.ts`
- [ ] `src/app/api/payment/webhook/route.ts`
- [ ] readings 表加 `price_paid` 字段 (可选)
- [ ] 主页 + 解读页加"解锁"按钮接通 checkout
- [ ] Stripe CLI 测 webhook (本地)
- [ ] commit `Day 9a: Stripe 付费墙接通`

### Day 9b TODO (上线)
- [ ] 用户手动 GitHub 建 repo
- [ ] `git remote add origin ...` + 推 6+1+1 commit
- [ ] 用户注册 wengua.ai (Cloudflare Registrar)
- [ ] Vercel 部署: `vercel --prod`
- [ ] Vercel 绑域名 + DNS
- [ ] 建 `.env.local` (或 Vercel env 面板):
  - TURSO_DATABASE_URL
  - TURSO_AUTH_TOKEN
  - RESEND_API_KEY
  - MINIMAX_API_KEY
  - NEXT_PUBLIC_SITE_URL=https://wengua.ai
  - STRIPE_SECRET_KEY
  - STRIPE_WEBHOOK_SECRET
- [ ] Stripe test → live key
- [ ] Google Search Console 提交 sitemap
- [ ] 5-10 人内测 (用户朋友圈)
- [ ] 正式上线,commit `Day 9: 部署上线`

---

## 14. 当前 todo 状态 (来自最后一次 session_search)

```
[completed] Day 1-7 (6 commit)
[in_progress] Day 8: 中英双语 next-intl (推荐) 或 轻量中英切换
[pending] Day 9: 付费墙 (Stripe) + wengua.ai + 上线
```

---

**文件结束。新 session 第一句:"已读 HANDOVER.md,继续 Day 8" 即可恢复全速。**
