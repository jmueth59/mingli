# 问卦 mingli — Day 12-14 完成 / Day 15 交接

> **Day 12 完成**: 八宅命卦 (风水 P1)
> **Day 13 完成**: 阳宅飞星 (风水 P2) + tab 切换
> **Day 14 完成**: 择日 + 煞气识别 (风水 P3+P4) — 4 tab 完整闭环
> **Day 15 候选**: 八字配合风水 / 接真 Stripe / 推 GitHub / 上线 / 其它新板块

---

## 1. Day 12-14 commit 链 (完整)

```
3e03598 Day 14: 风水板块 P3+P4 — 择日 + 煞气识别 (4 tab 完整闭环)
52a6c1d fix(fengshui): commit buildHousePrompt function (Round 2 of Day 13)
acae486 Day 13: 风水板块 P2 — 阳宅飞星 (玄空飞星 + 八宅) tab 切换
b583945 Day 12: 风水板块 P1 — 八宅命卦主推 + 合并 Claude Code 主页改动
37b5491 Day 11: 姻缘板块 P1 — 红线测算主推 (复用 calcBazi 引擎)
585a17f Day 10: 登录抽屉化 (右侧收起 + 玄学装饰 + 动画开关) + 清 Claude 死代码
```

## 2. Day 12 — 风水 P1: 八宅命卦

### 产品决策
**方向 3** (跟 Day 11 姻缘对齐): 主推"八宅命卦" (单人查, 30 秒出) + 其它模式在底部展开。

理由:
- 八宅命卦**最易上手** (只输入出生年+性别)
- 复用逻辑跟红线测算对齐 (单人输入 → 结构化数据 + AI 短解读)
- 海外华人最关心"我家风水", 八宅直接告诉他们"适合坐北朝南还是坐西朝东"

### 新增 (7 文件)
- `src/lib/fengshui/types.ts` — 6 模式共享类型
- `src/lib/fengshui/bazhai.ts` — 命卦公式 + 8 宅 × 8 游年变卦表
- `src/lib/fengshui/feixing.ts` — 玄空飞星速查 (Day 13 P2 备用)
- `src/lib/fengshui/prompts.ts` — 堪舆子 AI prompt 模板
- `src/app/api/fengshui/bazhai/route.ts` — SSE 流式 API
- `src/app/fengshui/{page,fengshui-client}.tsx` — UI
- `docs/fengshui-research-2026-06-27.md` — 10 个竞品研究

### 知识库
- 命卦公式: 男 10-数, 女 5+数 (超 9 则减 9, 5 改坤/艮)
- 8 宅 × 8 游年变卦: 64 格 lookup (源自《八宅明镜》)
- 东四命: 坎/震/巽/离 → 适合住东四宅
- 西四命: 坤/乾/兑/艮 → 适合住西四宅
- 当前九运 (2024-2043): 当旺 9(离火), 衰 7(兑金)

### Claude Code 改动归属 (Day 12 commit message 已标注)
- `src/app/home-client.tsx` — emoji → Lucide icon (Compass/ScrollText/Heart/Home/...)
- `src/app/globals.css` — 加 mingli-ink-field/tech-grid 装饰
- **不是 Hermes 做的**, 是 Claude Code 在 Day 12 开始时已存在 working tree
- 合并原因: tsc 依赖 (Heart/Home 等 import)

## 3. Day 13 — 风水 P2: 阳宅飞星

### 产品决策
**tab 切换** (不新开页面): 八宅(简单) → 阳宅(进阶), 共享 hero + i18n + disclaimer。

### 玄空飞星简化算法 (源自《沈氏玄空学》)
1. 运盘: 中宫=当前元运数, 固定顺飞
2. 山星: 坐山入中, 阴阳决定顺/逆
3. 向星: 立向入中, 阴阳决定顺/逆
4. 山向关系: 同飞=上山下水(慎用), 不同飞=山向配合(吉)
5. 关键星位置: 运数所在宫=当旺; 5=五黄; 2=二黑; 7=七赤

### 修复 bug
**buildHousePrompt 函数 Day 13 commit 时没进 commit** (cat >> heredoc 方式追加在 commit 后), 用 `038ff22 fix` commit 补完 (后来 rebase 整合到 `52a6c1d`)。

## 4. Day 14 — 风水 P3+P4: 择日 + 煞气识别

