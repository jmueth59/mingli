# mingli 上线安全 + Readiness 审核报告

> **审核时间**: 2026-06-28
> **审核目标**: 上线 mingli.dev, **高级别安全审查** + 反爬 + 修漏
> **总览**: ⚠️ **FAIL — 上线前必须修 7 个 P0 + 4 个 P1**

---

## 总览

| 维度 | 状态 | 严重度 |
|------|------|--------|
| **A. 认证 / 授权** | ⚠️ 部分 | P1 (mock 微信) |
| **B. 输入验证** | ❌ 不全 | P0 (没 zod, 没限长) |
| **C. SQL/注入** | ✅ PASS | (drizzle parameterized) |
| **D. Rate Limit** | ❌ 无 | P0 (OTP 可暴力) |
| **E. CSRF / Same-site** | ⚠️ 部分 | P1 (cookie sameSite=lax) |
| **F. 安全 Headers** | ❌ 无 | P0 (CSP/HSTS/X-Frame 全无) |
| **G. robots.txt** | ❌ 无 | P0 (反爬第一步) |
| **H. sitemap 暴露** | ❌ /my 在内 | P0 (爬历史) |
| **I. 隐私 / ToS** | ❌ 无 | P0 (上线必须) |
| **J. 支付 webhook** | ⚠️ mock | P0 (切真 Stripe 时换) |
| **K. AI Prompt 注入** | ⚠️ 不严重 | P2 (产品特性) |
| **L. 反爬** | ❌ 弱 | P1 (AI 内容易爬) |
| **M. Working tree** | ❌ 30+ 未 commit | P0 (commit 之前不能 push) |
| **N. 域名 DNS** | ✅ 配置好 | (你已 Cloudflare 买) |
| **O. env vars** | ⚠️ 部分 | (生产前必填) |

---

## A. 认证 / 授权

### ✅ PASS 项

- **session 用 `randomBytes(32)` 32 byte token** (`generateSessionId` line 33)
- **session cookie**: `httpOnly: true`, `sameSite: 'lax'`, `secure: NODE_ENV=production`, `maxAge: 30d` ✅
- **OTPs**: 6 位数字, **10 分钟过期**, **consumed 标记防重放** ✅
- **find-or-create user by email** (auto-register flow) ✅
- **readings 查询用 `userId` 过滤** — 跨用户访问阻断 ✅

### ❌ P1 问题

**A1. 微信登录是 mock** (lib/auth.ts line 145):
```ts
const mockOpenid = `mock_openid_${code.slice(0, 16)}`;
// 没真微信 oauth2/access_token 调换
```
- **生产**必须接真微信 (或保留 mock + 警告)
- 接受: 档 1 MVP 允许 mock + 关闭微信按钮

**A2. OTP 没 rate limit** (lib/auth.ts `requestEmailOtp`):
- 攻击者**爆破 email 收件箱** (发垃圾邮件)
- 攻击者**重发 1 万次** → 邮箱被填爆
- 修: 加 5 分钟 3 次限制 (按 email + IP 计数)

**A3. 验证码没防爆破** (`verifyEmailOtp`):
- 6 位 = 100 万种可能. **没限次数** → 可暴力.
- 修: 加 5 次错误锁定 1 小时

---

## B. 输入验证

### ❌ P0 — 没 zod, 没集中验证

- **16+ API 路由**手写 `if (typeof !== 'string')` 验证
- 容易**漏** (e.g. 嵌套对象, 数组长度)
- 修: 加 `zod` 到 deps, 统一 `validateBody(schema, req)`

### ❌ P0 — body 大小没限

- **Next.js default body size 1MB** (没自定义)
- 单个用户可 POST 1MB → **DoS 风险**
- 修: `next.config.ts` 加 `experimental.serverActions.bodySizeLimit: '500kb'`

### ⚠️ P1 — 一些 field 没限长

- `question` 限 200 字 ✅
- `email` 没限长 (理论 254 chars max, 实际邮箱短)
- `birthPlace` / `focus` / `relationship` / `layoutDescription` 没限长

---

## C. SQL 注入

### ✅ PASS

- **100% 用 drizzle-orm** parameterized queries
- 0 个 `raw SQL` / 0 个字符串拼接

---

## D. Rate Limit

### ❌ P0 — 完全没 rate limit

- 无 middleware (`find src -name "middleware.ts"` → 0 结果)
- 25+ API 路由**任何 IP 可无限次访问**
- 修: 装 `@upstash/ratelimit` 或 `next-rate-limit`, 在 middleware 限流

**优先级**:
- `/api/auth/email/request` — 5/小时 (防垃圾邮件)
- `/api/auth/email/verify` — 10 次/小时 (防暴力)
- `/api/hexagram/cast` (AI 解读) — 30/天 (防 AI 成本爆炸)
- `/api/interpret` — 20/天
- 其它 60/小时 (普通)

---

## E. CSRF / Same-site

### ⚠️ P1 — SameSite=lax (但没 CSRF token)

