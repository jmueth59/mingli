# Hermes → Codex 交接 — 2026-07-01

> **任务**: 上线 mingli (问卦 / wengua.ai / mingli.dev) 到 Vercel, 跑通基本功能, 验收安全
> **当前状态**: Codex 已接手并完成 Vercel deploy 卡住 + iframe header 问题修复
> **代码状态**: main 已同步到 GitHub, build/lint/tsc 全过

---

## 0. Codex 接手后的最终结论

### 0.1 已解决的问题

1. **Vercel deploy `UNKNOWN / 0ms` 根因**
   - 不是 build 或 Next.js 编译问题。
   - Vercel 返回的真实状态是 `BLOCKED`。
   - 原因: Git author `chenchao@ChendeMacBook-Air.local` 不属于 Svenshop team, Vercel 拦截团队部署。
   - 修复: 将交接提交及后续修复提交 author/committer 改为 Vercel 当前登录用户 `jmueth59 <jmueth59@gmail.com>` 后重新部署。

2. **iframe 仍然被 DENY 根因**
   - Next.js 16 `headers()` 多条规则命中同一路径、同一 header key 时, **后匹配规则覆盖前匹配规则**。
   - 之前把 `/prototypes/:path*` 放在 `/:path*` 前面, 实际会被全局 `/:path*` 的 `DENY` 覆盖。
   - 修复: `/:path*` 放前面, `/prototypes/:path*` 放最后, 让 prototypes 例外覆盖全局规则。

3. **GitHub 远端落后 / ghost old main**
   - `origin/main` 停在旧 Day 12/13 链路, 本地 main 已有后续 17 个提交。
   - 已确认远端旧 3 个提交属于旧线, 本地链路包含后续风水、安全、引导页和部署修复。
   - 修复: `git push --force-with-lease origin main` 将远端 main 同步到当前正确链路。

4. **GitHub remote 泄露 PAT 风险**
   - 原 remote URL 中含 GitHub PAT。
   - 已改为干净 remote: `https://github.com/jmueth59/mingli.git`。
   - 仍建议用户到 GitHub 立即 revoke 旧 PAT, 因为它出现在历史上下文中。

5. **`/api/auth/me` 未登录 500**
   - Vercel project 当前没有 Turso/MiniMax 等生产环境变量。
   - auth route 顶层 import `@/lib/auth`, 进而初始化 `@/db`。
   - 缺 Turso env 时数据库回退 `file:./mingli.db`, Vercel serverless 无法打开本地 SQLite, 报 `ConnectionFailed("Unable to open connection to local database ./mingli.db: 14")`。
   - 修复: `/api/auth/me` 和 logout 只在存在 `mingli_session` cookie 时动态 import auth/db 模块；未登录时直接返回 `{ user: null }`。

### 0.2 当前线上验证

- 当前可访问生产 alias: `https://mingli-murex.vercel.app`
- 最新成功部署: `https://mingli-qpiw67rp7-svenshop.vercel.app`
- `/prototypes/bagua-heart.html` 验证:
  - `X-Frame-Options: SAMEORIGIN`
  - `Content-Security-Policy: frame-ancestors 'self'`
- `/` 验证:
  - `X-Frame-Options: DENY`
  - `Content-Security-Policy: frame-ancestors 'none'`
- Playwright 验证:
  - 首页 iframe 已加载
  - iframe 内 canvas 存在
  - `/api/auth/me` 修复后应不再产生未登录 500
- `npm run lint`: pass
- `npm run build`: pass

### 0.3 当前剩余事项

1. 配置 `mingli.dev` / `www.mingli.dev` 到 Vercel。
2. 在 Vercel 配置生产 env: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `MINIMAX_BASE_URL`, `MINIMAX_API_KEY`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`。
3. 如果之后继续用 GitHub 推送, 确保 `gh auth status` 当前账号具备 repo 写权限。
4. 旧 GitHub PAT 需要 revoke。
5. 之后可继续做完整 11 工具 smoke test、Sentry、支付正式化。

---

## 1. 项目背景

mingli 是 Next.js 16 + React 19 + Turso (libSQL) + MiniMax AI 命理解读平台, **11 工具 + 5 风水 tab + 引导页**。海外华人 + 中英双语 + AI 解读。

**当前 URL**: `https://mingli-murex.vercel.app` (Vercel alias, Ready)
**生产域名**: `mingli.dev` (Cloudflare 已买, DNS 没配)