### 产品决策
风水板块 4 tab 完整闭环:
- ① 八宅命卦 (Day 12)
- ② 阳宅飞星 (Day 13)
- ③ 择日 (Day 14 P3)
- ④ 煞气识别 (Day 14 P4)

tab 顺序按"由简单到复杂": 个人 → 房屋 → 选日子 → 排查问题。

### 择日引擎 (date.ts)
- lunar-javascript 拿每日干支 + 月支 + 日支
- 算十二建星 (月支起建, 日支顺推)
- 太岁方位 + 三煞方位查表 (按年支)
- 评分: 大吉+10 / 吉+5 / 适合事件建星+8 / 岁破-20 / 冲生肖-15
- 排序 top 3 吉日 + bottom 2 凶日

### 煞气识别引擎 (sha.ts)
- 外煞表 (7 个): 路冲/天斩/壁刀/反弓/开口/枯树/尖角
- 内煞表 (6 个): 穿堂/厕冲/厨厕/床头靠厕/横梁压床/镜对床
- 关键词匹配 (substring)
- 严重度评级 (severe/moderate/minor)
- 化解方案按"移形易位 > 摆件"优先级

### 已知限制 (可优化)
- 关键词覆盖不全 (例: "床头墙后是厕所" 没命中"床头靠厕" → 需扩关键词列表)
- 没接入 AI 自然语言提取 (Day 15+ 可加)

## 5. 风水板块完整入口: /fengshui

### 路由结构
```
/fengshui (page.tsx — 4 tab 容器)
├── ① 八宅命卦 → FengshuiClient (输入: 性别 + 出生年 + 房屋朝向?)
├── ② 阳宅飞星 → HouseClient (输入: 坐山 + 入住年 + 立向?)
├── ③ 择日 → DateClient (输入: 事项 + 日期范围 + 当事人生肖?)
└── ④ 煞气识别 → ShaClient (输入: 自然语言描述户型/环境)
```

### API 路由 (4 个 SSE 流式)
```
/api/fengshui/bazhai  → fengshui-bazhai mode
/api/fengshui/house   → fengshui-house mode
/api/fengshui/date    → fengshui-date mode
/api/fengshui/sha     → fengshui-sha mode
```

### 数据流
1. 用户在 Client 填表单
2. POST API → 服务端算引擎 (纯查表/数学,无 AI)
3. SSE meta 事件推结构化数据 → Client 立即显示卡片
4. AI 流式解读 4 段 → SSE chunk 事件逐字推
5. done 事件 → 自动存 readings 表 (kind='fengshui')

### Working tree 仍存 (Day 14 没 commit)
- `src/app/globals.css` + `src/app/home-client.tsx` — Claude Code 增量 (Day 12 已合并基础部分, 后续增量)
- `public/prototypes/bagua-heart.html` — Codex 八卦点云原型 (Codex 独立产物)
- 这两类**由用户决定**是否单独 commit

## 6. Day 15+ 候选

按优先级:

### P0 — 上线 (Day 9d/10 留下尾巴)
- [ ] 推 GitHub (本地 18 commit 累计 → `git push -u origin main`)
- [ ] 注册 wengua.ai (Cloudflare Registrar)
- [ ] Vercel 部署 (`vercel --prod`)
- [ ] Vercel 配 env (Turso/Resend/MiniMax/Stripe)
- [ ] DNS CNAME wengua.ai → Vercel
- [ ] Stripe test → live
- [ ] Google Search Console 提交 sitemap

### P1 — 风水 P5: 八字配合风水
- 输入: 八字 (复用 calcBazi)
- 输出: 用神对应方位/颜色/材质
- AI: 整合八字 + 飞星给综合建议

### P2 — 接付费墙 (Day 9d mock → 真 Stripe)
- 定价 ¥9.9 试读 + ¥29.9 完整 (待你拍板)
- Stripe Checkout + webhook (验签)
- FateTell 范式: 追问窗口

### P3 — 姻缘 P2: 追问窗口 (FateTell 范式)
- 报告完底部固定输入框 + 滚动历史
- 多轮 conversation context

### P4 — 新板块候选
- 紫微合婚 (双命盘对比)
- 流年运势 (基于八字 + 大运)
- 宝宝取名 V2 (深度版, 改名 + 五格 + 音韵)
- 梦境 V2 (图片上传, AI 视觉)

## 7. 关键文件位置 (Day 15 速查)

