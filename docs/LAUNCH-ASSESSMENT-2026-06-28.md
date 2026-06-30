# mingli 轻量化上线评估

> **目标**: mingli 11 工具 + 5 风水 tab + 4 基础设施,评估上线准备 + 成本
> **评估时间**: 2026-06-28
> **结论先说**: 走 **档 1 MVP** (推荐),首月 $30 起步,1-2 天上线

---

## 1. 现状摸底

### 1.1 代码与功能

| 维度 | 状态 |
|------|------|
| Git 状态 | 12 commit (最新 5cb7727) |
| 路由数 | 16 (11 工具 + /fengshui tab + /my + 4 基础设施) |
| API 数 | 13 (11 工具 + auth + readings + payment) |
| 工具 | hexagram / qian / ziwei / bazi / naming / dream / huangli / daily / my / yinyuan + 风水 5 tab |
| 基础设施 | 登录 (OTP/微信/Google/Apple) + 国际化 (中英) + SEO + sitemap + 付费墙 (mock) |

### 1.2 技术栈

| 组件 | 选型 | 备注 |
|------|------|------|
| 框架 | Next.js 16.2.9 (Turbopack) | SSR/SSG/Edge |
| UI | React 19.2.4 + Tailwind v4 + base-ui + shadcn | 移动端友好 |
| 数据库 | Turso (libSQL) | 已配 5 表 (users/readings/sessions/...) |
| AI | MiniMax API (4 段流式 mock) | 需换真 key |
| 支付 | lib/payment/local.ts (mock) | 需接真 Stripe |
| i18n | next-intl | 中英双语 |
| 黄历/八字 | lunar-javascript | 纯前端 |
| 紫微 | iztro | 纯前端 |
| 字体 | Noto Serif SC + Geist Sans/Mono | OK |

### 1.3 Day 17 已做优化 (A 墨韵)

- 删 1117 行 Claude 6 层装饰 (ink-field/tech-grid/cinema-vignette/sweep/red-thread/starfield)
- 朱砂红只做装饰 (不再做 CTA bg)
- 1440px 胶囊 ghost outline 按钮
- 字体只 weight 400, letter-spacing -0.02em
- globals.css 1219 → 102 行

---

## 2. 三档方案

### 档 1: MVP (Day 1-7) — **推荐起步**

**目标**: 验证产品 idea,1-2 工具先上,跑通流程

**架构**:
```
Vercel Hobby (免费)  +  Turso Free (1GB)  +  MiniMax 现成 API
```

**实施内容**:
- 上线 **1-2 工具** (推荐 红线测算 + 八字,变现最直接)
- Vercel 自动 HTTPS + CDN
- 域名 `wengua.ai` CNAME (或先用 Vercel 子域名)
- MiniMax key (免费层足够)
- 不接 Stripe (只开放免费试读)

**准备清单** (7 天):
- [ ] 决策档位
- [ ] Vercel 账号 (1-2h)
- [ ] 推 mingli 到 GitHub (1h)
- [ ] (可选) 注册 `wengua.ai` 域名 (5min, $10)
- [ ] Vercel import GitHub repo (1h)
- [ ] Turso 账号 + libSQL instance (1h)
- [ ] Vercel env: TURSO_URL, TURSO_TOKEN, MINIMAX_API_KEY (30min)
- [ ] Vercel deploy 测试 (30min)
- [ ] 端到端测试 (登录 + 1 工具 + 保存 reading)
- [ ] 修 build/runtime 报错
- [ ] 域名绑定 + HTTPS
- [ ] 写 README + 部署文档
- [ ] Vercel Analytics 启用
- [ ] 灰度 10-20 内部测试用户

**成本 (档 1)**:
| 项 | 价格 | 周期 |
|----|------|------|
| 域名 `wengua.ai` (Cloudflare Registrar) | $10 | 一次性 |
| Vercel Free | $0 | 月 |
| Turso Free (1 GB) | $0 | 月 |
| MiniMax API | $0-50 | 月 (看流量) |
| 信用卡验证 | $0 | 一次性 |
| **总启动成本** | **$10-50 首月** | |

**时间**: 1-2 天

---

### 档 2: 正常运营 (Day 8-14)

**目标**: 11 工具全上 + 接真 Stripe