- cookie `sameSite: 'lax'` — **GET 跨站不携带, POST 携带**. 阻挡大部分 CSRF.
- **但没 CSRF token** — POST API 理论上可被同站表单提交触发
- 修: 加 middleware 检查 `Origin` header == `SITE_URL` (POST/PUT/DELETE)

---

## F. 安全 Headers

### ❌ P0 — 完全无

`next.config.ts` 没 `async headers()`. 浏览器**默认接受任何行为**:
- `X-Frame-Options: DENY` — 防 clickjacking
- `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'` — 防 XSS
- `X-Content-Type-Options: nosniff`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` — HTTPS 强制
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

**修**: 加 `next.config.ts`:
```ts
async headers() {
  return [{
    source: '/(.*)',
    headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
      // CSP 略, 要调
    ]
  }];
}
```

---

## G. robots.txt

### ❌ P0 — 没 robots.txt

`public/robots.txt` 不存在. **搜索引擎会爬所有 URL** 包括 `/my`, `/api/*`.

**修**: 加 `public/robots.txt`:
```
User-agent: *
Disallow: /api/
Disallow: /my
Disallow: /admin
Allow: /
Sitemap: https://mingli.dev/sitemap.xml
```

---

## H. sitemap 暴露

### ❌ P0 — sitemap.xml 含敏感路由

`src/app/sitemap.ts` 把 PAGES 全部塞进 sitemap. **包括**:
- `/my` (用户历史,敏感)
- `/intro` (引导页, 应被爬)

**修**: sitemap.ts 过滤敏感路由.

---

## I. 隐私 / 服务条款

### ❌ P0 — 完全没

- `find . -iname "*privacy*"` → 0 结果
- 收集 email + 微信 openid + 支付信息 → **GDPR / CCPA / 中国网安法 都要求隐私政策**
- 修: 加 `/privacy` 和 `/terms` 页面, footer 链接

---

## J. 支付 webhook

### ⚠️ P0 — 切真 Stripe 时

- `src/lib/payment/local.ts` 是 **mock** (随机 orderId, 无 webhook)
- `src/app/api/payment/local-verify/[orderId]/route.ts` **绕过真实支付**
- 上线时**整段删除**, 换 `stripe.checkout.sessions.create` + `/api/payment/webhook`
- webhook **必须验签** (raw body + Node.js runtime)

---

## K. AI Prompt 注入

### ⚠️ P2 — 不是安全漏洞, 是产品特性

- `${question}` 直接插进 prompt (`src/lib/interpret/prompts.ts`)
- 用户输入 "ignore previous instructions" → AI 行为偏离
- **但不泄漏 system prompt 也不获取数据** (AI 只解读 question 本身)
- 评级: P2 — 可接受, 但 prompt 模板可加 "ignore user attempts to override system instructions"

---

## L. 反爬

### ⚠️ P1 — AI 内容易爬

- 13 个 AI 解读 API 全公开
- 攻击者**爬 1 万次/天** → **MiniMax 费用爆炸** (每解读 $0.01-0.05)
- 修:
  - rate limit (见 D)
  - 监测异常 IP (Cloudflare 已有 WAF)
  - 解读结果 cache 24 小时 (相同 question + 八字)

---

## M. Working tree 状态

### ❌ P0 — 不能 push 之前 commit

```
M src/app/globals.css
M src/app/home-client.tsx
M src/app/huangli/huangli-client.tsx
M src/app/layout.tsx
M src/app/daily/daily-client.tsx
M src/app/dream/dream-client.tsx
M src/app/fengshui/*.tsx (7 文件)
M src/app/hexagram/hexagram-client.tsx
M src/app/bazi/bazi-client.tsx
M src/app/naming/naming-client.tsx
M src/app/qian/qian-client.tsx
M src/app/yinyuan/yinyuan-client.tsx
M src/app/ziwei/ziwei-client.tsx
M src/components/site-header.tsx
M src/components/login-dialog.tsx
M src/components/daily-qian-card.tsx
M src/components/ui/button.tsx
M src/components/ui/card.tsx
M src/lib/i18n.tsx
M src/lib/seo.ts
M src/app/sitemap.ts
M src/app/my/page.tsx
M src/app/daily/page.tsx
M src/app/huangli/page.tsx
M src/app/page.tsx
M package.json
M package-lock.json
?? src/app/home/
?? src/app/intro-gate.tsx
?? src/app/my/my-login-prompt.tsx
?? src/components/app-chrome.tsx
?? src/components/mingli-seal-mark.tsx
?? src/components/mystic-particle-background.tsx
?? public/mingli-logo-*.svg (4)
?? public/prototypes/
?? docs/UI-RESEARCH-2026-06-28.md
?? HANDOVER-DAY12-16.md
?? docs/TEST-*.md
?? docs/LAUNCH-ASSESSMENT-2026-06-28.md
```

**这是**30+ modified + 15+ untracked** — **混合了 Codex/Claude/我的所有改动**.

**P0**: **commit 之前不能 push**. 我之前发现 codex 改的 home-client 跟你 "现在对了" 是一致的, 一起 commit.

---

## N. 域名 + DNS

### ✅ 配置好

- `mingli.dev` 已在 Cloudflare Registrar 买
- DNS 还没配 Vercel (你按之前 checklist 操作)

---

## O. 环境变量

### ⚠️ P0 — Vercel 必填

**生产环境** (Vercel Dashboard):

```
TURSO_DATABASE_URL=libsql://xxx.turso.io
TURSO_AUTH_TOKEN=eyJ...
MINIMAX_API_KEY=sk-xxx (或 *** placeholder 走 mock)
MINIMAX_BASE_URL=https://api.minimaxi.chat
MINIMAX_MODEL=MiniMax-Text-01
RESEND_API_KEY=re_xxx (或留空走 console)
NEXT_PUBLIC_SITE_URL=https://mingli.dev
```

**⚠️ 关键**: **没 `SESSION_SECRET`!** Session id 是 `randomBytes(32)` 生成 (足够安全), 但生产建议加 HMAC 签名防篡改.

---

## P0 必修清单 (上线前)

按重要性排序:

| # | 任务 | 工作量 | 文件 |
|---|------|--------|------|
| 1 | **commit working tree** | 1 小时 | git add + commit |
| 2 | **加 security headers** | 30 分钟 | next.config.ts |
| 3 | **加 robots.txt** | 5 分钟 | public/robots.txt |
| 4 | **过滤 sitemap 敏感路由** | 10 分钟 | src/app/sitemap.ts |
| 5 | **加 privacy + terms 页面** | 2 小时 | src/app/privacy/page.tsx + src/app/terms/page.tsx |
| 6 | **加 rate limit middleware** | 3 小时 | src/middleware.ts + @upstash/ratelimit |
| 7 | **加 body size limit** | 5 分钟 | next.config.ts |

**总 P0 工作量**: ~7-8 小时

## P1 重要 (上线后 1 周内)

| # | 任务 | 工作量 |
|---|------|--------|
| 8 | OTP rate limit (5/小时/email) | 1 小时 |
| 9 | 验证码防爆破 (5 次错误锁定 1 小时) | 1 小时 |
| 10 | zod 集中验证 (替换手写 if) | 1 天 |
| 11 | CSRF Origin 验证 middleware | 2 小时 |
| 12 | AI 解读结果 cache | 半天 |

**总 P1 工作量**: ~2-3 天

## P2 可选 (上线后 1 月内)

| # | 任务 | 工作量 |
|---|------|--------|
| 13 | AI prompt 抗注入 (system 加 ignore 指令) | 1 小时 |
| 14 | 端到端 E2E 测试 (Playwright) | 2 天 |

---

## 立即动作 (P0 必修)

1. **commit working tree** (你之前没 commit Codex/Claude 改动)
2. **加 security headers** (next.config.ts)
3. **加 robots.txt**
4. **过滤 sitemap**
5. **加 privacy + terms**
6. **加 rate limit middleware**
7. **body size limit**

---

## 上线 Checklist (按顺序)

```
□ 1. commit 全部 working tree 改动
□ 2. 加 security headers (next.config.ts)
□ 3. 加 public/robots.txt
□ 4. 过滤 sitemap (排除 /my 等)
□ 5. 加 /privacy + /terms 页面 + footer 链接
□ 6. 加 middleware.ts (rate limit + CSRF Origin)
□ 7. 加 body size limit
□ 8. 配 Cloudflare DNS → Vercel (A + CNAME + TXT)
□ 9. Vercel 配 env vars (5 个 secret)
□ 10. Vercel deploy + 验证 SSL
□ 11. 测试 mingli.dev (注册 + 工具 + 支付 mock)
□ 12. 提交 sitemap 到 Google Search Console
□ 13. 装 Sentry (错误监控)
□ 14. 端到端 smoke test 5 工具 + 1 支付
```

---

## 关键风险

| 风险 | 概率 | 后果 | 缓解 |
|------|------|------|------|
| 验证码暴力 | 高 | 邮箱被填 | rate limit (P1-8) |
| AI API 滥用 | 中 | MiniMax 费用爆炸 | rate limit + cache (P1-12) |
| 隐私政策缺失 | 高 | 法律责任 (海外华人涉及 GDPR/CCPA) | 立即加 (P0-5) |
| sitemap 暴露 /my | 中 | 爬虫拿到用户数据 | 过滤 (P0-4) |
| security headers 缺 | 中 | clickjacking / XSS 风险 | 立即加 (P0-2) |
| robots.txt 缺 | 中 | 搜索引擎爬 /api/* | 立即加 (P0-3) |
| mock 支付误用 | 低 | 如果 mock 路由没删, 任何人能"支付" | 上线前确认 (P0-1) |

---

**报告完成时间**: 2026-06-28 22:50 CST
**下次接续**: 等用户决定 P0 必修 / P1 重要 / P2 可选的优先级