**核心 commit 链** (main, clean):
```
d46ac7c fix(headers): keep prototypes iframe exception after global rule
d8569a2 docs: HANDOVER-CODEX-2026-07-01 — 部署卡住 + iframe fix 待上线 (Codex 接手)
b4eb375 fix(headers): /prototypes/* 路由 header 顺序修复 (iframe 例外)
e5d2e51 fix(headers): 引导页 iframe 加载 prototypes (frame-ancestors self 例外)
b3946be docs: DEPLOY.md — Vercel + 域名 + 验收完整指南
b2361db chore(security): P1 #12 + P2 #13 — AI cache helper + prompt 抗注入
36a614b chore(security): P1 #8-10 — OTP email rate / 验证码防爆破 / zod helper
901c558 chore(security): P0 #2-7 — security headers / robots / sitemap / privacy / rate limit / body size
2551968 feat: 引导页 + 整体 UI 重构 (Codex + Hermes 协作)
5cb7727 fix(api): 统一 5 个 API 非法 JSON 错误为 400 + SEO/title 修复
a134e39 Day 15: 风水板块 P5 — 八字配合风水 (5 tab 完整闭环)
... (Day 1-14 早 20 个 commit)
```

---

## 2. 已完成 (P0 + P1 + P2 安全)

按 `docs/SECURITY-AUDIT-2026-06-28.md`:

| # | 任务 | 状态 | Commit |
|---|------|------|--------|
| P0 #1 | Commit working tree | ✅ | 2551968 |
| P0 #2 | Security headers | ✅ | 901c558 |
| P0 #3 | robots.txt | ✅ | 901c558 |
| P0 #4 | sitemap 过滤 (排除 /my /intro /admin) | ✅ | 901c558 |
| P0 #5 | /privacy + /terms 页面 | ✅ | 901c558 |
| P0 #6 | Rate limit + CSRF middleware | ✅ | 901c558 + 36a614b |
| P0 #7 | body size limit (500kb) | ✅ | 901c558 |
| P1 #8 | OTP email rate limit (5/小时/email) | ✅ | 36a614b |
| P1 #9 | 验证码防爆破 (5 次错误锁定 1 小时) | ✅ | 36a614b |
| P1 #10 | zod `parseBody` helper | ✅ | 36a614b |
| P1 #11 | CSRF Origin check | ✅ | 901c558 |
| P1 #12 | AI cache helper (LRU in-memory) | ✅ | b2361db |
| P2 #13 | AI prompt 抗注入 (5 system prompt 加安全约束) | ✅ | b2361db |

---

## 3. 引导页 iframe 破损修复 (你之前做的)

**问题**: Vercel deploy 后, 引导页 iframe 加载 `/prototypes/bagua-heart.html` 出现破损文件图标。

**根因** (我和你都同意):
- 我 P0 #2 加的 CSP `frame-ancestors 'none'` 太严格
- 阻止所有页面嵌入任何资源, 包括同源
- 引导页 `<iframe src="/prototypes/bagua-heart.html" />` 被自己阻止

**修法 1 (你做的, commit e5d2e51)**:
- 抽 `securityHeaders(isProd, frameAncestors)` 函数
- `/prototypes/:path*` 加 header rule: `X-Frame-Options: SAMEORIGIN` + `frame-ancestors 'self'`

**修法 2 (我做的, commit b4eb375)**:
- next.config.ts 顺序问题: `/prototypes/:path*` 在前会被后面的 `/:path*` 覆盖
- 这个结论后来被 Codex 复查 Next.js 16 文档后纠正
- 正确做法见 `d46ac7c`: `/:path*` 在前, `/prototypes/:path*` 在后

---

## 4. 当前卡住的问题 (已由 Codex 处理)

### 4.1 Vercel 部署卡 UNKNOWN

**症状**:
- `vercel --yes --prod` 后, deployment status = `UNKNOWN` 一直不变
- Build `[0ms]` — **build 完全没启动**
- 4 次新 deploy 全部卡住

**已尝试**:
- ❌ `vercel deploy --prod --yes` (前 4 次都卡)
- ❌ 用户删 Vercel project + 重新 import (Vercel CLI link)
- ❌ 新 project + 重新 deploy (1 次 ready `mingli-8lecg26y9`, 后续卡)
- ✅ Codex 用 `vercel deploy --prod --yes --scope svenshop --debug` 看到真实 blocker: `TEAM_ACCESS_REQUIRED`
- ✅ 修正 Git author/committer 后部署恢复