**架构**:
```
Vercel Pro  +  Turso 9GB  +  MiniMax Pro  +  Stripe Live  +  Resend  +  Sentry
```

**新增项** (档 1 +):
- 11 工具全上 (包括风水 5 tab + 姻缘红线 + 紫微 + 起名 + 梦境)
- 真 Stripe Checkout
- Webhook 验签 + 状态同步
- reading 解锁逻辑
- Email 通知 (注册确认/解读送达)
- Sentry 错误监控
- Legal: 服务条款 + 隐私政策

**成本 (档 2)**:
| 项 | 价格 | 周期 |
|----|------|------|
| 域名续费 | $10 | 一次性 |
| Vercel Pro | $20 | 月 |
| Turso 9GB | $0-29 | 月 |
| MiniMax Pro | $30-100 | 月 |
| Stripe 手续费 | 2.9% + $0.3/笔 | 跟交易 |
| Resend | $0-20 | 月 |
| Sentry | $0-26 | 月 |
| **总月成本** | **$50-200/月** | |

**时间**: 3-5 天

---

### 档 3: 量产 (Day 15+)

**目标**: SEO + 流量 + 收入

**新增项**:
- Cloudflare 缓存
- Algolia 搜索
- CDN 优化
- 多区域 Edge
- A/B 测试 (PostHog)

**成本**: $500-2000/月 (10K+ 用户)

---

## 3. 关键技术坑

| 坑 | 解决 |
|---|---|
| **Turso 在 Vercel Edge runtime 报错** | 用 Node.js runtime, 不要 Edge |
| **环境变量泄露** | `.env.production` 不入库, Vercel env panel |
| **Stripe webhook 验签** | raw body + Node.js runtime |
| **MiniMax 流式 + Vercel timeout** | Node.js runtime, timeout 60s |
| **CSS bundle size** | 已删 6 层装饰, 第一加载 JS < 200KB 目标 |
| **HMR 跨域** | 已加 `allowedDevOrigins: ["127.0.0.1"]` |

---

## 4. 风险与缓解

| 风险 | 概率 | 缓解 |
|------|------|------|
| 域名买了没人访问 | 中 | 先 Vercel 子域名, 验证后买 |
| MiniMax 流量失控 | 中 | Vercel function timeout 60s, 速率限制 |
| Turso 数据丢失 | 低 | Turso 自动备份 7 天 |
| Stripe 接入卡 1 周 | 高 | 档 1 不接, 先免费试读 |
| 海外华人不知 mingli | 高 | SEO (sitemap/og-image 已做) + 小红书/微信引流 |

---

## 5. 推荐路径

**先档 1 → 验证 → 升档 2**

理由:
1. 资金风险低 ($30 首月)
2. 产品 idea 验证快 (1 周)
3. Stripe 麻烦, 等真要收钱再接
4. 域名前期不要买 (先用 Vercel 子域名)

---

## 6. 总成本估算 (档 1)

```
首月:  $10 (域名) + $0 (Vercel) + $0 (Turso) + $20 (MiniMax) = $30
第 2 月: $0 + $0 + $0 + $30-50 = $30-50
6 个月: ~$200-300 总
```

**vs 档 2**: $1200-2000 (6 个月)
**省 $1000-1700 验证后再升级**

---

## 7. 决策点 (等用户拍板)

1. **档位**: 档 1 / 档 2 / 档 3?
2. **域名**: 先不买用 Vercel 子域名 / 立即买 wengua.ai ($10)?
3. **Vercel 账号**: 你有 / 需要我指导注册?
4. **GitHub 仓库**: mingli 在 GitHub 吗? 还是本地?
5. **MiniMax key**: 已有 / 需我帮申请?
6. **Turso**: 已建 / 需我建?
7. **第一波工具**: 红线测算 + 八字 / 还是别的组合?

---

## 8. 附录: 域名建议

- **首选**: `wengua.ai` (已写在 env) — 直接匹配 slogan
- **备选**: `mingli.app` / `mingli.io` / `wengua.com`
- **价格**: .ai $50-80/年, .com $10-15/年, .app $15-20/年
- **推荐**: Cloudflare Registrar (.com 仅 $10/年, 无 markup)

---

**报告生成**: 2026-06-28
**下次接续**: 等用户决策档位 + 启动上线