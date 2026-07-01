# Hermes → Codex 交接 — 2026-07-01 (注册流程调试)

> **任务**: 调通 mingli (问卦) 各种登录流程
> **当前状态**: 5 个 env 已配 (Turso + MiniMax), 路由 fix 已上线, **但实际登录仍 500** (待调试)
> **下一阶段**: 逐个调试 5 条登录路径 (邮箱 / Google / Apple / 微信 / 游客)

---

## 0. 已完成 (上下文)

### 0.1 已上线的 commit 链 (32 commit, clean)

```
86f3c54 fix(auth): 3 auth route dynamic import    ← 我刚加 (Codex 已部署 86f3c54 之上的 build)
6c96aa3 fix(auth): avoid database init for anonymous session check  (Codex 修 me)
c8c5ac7 docs: update Codex Vercel deploy handoff resolution
d46ac7c fix(headers): keep prototypes iframe exception after global rule
d8569a2 docs: HANDOVER-CODEX-2026-07-01
b4eb375 fix(headers): /prototypes/* 路由 header 顺序
e5d2e51 fix(headers): 引导页 iframe 加载 prototypes
b3946be docs: DEPLOY.md
b2361db chore(security): P1 #12 + P2 #13
36a614b chore(security): P1 #8-10
901c558 chore(security): P0 #2-7
2551968 feat: 引导页 + 整体 UI 重构
... (Day 1-15 commits)
```

### 0.2 Vercel 状态

- 当前 ready URL: `https://mingli-gsf8w5p8i-svenshop.vercel.app` (最新 deploy)
- Public alias: `https://mingli-murex.vercel.app`
- 5 个 env (Turso + MiniMax + Site URL) **已配 (用户手动改, 真值)**
- Vercel deployment 用了 Codex 修 + 我的 dynamic import 修复 (commit 86f3c54 + 6c96aa3)

### 0.3 仍待调试

**用户浏览器实测**:
- ✅ 引导页 (work, iframe 修复生效)
- ✅ /api/auth/me (Codex 修后 200)
- ❌ **5 个登录路径仍 500 "服务暂时不可用"** — 但 dev 测全过 → Vercel runtime 仍有问题

---

## 1. 5 个登录路径状态

| # | 路径 | 前端按钮 | API | 本地 | Vercel | 阻塞 |
|---|------|---------|-----|------|--------|------|
| 1 | **游客** | drawer 底部 "游客登录" | (无 API, 设 localStorage) | ✅ | ✅ | **work** |
| 2 | **邮箱 OTP** | "邮箱验证码登录" | `POST /api/auth/email/request` + `/email/verify` | ✅ 200 | ❌ 500 | 需调试 |
| 3 | **微信** | "微信扫码登录" | `POST /api/auth/wechat/mock` | ✅ 200 | ❌ 500 | 需调试 |
| 4 | **Google** | "使用 Google 登录" | (复用 wechat mock) | ✅ 200 | ❌ 500 | 需调试 |
| 5 | **Apple** | "使用 Apple 登录" | (复用 wechat mock) | ✅ 200 | ❌ 500 | 需调试 |

**所有 4 个 backend path 在 Vercel 都 500** — 但**本地 + dev server 全过**。

---

## 2. 端到端本地验证 (全过)

我之前在 dev server (PID 98146) 测过:

```bash
# 1. 邮箱 OTP request
curl -s -X POST http://localhost:3000/api/auth/email/request \
  -H "content-type: application/json" -d '{"email":"test1@test.com"}'
# ✅ {"ok":true,"devCode":"633993"}

# 2. 邮箱 OTP verify
RESP=$(curl -s -X POST http://localhost:3000/api/auth/email/request -H "content-type: application/json" -d '{"email":"test_b@test.com"}')
CODE=$(echo "$RESP" | grep -oE '"devCode":"[0-9]+"' | sed 's/.*"devCode":"//' | sed 's/"//')
curl -s -X POST http://localhost:3000/api/auth/email/verify \
  -H "content-type: application/json" -d "{\"email\":\"test_b@test.com\",\"code\":\"$CODE\"}"
# ✅ {"ok":true,"userId":"..."} + set-cookie: mingli_session=...

# 3. wechat mock (google/apple 也用)
curl -s -X POST http://localhost:3000/api/auth/wechat/mock \
  -H "content-type: application/json" -d '{"code":"google_test"}'
# ✅ {"ok":true,"userId":"..."}

# 4. 错误 OTP
curl -s -X POST http://localhost:3000/api/auth/email/verify \
  -H "content-type: application/json" -d '{"email":"x","code":"000000"}'
# ✅ 400 {"error":"验证码错误或已过期"}

# 5. 5 次错误 (防爆破)
for i in 1 2 3 4 5 6; do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/api/auth/email/verify \
    -H "content-type: application/json" -d '{"email":"spam@test.com","code":"000000"}'
done
# ✅ 1-5=400, 6=429
```