**风水引擎**:
- `src/lib/fengshui/bazhai.ts` — 八宅命卦
- `src/lib/fengshui/house.ts` — 阳宅飞星
- `src/lib/fengshui/date.ts` — 择日
- `src/lib/fengshui/sha.ts` — 煞气识别
- `src/lib/fengshui/feixing.ts` — 玄空飞星常量

**风水 UI**:
- `src/app/fengshui/page.tsx` — 4 tab 入口
- `src/app/fengshui/fengshui-client.tsx` — 八宅表单 + 结果
- `src/app/fengshui/house-client.tsx` — 阳宅表单 + 飞星盘九宫
- `src/app/fengshui/date-client.tsx` — 择日表单 + 推荐吉日
- `src/app/fengshui/sha-client.tsx` — 煞气 textarea + 命中列表

**风水 API**:
- `src/app/api/fengshui/{bazhai,house,date,sha}/route.ts` — SSE 流式

**全局解读框架** (已扩展):
- `src/lib/interpret/format.ts` — Mode 加 fengshui-* + Section 标题
- `src/lib/interpret/prompts.ts` — Dispatch 加 fengshui-*
- `src/lib/interpret/client.ts` — Mock fallback 加 fengshui-*
- `src/lib/interpret/mock.ts` — mockFengshuiBazhai/House/Date/ShaStream
- `src/lib/fengshui/prompts.ts` — buildBazhai/House/Date/ShaPrompt

**Schema** (已加 'fengshui'):
- `src/db/schema.ts` — readings.kind = 'hexagram' | ... | 'fengshui'
- `src/lib/readings.ts` — SaveReadingInput.kind union

**导航/SEO** (已加):
- `src/lib/i18n.tsx` — nav.fengshui + tool.fengshui.* (中英)
- `src/lib/seo.ts` — fengshui SEO entry
- `src/components/site-header.tsx` — 顶栏加"风水"
- `src/app/home-client.tsx` — 主页加 🏠 工具卡 (11 工具)

## 8. 用户偏好 (Day 15+ 遵守)

来自 USER.md:
1. **副作用先声明再做** — chmod / lock token / restart daemon / 新 dotfile 写 / git push / vercel deploy, 操作前讲
2. **产品判断 > 技术判断** — 定价/支付文案先讲产品, 后讲技术
3. **执行 = "直接往下走"** — 别反复 A/B/C 问
4. **sandbox-block ≠ 用户拒绝** — 命令被 block 时重试
5. **会越界时踩刹车** — 用户觉得走偏会直接打断, 立刻回退
6. **不会默默拒绝** — 有任何困难明说, 别自己乱写 fake 数据
7. **Git 习惯** — 先本地 commit 暂不 push, 等多日合并后批量推
8. **HMR 假阳性陷阱** — LSP 显示的 error 不一定是真错, 跑 tsc 才是 ground truth
9. **shell heredoc 重定向** — sandbox 偶尔拒绝 (Day 13 sha prompts), 用 write_file/patch 替代
10. **commit message 用 write_file 写** — 不在 commit -m 里塞长字符串

## 9. 已知坑 (Day 15 注意)

### 9.1 删路由文件后必清 `.next/types`
```bash
rm src/app/xxx/page.tsx
npx tsc --noEmit
# 报错: Cannot find module '../../src/app/xxx/page.js'
# 修:
rm -rf .next/types && npx tsc --noEmit
```

### 9.2 Stripe webhook 必须验签 (Day 11 P2 接付费墙时)
```ts
const event = stripe.webhooks.constructEvent(
  body,                 // raw body (req.text(),不是 req.json())
  req.headers.get('stripe-signature')!,
  process.env.STRIPE_WEBHOOK_SECRET!
);
// webhook route 必须 runtime: 'nodejs'
```

### 9.3 write_file `***` 替换
含 `${VAR}` 的字符串用 execute_code 写, 不要 write_file。

### 9.4 dev server 端口冲突
默认 3000,冲突时: `PORT=3001 npm run dev`

### 9.5 macOS 减少动态效果
mingli 现在不依赖此设置 (动画开关是用户主动行为)。

### 9.6 旧的 day 编号命名冲突
**重要**: HANDOVER-DAY8.md 里 "Day 9a/b" 指 Stripe 付费墙 + 上线 (Day 9d 之前的规划), 而 git 里已 commit 的 "Day 9a/b/c" 指 每日一签/黄历/解梦 (新规划)。**两个命名空间不一样**, Day 11+ 都按"工具编号"用 (Day 11 姻缘 P1, Day 12-14 风水 P1-P4)。