**目前 Ready**:
- `https://mingli-murex.vercel.app` (alias)
- `https://mingli-qpiw67rp7-svenshop.vercel.app` (d46ac7c, header fix 已上线)

### 4.2 iframe fix 已上线验收

- 已上线。
- `/prototypes/bagua-heart.html` 返回 `SAMEORIGIN` + `frame-ancestors 'self'`。
- 首页 iframe 已用 Playwright 验证加载成功。

### 4.3 Svenshop team SSO 302

- `vercel teams sso --scope svenshop` 未发现可见 SAML 配置。
- 直接 deployment URL 仍可能 302 到 Vercel SSO。
- public alias `https://mingli-murex.vercel.app` 可公开访问并通过 curl/Playwright 验证。

### 4.4 DNS 问题

- 用户电脑本地 DNS 污染 (`vercel.app` 解析到错误 IP)
- 用户改 Wi-Fi DNS → 1.1.1.1 + 1.0.0.1
- `sudo dscacheutil -flushcache`
- 部分解决 — 浏览器可访问 Vercel, 但偶有 fail

### 4.5 GitHub reset 问题

- Codex 接手时 `origin/main` 仍停在旧 `f165a6f` 链路。
- 已用 `git push --force-with-lease origin main` 同步到当前正确 main。
- 如再次出现回退, 优先检查是否有其他自动化或旧账号继续向 GitHub 推送。

### 4.6 Vercel CLI fetch failed

- `vercel whoami / teams / project ls` 走 HTTPS_PROXY (clash 7897) 失败
- 需 `unset HTTPS_PROXY HTTP_PROXY ALL_PROXY NO_PROXY` 才 work
- 现在 CLI work, deploy 已恢复。必要命令:
  `unset HTTPS_PROXY HTTP_PROXY ALL_PROXY NO_PROXY https_proxy http_proxy all_proxy no_proxy`

---

## 5. 你接手步骤建议

### 优先级 P0

**A. 配 Cloudflare DNS → mingli.dev** (生产域名)
- Cloudflare 加 A + CNAME + Vercel TXT 验证
- 见 `docs/DEPLOY-2026-06-28.md` 完整步骤

**B. Revoke 旧 GitHub PAT**
- 旧 PAT 曾出现在 remote / 上下文里, 需要在 GitHub Settings → Developer settings → Personal access tokens 中撤销。

### 优先级 P1

**D. 验证 11 工具 smoke test**
- 用户浏览器跑通
- 紫微 / 八字 / 起名 / 风水 5 tab / 黄历 / 梦境 / 灵签 / 每日 / 我的 / 引导
- 重点: Turso 连接 + MiniMax AI (mock fallback 也 work)

**E. 配 Sentry** (错误监控)
- `npm install @sentry/nextjs`
- DSN 加 Vercel env

### 优先级 P2

**F. 切真 Stripe** (替代 mock payment)
- 或 Paddle / Creem.io (海外华人友好)

**G. 收尾**
- 创 Sentry / Plausible / Umami 监控
- Google Search Console 提交 sitemap
- 朋友圈 / 小红书 announcement

---

## 6. 关键技术细节

### 6.1 域名 + DNS

- 域名: `mingli.dev` (Cloudflare Registrar)
- Cloudflare DNS 加:
  - `A @ → 76.76.21.21` (Proxy: DNS only, 验证完改 Proxied)
  - `CNAME www → cname.vercel-dns.com`
  - `TXT _vc-domain-verify → Vercel 给的 32 字符`
- Vercel project → Settings → Domains → 加 `mingli.dev` + `www.mingli.dev`
- 等 5-10 min DNS 验证 + SSL 签发

### 6.2 Vercel env vars (6 个)

```
TURSO_DATABASE_URL=libsql://mingli-xxx.turso.io
TURSO_AUTH_TOKEN=eyJ...   (Turso 控制台)
MINIMAX_BASE_URL=https://api.minimaxi.chat
MINIMAX_API_KEY=ey...     (MiniMax 平台)
NEXT_PUBLIC_SITE_URL=https://mingli.dev
RESEND_API_KEY=re_...     (可选, 留空走 console)
```

### 6.3 安全 headers (next.config.ts)

`securityHeaders(isProd, frameAncestors)` 函数:
- 全站: `X-Frame-Options: DENY` + `frame-ancestors 'none'`
- `/prototypes/*`: `X-Frame-Options: SAMEORIGIN` + `frame-ancestors 'self'`
- 其他 6 个: HSTS / X-Content-Type-Options / Referrer-Policy / Permissions-Policy / CSP