**本地全过**。

---

## 3. 关键文件

### 3.1 登录前端 (src/components/login-dialog.tsx)

```ts
// line 232-250
async function socialLogin(provider: string) {
  setError(null);
  setLoading(true);
  try {
    const r = await fetch("/api/auth/wechat/mock", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: `${provider}_${Date.now()}` }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "登录失败");
    await finishSession();
  } catch (e) {
    setError(String(e instanceof Error ? e.message : e));
  } finally {
    setLoading(false);
  }
}
```

⚠️ **重要发现**: 所有 social (google/apple/wechat) 都**复用 wechat mock endpoint**, code 是 `${provider}_${timestamp}`。

### 3.2 3 个 auth route 已 dynamic import (commit 86f3c54)

- `src/app/api/auth/email/request/route.ts` (我加 dynamic import + try/catch)
- `src/app/api/auth/email/verify/route.ts` (同上)
- `src/app/api/auth/wechat/mock/route.ts` (同上)
- `src/app/api/auth/me/route.ts` (Codex 加 if (!sid) return 提前)

每个 route 的 try/catch:
```ts
try {
  const { ... } = await import('@/lib/auth');
  // ... 业务逻辑
} catch (e) {
  console.error('[route-name] failed:', e);
  return jsonError(
    process.env.NODE_ENV === 'production'
      ? '服务暂时不可用, 请稍后再试'
      : `dev 错误: ${e instanceof Error ? e.message : String(e)}`,
    500
  );
}
```

### 3.3 lib/auth.ts

- `requestEmailOtp(email)` — 6 位数字 + Turso 存 + Resend 发 (无 key → console 打印)
- `verifyEmailOtp(email, code)` — 验证 + 标 consumed + 找/建 user
- `mockWechatLogin(code)` — mock openid + 创 user (用于所有 social)
- `issueSession(userId)` — randomBytes(32) sessionId + Turso sessions
- `getUserBySession(sid)` — JOIN users + sessions

### 3.4 中间件 (src/middleware.ts)

- 12 个 rate limit 规则 (memory)
- CSRF Origin check
- `matcher: "/api/:path*"`
- 返 JSON 错误 (不会返 HTML)

---

## 4. 你接手后, 调试步骤 (建议)

### Step 1: 查 Vercel runtime log

**Vercel dashboard → svenshop/mingli → Logs tab**:
- 选最新 deployment
- 看 runtime logs
- 用户测试 "游客登录" / "Google 登录" / "邮箱 OTP" 任何一个
- **看 stderr / error stack** — 找真正 fail 原因

**最可能**:
- Turso 连接失败 (Vercel 跟 aws-ap-northeast-1 Tokyo region 网络问题)
- MiniMax key 错 (没真值, 用户 paste 错)
- env vars 还没 inject 到 function

### Step 2: 用 `vercel logs` CLI

```bash
cd /Users/chenchao/mingli
unset HTTPS_PROXY HTTP_PROXY ALL_PROXY NO_PROXY

# 看最新 deployment runtime logs
vercel logs https://mingli-gsf8w5p8i-svenshop.vercel.app

# 或 follow 模式
vercel logs --follow
```

### Step 3: 调试 4 条路径 (按顺序)

1. **游客登录** (应 work, 不调)
   - 用户点击 → 跳 /home
   - Vercel 测试

2. **微信 mock** (复用的 google/apple 也走这)
   - 用户 click "微信扫码登录" → 应 200 (但 devCode dev 才返)
   - 查 log: `console.error('[wechat/mock] failed:', e)` 输出

3. **邮箱 request**
   - 用户 click "邮箱验证码登录" → 输 email → 收不到 (生产 devCode undefined)
   - 需 Resend 真实发邮件
   - 或用 dev mode fallback (但生产 NODE_ENV=production)

4. **邮箱 verify**
   - 用户输 OTP (无 dev 模式, 需真邮件)
   - 用 Vercel log 查 console.error('[email/verify] failed:')

### Step 4: 修复可能根因 (按概率)

**可能 1: Turso cross-region 网络问题** (最可能)
- Vercel 默认 region: iad1 (US East)
- Turso: aws-ap-northeast-1 (Tokyo)
- 跨太平洋延迟, 可能 5-10s 慢 → Vercel function 60s timeout
- **修**: Vercel project → Settings → Functions → Region: 改 hnd1 (Tokyo) 或 sin1 (Singapore)

**可能 2: MiniMax key 错**
- 用户手动 paste 到 Vercel, 可能少字符
- **修**: 用户重新 paste 真 key

**可能 3: db init 时机**
- 我的 dynamic import 改了, 但 `requestEmailOtp` 内部 await Turso query, 可能慢
- 加 log: `console.log('[email/request] creating OTP')` 看