### 9.7 Claude Code 可能同时改 working tree
Day 12 commit 已包含 Claude Code 改的 home-client.tsx + globals.css 基础部分。但 Claude Code **还会继续改** working tree (后续增量未 commit)。**Day 15 接续时先 `git status --short` 看 working tree 状态, 决定怎么处理 Claude 增量**。

### 9.8 cat <<EOF heredoc 重定向写文件
sandbox 偶尔拒绝 (Day 13 失败 1 次)。**改用 `write_file` 或 `execute_code` 写 Python `open(..., 'w')`**。

## 10. 升级后第一件事 (Day 15 接续 5 步)

新 session 起来后:

1. **验 dev server**:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" --max-time 3 http://localhost:3000/fengshui
   # 期望 200
   ```

2. **跑 tsc + build + lint**:
   ```bash
   cd /Users/chenchao/mingli
   npx tsc --noEmit          # 0 错
   npm run build             # 33 路由 (4 fengshui API + /fengshui)
   npm run lint              # 0 problems
   ```

3. **看 git 状态**:
   ```bash
   git log --oneline | head -8
   git status                # Claude 增量 + Codex 原型可能 untracked
   ```

4. **问用户**:
   - "Day 15 做什么? (上线 / 接 Stripe / 姻缘 P2 / 八字配合风水 / 新板块)"
   - "working tree 的 Claude Code 增量 + Codex 原型 要 commit 吗?"

5. **如果用户说"开始"**: 跳到本文第 6 节 (Day 15+ 候选), 按优先级执行

---

**文件结束。Day 14 完整闭环 (P3+P4),Day 15 等用户确认方向。**


---

## 11. Day 15: 风水 P5 — 八字配合风水

### 11.1 Commit `a134e39`

风水板块从 4 tab 升级到 **5 tab 完整闭环**:
- ① 八宅命卦 (Day 12)
- ② 阳宅飞星 (Day 13)
- ③ 择日 (Day 14)
- ④ 煞气识别 (Day 14)
- ⑤ **八字配合风水 (Day 15)** ← 新增

### 11.2 八字配合风水核心算法

**复用**: mingli 已有 calcBazi() (Day 4 写) + parseWuXing() 把用神字符串解析为五行

**映射表** (5 五行):
- 木 → 东 / 东南 / 东北, 绿/青/翠, 木材/竹/藤, 绿植
- 火 → 南 / 东南 / 西南, 红/橙/紫, 灯光/蜡烛, 红木家具
- 土 → 中央 / 西南 / 东北, 黄/棕, 陶瓷/紫砂, 山石盆景
- 金 → 西 / 西北 / 西南, 白/银/金, 金属/水晶, 金属摆件
- 水 → 北 / 东北 / 西北, 黑/深蓝, 玻璃/镜子, 鱼缸/水景

**方位布局**:
- 主卧 = 用神主方位 (利健康)
- 书房 = 用神主方位 (利事业)
- 大门 = 喜神主方位 (纳吉气)
- 避开 = 忌神方位

### 11.3 新增文件

- `src/lib/fengshui/bazi.ts` — 八字配合风水核心引擎
- `src/app/api/fengshui/bazi/route.ts` — SSE 流式 API
- `src/app/fengshui/bazi-client.tsx` — UI (输入 + 4 张数据卡 + 流式报告)

### 11.4 改动文件

- `src/app/fengshui/page.tsx` — 4 tab → 5 tab (加 ⑤)
- `src/lib/fengshui/prompts.ts` — FENGSHUI_BAZI_SECTIONS + buildBaziFengshuiPrompt
- `src/lib/interpret/{format,prompts,client,mock}.ts` — 加 fengshui-bazi mode + mock stream

---

## 12. Day 16: Codex Fix Requests 修复

### 12.1 Commit `5cb7727`

依据: `.codex/handoffs/hermes-fix-requests-2026-06-28.md`

**Codex 给了 3 项修复 + 我发现 1 项副作用**:

#### P1 必修: 5 个 API 非法 JSON 错误统一为 400

之前: `await req.json()` 失败被包在大 try/catch → 返回 500 + 暴露原始 parser 异常.

修复: 拆 try/catch
```ts
let raw: unknown;
try { raw = await req.json(); }
catch { return 400 Invalid JSON; }
try { ... 业务 }
catch { return 500 业务错误 }
```

涉及 5 文件: hexagram/cast, qian/draw, ziwei/cast, bazi/cast, naming/suggest

#### P2 #1: /fengshui page metadata 恢复

之前: page.tsx 是 Client Component (用 useState), 无法导出 page-level metadata.
修复: 抽 fengshui-shell-client.tsx (Client), page.tsx 改回 Server Component.

#### P2 #2: 首页补语义 h1

加 sr-only h1 (不破坏现有 landing 视觉):
```tsx
<h1 className="sr-only">问卦 mingli — 周易/紫微/八字/灵签/起名/姻缘/风水的 AI 命理解读平台</h1>
```

#### 附带修复: title 重复 (Codex P2 #1 副作用)

layout title.template = `%s — ${SITE_NAME}` 套 child title string → 重复.

修复 3 文件:
- src/lib/seo.ts — pageMetadata 用 `{ title: { absolute: fullTitle } }` 跳过 template
- src/lib/seo.ts — PAGES.fengshui.title 不带 SITE_NAME 后缀
- src/app/yinyuan/page.tsx — title 改 absolute

### 12.2 验收 (Codex 全部要求)

| 检查 | 结果 |
|------|------|
| /api/hexagram/cast {bad-json} | 400 + Invalid JSON ✓ |
| /api/qian/draw {bad-json} | 400 ✓ |
| /api/ziwei/cast {bad-json} | 400 ✓ |
| /api/bazi/cast {bad-json} | 400 ✓ |
| /api/naming/suggest {bad-json} | 400 ✓ |
| /api/ziwei/cast year=1700 回归 | 400 ✓ |
| /api/bazi/cast hour=15 回归 | 400 ✓ |
| /api/fengshui/sha SSE | meta + chunk + done ✓ |
| /fengshui title | "八宅命卦 · 家居风水 AI 解读 — 问卦 mingli" (无重复) ✓ |
| 首页 h1 | sr-only h1 存在 ✓ |
| tsc | 0 errors |
| lint | 0 warnings |
| build | ✓ |

### 12.3 Day 16 改动文件

10 改 + 1 新:
- src/app/api/{hexagram,qian,ziwei,bazi,naming}/*/route.ts (5)
- src/app/fengshui/page.tsx (server)
- src/app/fengshui/fengshui-shell-client.tsx (new)
- src/app/home-client.tsx (sr-only h1)
- src/app/yinyuan/page.tsx (title absolute)
- src/lib/seo.ts (pageMetadata absolute + fengshui.title)

---

## 13. 完整 commit 链 (Day 8-16, 11 个 commit)

```
5cb7727 fix(api): 统一 5 个 API 非法 JSON 错误为 400 + SEO/title 修复
a134e39 Day 15: 风水板块 P5 — 八字配合风水 (5 tab 完整闭环)
4f17858 fix(bazi,ziwei): add input range validation (year 1900-2100 + hour 0-11)
969ed9f docs(fengshui): update prompts.ts header comment + HANDOVER-DAY12-13-14
3e03598 Day 14: 风水板块 P3+P4 — 择日 + 煞气识别 (4 tab 完整闭环)
52a6c1d fix(fengshui): commit buildHousePrompt function (Round 2 of Day 13)
acae486 Day 13: 风水板块 P2 — 阳宅分析 (玄空飞星 + 八宅) tab 切换
b583945 Day 12: 风水板块 P1 — 八宅命卦主推 + 合并 Claude Code 主页改动
37b5491 Day 11: 姻缘板块 P1 — 红线测算主推 (复用 calcBazi 引擎)
585a17f Day 10: 登录抽屉化 (右侧收起 + 玄学装饰 + 动画开关) + 清 Claude 死代码
59b88f4 lint: 清 73 个 lint warnings/errors (Day 9d.1)
611ebe8 fix(ziwei): 经度字段 label 错用 form.hour, 改 form.longitude
```

---

## 14. Day 17+ 候选

按优先级:
- **P1 姻缘 P2 追问窗口** (FateTell 范式, 2 轮)
- **P1 流年运势** (八字 + 大运 + 流年, 1 轮)
- **P2 起名 V2** (深度版: 五格详解 + 音韵 + 用神配合)
- **P2 紫微合婚** (双命盘对比)
- **P3 梦境 V2** (图片解梦, 接 vision API)

上线 P0 仍然 hold: 等用户决定.
