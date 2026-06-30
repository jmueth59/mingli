# Hermes → Codex 交接 — 2026-07-01

> **任务**: 上线 mingli (问卦 / wengua.ai / mingli.dev) 到 Vercel, 跑通基本功能, 验收安全
> **当前状态**: 进展顺利, **Vercel 部署卡住** — 需要 Codex 接手诊断
> **代码状态**: 30 commit 在 main, working tree clean, build/lint/tsc 全过

---

## 1. 项目背景

mingli 是 Next.js 16 + React 19 + Turso (libSQL) + MiniMax AI 命理解读平台, **11 工具 + 5 风水 tab + 引导页**。海外华人 + 中英双语 + AI 解读。

**当前 URL**: `https://mingli-8lecg26y9-svenshop.vercel.app` (Vercel CLI deploy, Ready 1m)
**生产域名**: `mingli.dev` (Cloudflare 已买, DNS 没配)

**核心 commit 链** (main, 30 个, clean):
```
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
- next.config.ts 顺序问题: `/:path*` 在前会覆盖 `/prototypes/:path*`
- 把 `/prototypes/*` 提到前面
- 顺序敏感, 这是 Next.js headers() 规则

---

## 4. 当前卡住的问题 (你接手)

### 4.1 Vercel 部署卡 UNKNOWN

**症状**:
- `vercel --yes --prod` 后, deployment status = `UNKNOWN` 一直不变
- Build `[0ms]` — **build 完全没启动**
- 4 次新 deploy 全部卡住

**已尝试**:
- ❌ `vercel deploy --prod --yes` (前 4 次都卡)
- ❌ 用户删 Vercel project + 重新 import (Vercel CLI link)
- ❌ 新 project + 重新 deploy (1 次 ready `mingli-8lecg26y9`, 后续卡)

**目前 Ready**:
- `https://mingli-8lecg26y9-svenshop.vercel.app` (e5d2e51, 旧 fix)
- `https://mingli-svenshop.vercel.app` (alias)
- `https://mingli-murex.vercel.app` (alias)

### 4.2 iframe fix 仍未上线

- `b4eb375` (顺序 fix) 还没部署成功
- 当前 ready URL (e5d2e51) 的 `/prototypes/*` 仍返 DENY
- 用户浏览器看到 iframe 破损 (虽然 fix 已 commit)

### 4.3 Svenshop team SSO 302

- 任何 URL curl 都返 302 → `vercel.com/sso-api`
- 用户浏览器登录态可以看
- SSO 是 team level, 在 Svenshop team → Security & Privacy
- ⚠️ **当前未确认是否真启用了 SAML SSO** (用户 + 我都没找到明确开关)

### 4.4 DNS 问题

- 用户电脑本地 DNS 污染 (`vercel.app` 解析到错误 IP)
- 用户改 Wi-Fi DNS → 1.1.1.1 + 1.0.0.1
- `sudo dscacheutil -flushcache`
- 部分解决 — 浏览器可访问 Vercel, 但偶有 fail

### 4.5 GitHub reset 问题

- 每次 `git push` 之后, Vercel 立即把 origin/main reset 到 `f165a6f` (旧 ghost commit)
- `git push --force` 仍被 reset
- 真正根因未明 (Vercel GitHub integration / 旧 fork sync / hook)

### 4.6 Vercel CLI fetch failed

- `vercel whoami / teams / project ls` 走 HTTPS_PROXY (clash 7897) 失败
- 需 `unset HTTPS_PROXY HTTP_PROXY ALL_PROXY NO_PROXY` 才 work
- 现在 CLI 仍 work, 5 个新 deploy 卡 UNKNOWN

---

## 5. 你接手步骤建议

### 优先级 P0

**A. 解决 Vercel deploy 卡 UNKNOWN** (阻止一切进展)
- Web 端看 Vercel project → Deployments → 选 UNKNOWN deploy → 看 build log
- 或 Vercel plan 限制 (Hobby tier 部署频率)
- 或 Vercel system 问题 (等几小时)

**B. iframe fix 真正上线** (commit b4eb375)
- 修好 A 后再 deploy
- 验证 `/prototypes/*` header 是 `X-Frame-Options: SAMEORIGIN`

**C. 配 Cloudflare DNS → mingli.dev** (生产域名)
- Cloudflare 加 A + CNAME + Vercel TXT 验证
- 见 `docs/DEPLOY-2026-06-28.md` 完整步骤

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

⚠️ **顺序敏感** — `/prototypes/*` rule 必须在 `/:path*` 前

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
  ✅ 30 commit clean
  ✅ working tree clean
  ✅ tsc 0 / lint 0 / build ✓
  ✅ 5 安全 / 文档 commit (901c558 / 36a614b / b2361db / b3946be / e5d2e51 / b4eb375)

Vercel:
  ⚠️  project 重建 1 次 (用户删过)
  ⚠️  1 个 ready deploy (e5d2e51, 旧 fix)
  ⚠️  4 个新 deploy 卡 UNKNOWN
  ⚠️  Svenshop team SSO 302 拦截
  ❌  /prototypes/* iframe fix 没上线 (DENY 仍存在)
  ❌  mingli.dev 没配 DNS (生产域名)

测试:
  ✅  curl /api/huangli 200
  ✅  /api/ziwei/cast 200 (Turso 通了)
  ✅  /api/auth/me 401 (no session)
  ✅  rate limit 429 (5 次错误验证码)
  ✅  security headers 6/6
  ✅  /robots.txt 200
  ✅  /privacy / /terms 200
  ❌  浏览器访问 iframe 破损 (fix 没上线)

User:
  - 已经过 Vercel 部署 / DNS / commit / push / token paste
  - 电脑 DNS 改 1.1.1.1
  - Vercel CLI 登录 (jmueth59-9650)
  - GitHub PAT (ghp_xQ...s3Ai) ⚠️ chat 历史里, 建议立即 revoke
  - ⚠️  没动 Vercel 真实操作 (web 端)
```

---

## 9. 你 (Codex) 优先级建议

1. **先看 Vercel web 端** (project → Deployments → 卡 deploy → build log)
2. **如 build log 显示队列问题**: 等 / 升级 Vercel Pro
3. **如 build log 显示实际错误**: 修代码 + redeploy
4. **iframe fix 上线后**: 浏览器 hard refresh 验
5. **配 mingli.dev DNS**: 切到生产域名
6. **P1 P2 任务**: Sentry / 真支付 / 监控

---

## 10. 安全提醒

⚠️ **GitHub PAT 在 chat 历史** (ghp_xQ...s3Ai, jmueth59 scope)
- 立即去 https://github.com/settings/tokens 撤销
- 创新 token 7 天 reissue
- **不要 paste 到 chat 永久保存**

⚠️ **Vercel CLI 已 login (jmueth59-9650)** — 你用 `vercel` 即可操作

⚠️ **Svenshop team SSO** — 可能影响所有 deploy (你查清后告诉用户)