**可能 4: NEXT_PUBLIC_SITE_URL 错**
- 已设 `https://mingli.dev` (但 mingli.dev DNS 还没配)
- Vercel runtime 不会 fail (只是 metadata 错)
- 不影响登录

### Step 5: 用户测试

- 部署后, 用户 hard refresh + 测试 5 路径
- 反馈 500 / 200 / 具体错误
- Codex 修

---

## 5. 关键技术细节

### 5.1 Domain + DNS (仍未配)

- `mingli.dev` 已买, **DNS 还没配**
- Cloudflare DNS 加 (用户操作):
  - `A @ → 76.76.21.21` (Proxy: DNS only, 验证完改 Proxied)
  - `CNAME www → cname.vercel-dns.com`
  - `TXT _vc-domain-verify → Vercel 给的 32 字符`
- Vercel project → Settings → Domains → 加 `mingli.dev` + `www.mingli.dev`

### 5.2 Vercel env vars (5 个, 已配)

```
TURSO_DATABASE_URL=libsql://mingli-jmueth59.aws-ap-northeast-1.turso.io
TURSO_AUTH_TOKEN=*** (用户真值, JWT 270 字符)
MINIMAX_BASE_URL=https://api.minimaxi.chat
MINIMAX_API_KEY=*** (用户真值, sk-cp 前缀)
NEXT_PUBLIC_SITE_URL=https://mingli.dev
```

### 5.3 db schema (Turso)

4 张表 (drizzle-orm):
- `users` (id / email / wechat_openid / nickname / avatar_url / locale / created_at / last_seen_at)
- `sessions` (id / user_id / expires_at / created_at)
- `otps` (id / email / code / expires_at / consumed / created_at)
- `readings` (id / user_id / kind / question / payload / interpretation / unlocked / created_at)

### 5.4 安全 headers (next.config.ts)

`securityHeaders(isProd, frameAncestors)`:
- 全站: `X-Frame-Options: DENY` + `frame-ancestors 'none'`
- `/prototypes/*`: `X-Frame-Options: SAMEORIGIN` + `frame-ancestors 'self'`
- 顺序: `/:path*` 在前, `/prototypes/:path*` 在后 (Next.js 16 后覆盖前)

### 5.5 Middleware (src/middleware.ts)

- 12 个 rate limit (memory, 5/小时, 30/天等)
- CSRF Origin check
- `matcher: "/api/:path*"`

---

## 6. 当前 deploy URL

| URL | 状态 | 备注 |
|---|---|---|
| `https://mingli-gsf8w5p8i-svenshop.vercel.app` | ✅ Ready (1m) | 最新 deploy |
| `https://mingli-murex.vercel.app` | (alias → latest) | 公开访问 |
| `https://mingli-svenshop.vercel.app` | (alias → latest) | 公开访问 |

---

## 7. 你的优先级

1. **P0**: 调试 4 个 backend 路径 (邮箱 + 微信 + Google + Apple)
2. **P0**: 配 mingli.dev DNS (用户操作)
3. **P1**: 配 Sentry (错误监控)
4. **P1**: 11 工具 smoke test (用户浏览器)
5. **P2**: 切真支付 (Paddle / Creem)
6. **P2**: 撤销旧 GitHub PAT (用户操作)

---

## 8. 安全提醒

⚠️ **GitHub PAT (ghp_xQ...s3Ai)** 在 chat 历史 — 用户**建议立即 revoke**:
- https://github.com/settings/tokens

⚠️ **Turso token + MiniMax key** 在 chat 历史 — 已用 `vercel env update` 设到 Vercel:
- 建议 Vercel dashboard 改后, 旧值不会留存 (Vercel encrypted)
- 但 GitHub PAT 一旦泄露无法追溯

---

## 9. dev server 状态

PID 98146 还在 `:3000` — 本地开发测试 (用户 30 分钟前启动).

---

## 10. HANDOVER 之前文件列表

```
HANDOVER-DAY8.md
HANDOVER-DAY10.md
HANDOVER-DAY12-16.md
HANDOVER-CODEX-2026-07-01.md (← 上一份 Codex 接手)
HANDOVER-VERCEL-IFRAME-FIX-2026-06-30.md

docs/LAUNCH-ASSESSMENT-2026-06-28.md
docs/SECURITY-AUDIT-2026-06-28.md
docs/UI-RESEARCH-2026-06-28.md
docs/TEST-PLAN-2026-06-27.md
docs/TEST-REPORT-2026-06-27.md
docs/DEPLOY-2026-06-28.md
HANDOVER-CODEX-2026-07-01-LOGIN-FIX.md (← 这份, 调通登录)
```

---

文档完。Codex 接手后, 调通 5 路径 (重点 4 backend 路径) → 然后配域名 → 切真支付 → Sentry.

dev server PID 98146 还活, 用 `kill 98146` 关闭.