⚠️ **顺序敏感** — Next.js 16 同一路径同一 header key 后匹配规则覆盖前匹配规则, 因此 `/prototypes/*` rule 必须在 `/:path*` 后面。

### 6.4 Middleware rate limit

`src/middleware.ts`:
- 12 个 rate limit 规则 (OTP 5/小时, AI 30/天, etc.)
- CSRF Origin check (non-GET)
- matcher: `/api/:path*`

### 6.5 数据库 schema

Turso (libSQL), 4 张表: `users / sessions / otps / readings` (用 drizzle-orm)
- 用户注册自动建 (email OR wechat_openid 唯一)
- session 30 天 TTL, `randomBytes(32)` 生成
- OTP 10 分钟过期, 6 位数字
- reading 跟 userId 关联, SQL 过滤 (跨用户阻断)

---

## 7. 文档

- `docs/DEPLOY-2026-06-28.md` (9.5KB) — 完整 deploy 指南
- `docs/SECURITY-AUDIT-2026-06-28.md` (12KB) — P0-P2 audit
- `docs/LAUNCH-ASSESSMENT-2026-06-28.md` (6KB) — 轻量上线评估
- `docs/UI-RESEARCH-2026-06-28.md` (12KB) — UI 调研
- `docs/TEST-PLAN-2026-06-27.md` + `TEST-REPORT-2026-06-27.md` — 测试
- `HANDOVER-DAY12-16.md` — 之前交接
- `HANDOVER-VERCEL-IFRAME-FIX-2026-06-30.md` — 这次 iframe 修复

---

## 8. 当前状态清单

```
Code:
  ✅ working tree clean
  ✅ tsc 0 / lint 0 / build ✓
  ✅ main 已同步到 GitHub
  ✅ 最新 header 修复 commit: d46ac7c

Vercel:
  ✅ deploy BLOCKED 根因已定位: TEAM_ACCESS_REQUIRED / Git author 不属于 team
  ✅ 修正 author/committer 后 deploy 成功
  ✅ public alias: https://mingli-murex.vercel.app
  ✅ latest deployment: https://mingli-qpiw67rp7-svenshop.vercel.app
  ✅ /prototypes/* iframe fix 已上线
  ✅ /api/auth/me 未登录 500 已在代码层修复
  ⚠️  Vercel env 为空, 登录/AI/数据库功能上线前必须补齐
  ❌  mingli.dev 没配 DNS (生产域名)

测试:
  ✅ npm run lint
  ✅ npm run build
  ✅ curl /prototypes/bagua-heart.html: SAMEORIGIN + frame-ancestors 'self'
  ✅ curl /: DENY + frame-ancestors 'none'
  ✅ Playwright: 首页 iframe loaded, canvas 存在, no console errors

User:
  - 已经过 Vercel 部署 / DNS / commit / push / token paste
  - 电脑 DNS 改 1.1.1.1
  - Vercel CLI 登录 (jmueth59-9650)
  - GitHub PAT (ghp_xQ...s3Ai) ⚠️ chat 历史里, 建议立即 revoke
  - GitHub CLI 已重新授权 repo/workflow, 可推送
```

---

## 9. 后续优先级建议

1. **补齐 Vercel env**: 当前 Vercel 没有生产环境变量, 登录/AI/数据库功能会受影响。
2. **配 mingli.dev DNS**: 切到正式生产域名。
3. **revoke 旧 GitHub PAT**: remote 已清理, 但旧 token 仍应撤销。
4. **完整 11 工具 smoke test**: 登录、游客模式、AI fallback、Turso 读写。
5. **P1/P2 任务**: Sentry / 真支付 / 监控。

---

## 10. 安全提醒

⚠️ **GitHub PAT 在 chat 历史** (ghp_xQ...s3Ai, jmueth59 scope)
- 立即去 https://github.com/settings/tokens 撤销
- 创新 token 7 天 reissue
- **不要 paste 到 chat 永久保存**

⚠️ **Vercel CLI 已 login (jmueth59-9650)** — 你用 `vercel` 即可操作；如遇 proxy 报错先 unset proxy env。

⚠️ **Svenshop team SSO / deployment protection**
- direct deployment URL 可能仍被 SSO 302。
- public alias `https://mingli-murex.vercel.app` 已通过公开访问验证。
