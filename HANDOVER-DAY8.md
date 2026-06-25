# 问卦 mingli — Day 8 完成 / Day 9 交接

> **Day 8 完成**: 中英双语 (方案 B, 轻量切换)
> **Day 9 待做**: Stripe 付费墙 + wengua.ai 上线
> **更新 HANDOVER.md 同步** (这次更新到 v0.2)

---

## 1. Day 8 完成 (commit `be0a193`)

**8 个本地 commit**:
```
be0a193 Day 8: 中英双语轻量切换 (方案 B)
ee492f3 Day 7.5: HANDOVER.md — 升级 Hermes 后的项目交接文档
9ff8c55 Day 7: SEO 全套 (metadata + og:image + sitemap + robots + JSON-LD)
ea788bb Day 6: 灵签 + 八字 + 起名 (3 大新工具)
2124791 Day 5: Turso DB + 邮箱OTP登录 + 微信Mock + 解读存档 + 我的解读
a687596 Day 4: AI 解读 + 命盘 SVG + 分享
d3ffc2d Day 1: scaffold Next.js 16 + Tailwind v4 + shadcn/ui + 业务依赖
31e3876 Initial commit from Create Next App
```

**Day 8 新增 5 个文件**:
| 路径 | 用途 |
|------|------|
| `src/lib/i18n.tsx` | 100+ 条中英字典 + useLang() hook + localStorage 持久化 |
| `src/components/lang-switcher.tsx` | 顶栏中英切换按钮 (中/EN) |
| `src/components/lang-footer.tsx` | footer 字典化 |
| `src/app/home-client.tsx` | 主页 client (从 page.tsx 拆出) |

**Day 8 改动 7 个文件**:
- `src/app/{layout,page,my/page,my/my-client}.tsx` — layout hreflang / 主页拆 wrapper / my 字典化
- `src/app/{hexagram,qian,ziwei,bazi,naming}/*-client.tsx` — 6 个工具字典化
- `src/components/site-header.tsx` — 接入 LangSwitcher + 字典化

**验证状态**: ✅ tsc 0 错 + ✅ `npm run build` 22 路由全过 (5 static, 17 dynamic)

---

## 2. Day 9 计划 (用户原话: "付费墙留到最后的最后")

### Day 9a — Stripe 付费墙 (半天, 主任务)

**背景**: 当前 `/api/readings/[id]?action=unlock` 是个**mock unlock**(不真接支付,直接改 readings.unlocked = true)。**Day 9 接真 Stripe**。

**关键文件待加**:
```
src/lib/payment/stripe.ts                   # Stripe SDK wrapper
src/app/api/payment/create-checkout/route.ts # 创建 Stripe Checkout Session
src/app/api/payment/webhook/route.ts         # Stripe webhook → 解锁 readings
src/app/api/payment/return/route.ts          # 支付成功回跳页
```

**依赖** (已装): `stripe@22.2.1` (Day 1 装)

**关键 env (用户需要从 Stripe Dashboard 拿)**:
```
STRIPE_SECRET_KEY=sk_test_xxx      # test key 起步
STRIPE_PUBLISHABLE_KEY=pk_test_xxx # 可选,前端用
STRIPE_WEBHOOK_SECRET=whsec_xxx    # webhook 签名验证
NEXT_PUBLIC_SITE_URL=https://wengua.ai
```

**改动细节 (新 session 接手要做的)**:

1. **定价** (用户原议,未最终拍):
   - **默认方案**: ¥9.9 试读 (前 30%) + ¥29.9 完整 (剩余 70%)
   - **若用户要单档**: ¥30 一次完整解锁
   - 决策点: **问用户** (Day 6 改后用户没拍)

2. **集成点**:
   - **主页** + **6 工具页**的"解锁"按钮 → `/api/payment/create-checkout` → Stripe Checkout
   - 支付成功 → Stripe webhook → `unlockReading(id, userId)` → readings.unlocked = true
   - 支付回跳 → `/my?unlocked=1` → 用户看到已解锁

3. **测试流程**:
   - 用 Stripe test key + Stripe CLI 转发 webhook (`stripe listen --forward-to localhost:3000/api/payment/webhook`)
   - 触发 test card `4242 4242 4242 4242` 走完整流程
   - 验证 readings.unlocked 真的被改

4. **Test mode → Live mode**:
   - 用户去 Stripe Dashboard 切 live
   - 换 `sk_live_xxx` + `whsec_xxx`
   - 重启 Vercel

5. **webhook 安全**:
   - 必须验证 `stripe-signature` 头,避免伪造
   - 用 `stripe.webhooks.constructEvent(payload, sig, secret)`

### Day 9b — 上线 wengua.ai (半天)

**用户必须手动操作** (3 件事):

1. **GitHub 建 repo + push 8 commit**:
   - github.com/new 建 `wengua` repo (gh token scope 不够,只能手动)
   - ```bash
     cd /Users/chenchao/mingli
     git remote add origin git@github.com:USER/wengua.git
     git push -u origin main
     ```
   - 注意: 8 commit 一次推

2. **注册 wengua.ai** (Cloudflare Registrar 推荐):
   - dash.cloudflare.com → 域名注册 → 搜 wengua.ai → 买 (~$80-100/年)
   - 走 Cloudflare 邮箱验证 + 信用卡

3. **部署到 Vercel**:
   - ```bash
     npm i -g vercel
     cd /Users/chenchao/mingli
     vercel login     # 弹浏览器登录
     vercel --prod    # 部署
     ```
   - **在 Vercel 配 env** (Dashboard → Settings → Environment Variables):
     - `TURSO_DATABASE_URL` (先去 turso.tech 建 DB,拿 libsql://xxx)
     - `TURSO_AUTH_TOKEN`
     - `RESEND_API_KEY` (Day 9 配,真发邮件)
     - `MINIMAX_API_KEY` (用户已有)
     - `STRIPE_SECRET_KEY` (live)
     - `STRIPE_WEBHOOK_SECRET`
     - `NEXT_PUBLIC_SITE_URL=https://wengua.ai`

4. **DNS 配置** (wengua.ai 在 Cloudflare 注册后):
   - Cloudflare DNS:
     - CNAME `wengua.ai` → `cname.vercel-dns.com`
     - CNAME `www` → `cname.vercel-dns.com`
   - Vercel Project → Settings → Domains → 添加 `wengua.ai` + `www.wengua.ai`
   - SSL 自动 (Vercel + Cloudflare)

5. **上线检查**:
   - [ ] https://wengua.ai 加载
   - [ ] 6 工具能起卦/解签/排盘
   - [ ] 邮箱登录真发邮件
   - [ ] Stripe checkout 真能走
   - [ ] Google Search Console 提交 sitemap (`https://wengua.ai/sitemap.xml`)
   - [ ] 5-10 人内测 (用户朋友圈)

---

## 3. 紧急 Side Effect 声明 (新 session 必看)

**Day 9 会做这些有副作用的操作**,新 session 执行前**必须先告诉用户**:

| 操作 | 副作用 | 风险 |
|------|--------|------|
| `git remote add` + `git push` | 把 8 commit 推到 GitHub | 不可逆,需用户先建 repo |
| `vercel login` | 弹浏览器登录 Vercel | 用户必须在场 |
| `vercel --prod` | 部署到 Vercel CDN | 需用户配 env |
| Stripe live key 切换 | 真收钱 (¥9.9/29.9) | 需用户给 live key + 确认定价 |
| Cloudflare 注册 wengua.ai | 扣信用卡 ~$80-100 | 需用户操作 |
| Turso 建 DB | 创 SQLite edge | 需用户给 token |

**新 session 必先问用户**: "你准备好给 Stripe test key + Vercel 账号 + Cloudflare 登录 + GitHub 了吗?"

---

## 4. 关键代码位置 (Day 9 速查)

**Day 9a (Stripe) 改动点**:
- `src/app/api/readings/[id]/route.ts` — `POST ?action=unlock` 当前是 mock,改为 `POST ?action=checkout` → 真接 Stripe
- `src/app/my/my-client.tsx` — `解锁 ¥29.9` 按钮 onClick 接 checkout
- `src/app/{hexagram,qian,bazi,naming}/*-client.tsx` — 解读完后的"解锁完整"按钮接 checkout
- `src/app/api/payment/webhook/route.ts` — 接 Stripe webhook → 调 `unlockReading` (现有函数)

**Day 9b (上线) 改动点**:
- 不改代码,改**env + DNS + repo**
- Vercel Dashboard 操作,不在代码里

**已有可复用** (Day 5 写的):
- `src/lib/readings.ts` `unlockReading(id, userId)` — 直接用,无需改
- `src/lib/auth.ts` `getUserBySession` — 验权用
- `src/db/schema.ts` `readings.unlocked` / `unlockedAt` — 已有

---

## 5. 当前 todo 状态

```
[completed] Day 1-8 (8 commit)
[in_progress] Day 9a: Stripe 付费墙
[pending] Day 9b: 上线 wengua.ai
```

**Day 9a 子任务**:
- [ ] 用户给 Stripe test key + webhook secret
- [ ] 写 src/lib/payment/stripe.ts
- [ ] 写 /api/payment/create-checkout
- [ ] 写 /api/payment/webhook (验签 + 调 unlockReading)
- [ ] 改 mock unlock 按钮 → 真 checkout 按钮
- [ ] Stripe CLI 测 webhook (`stripe listen --forward-to localhost:3000/api/payment/webhook`)
- [ ] 测完整流程: 起卦 → 解读 → 解锁 → 真支付 (test card) → webhook → unlocked=true
- [ ] commit `Day 9a: Stripe 付费墙接通`

**Day 9b 子任务**:
- [ ] 用户手动 GitHub 建 repo + push 8 commit
- [ ] 用户注册 wengua.ai (Cloudflare)
- [ ] Vercel 部署 (vercel --prod)
- [ ] Vercel 配 env (Turso/Resend/MiniMax/Stripe)
- [ ] DNS CNAME wengua.ai → Vercel
- [ ] Stripe test → live
- [ ] Google Search Console 提交 sitemap
- [ ] 5-10 人内测
- [ ] commit `Day 9: 部署上线`

---

## 6. 用户偏好 (Day 9 要遵守)

来自 USER.md,新 session 必须读:

1. **副作用先声明再做** — Day 9 涉及 git push / Stripe / Vercel / Cloudflare,**每步前先告诉用户**
2. **产品判断 > 技术判断** — 定价/支付文案先讲产品(用户感),后讲技术(Stripe SDK)
3. **执行 = "直接往下走"** — 别反复 A/B/C 问,自己选合理默认
4. **sandbox-block ≠ 用户拒绝** — 命令被 block 时重试
5. **会越界时踩刹车** — 用户觉得走偏会直接打断,立刻回退
6. **不会默默拒绝** — 有任何困难明说,别自己乱写 fake 数据

**Day 9 决策点 (用户原议,需最终拍)**:
- 价格: ¥9.9 试读 + ¥29.9 完整 vs ¥30 单档 — **新 session 直接问用户**
- Stripe 用 USD 还是 CNY — **建议 USD (海外华人)**,用户拍
- 退款政策 — Stripe 默认 7 天退款,文案要写
- 内测用户范围 — 用户朋友圈还是 v2 邀请制 — **新 session 问用户**

---

## 7. 已知坑 (Day 9 注意)

### 7.1 write_file `***` 替换
含 `${VAR}` 的字符串用 `execute_code` 写,不要 `write_file`。**Day 9 写 Stripe 代码时**:
```js
// 错
headers: { Authorization: `Bearer ${KEY}` }
// 对
headers: { Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY }
```

### 7.2 Stripe webhook 必须验签
```ts
const event = stripe.webhooks.constructEvent(
  body,                 // raw body (req.text())
  req.headers.get('stripe-signature')!,
  process.env.STRIPE_WEBHOOK_SECRET!
);
```

### 7.3 Next.js 16 raw body 读取
- 不能用 `req.json()` 拿 raw body
- 要用 `await req.text()` 拿 raw string
- **webhook route 必须 runtime: 'nodejs'**

### 7.4 Turso / 本地 SQLite
- dev 无 env 用 `file:./mingli.db`
- prod 用 `libsql://xxx.turso.io` + token
- **db 启动时调 ensureSchema()**(Day 5 写过)

### 7.5 微信支付 vs Stripe
- **微信 H5 支付**需商户号,Day 9 来不及
- 微信扫码登录 (Day 5) 走 Mock,真接需开放平台海外账号
- **先 Stripe 跑通,微信支付留 v2**

### 7.6 dev server 端口
- 默认 3000
- 如冲突, `PORT=3001 npm run dev`

---

## 8. 升级后第一件事 (5 步)

新 session 起来后:

1. **验 dev server**:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" --max-time 3 http://localhost:3000
   # 期望 200
   ```
   挂了重启: `cd /Users/chenchao/mingli && MINIMAX_API_KEY=*** npm run dev`

2. **跑 tsc + build**:
   ```bash
   npx tsc --noEmit
   npm run build
   # 都应 0 错
   ```

3. **看 git 状态**:
   ```bash
   git log --oneline | head -10
   git status
   ```

4. **问用户**:
   - "准备好了? 我要 Day 9a 接 Stripe 付费墙"
   - "Stripe test key 给我 (sk_test_xxx + whsec_xxx)"
   - "定价方案: ¥9.9 试读 + ¥29.9 完整 / ¥30 单档 / 其他?"

5. **如果用户说"开始"**:
   - 跳到本文第 4 节 (Day 9 改动点)
   - 写 src/lib/payment/stripe.ts
   - 写 /api/payment/create-checkout
   - 写 /api/payment/webhook
   - 改 mock unlock 按钮
   - Stripe CLI 测
   - commit

---

**文件结束。Day 8 已 commit, Day 9 等用户确认开始。**
