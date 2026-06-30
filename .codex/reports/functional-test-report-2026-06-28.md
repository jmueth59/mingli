# mingli 功能测试报告

测试时间: 2026-06-28 15:35 CST  
测试对象: `/Users/chenchao/mingli`  
服务地址: `http://localhost:3000`  
测试模式: 本地 dev server + mock AI fallback  
测试备注: 测试写入了本地开发库 `mingli.db`，包括用户、reading、order 测试数据；该数据库被 `.gitignore` 忽略。

## 命令结果

| 命令 | 结果 |
| --- | --- |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run dev` | PASS, `http://localhost:3000` |

## 页面可达性

| 页面 | 状态 |
| --- | --- |
| `/` | 200 |
| `/hexagram` | 200 |
| `/qian` | 200 |
| `/ziwei` | 200 |
| `/bazi` | 200 |
| `/naming` | 200 |
| `/yinyuan` | 200 |
| `/dream` | 200 |
| `/huangli` | 200 |
| `/daily` | 200 |
| `/fengshui` | 200 |
| `/my` | 200 |
| `/pay/not-an-order` | 307 |
| `/not-exist` | 404 |

## API 结果

### 结构化 API

| Case | 结果 |
| --- | --- |
| `POST /api/hexagram/cast` 正常问题 | 200, 返回卦象、爻辞、`readingId` |
| `POST /api/hexagram/cast` 空问题 | 400 |
| `POST /api/qian/draw` 正常问题 | 200, 返回签诗、`readingId` |
| `POST /api/qian/draw` 空问题 | 400 |
| `POST /api/ziwei/cast` 正常生日 | 200, 返回 12 宫命盘 |
| `POST /api/ziwei/cast` `year=1700` | 400 |
| `POST /api/ziwei/cast` `hour=15` | 400 |
| `POST /api/bazi/cast` 正常生日 | 200, 返回四柱、日主、喜忌 |
| `POST /api/bazi/cast` `year=1700` | 400 |
| `POST /api/bazi/cast` `hour=15` | 400 |
| `POST /api/naming/suggest` 正常输入 | 200, 返回 3 个候选名 |
| `POST /api/naming/suggest` 空姓氏 | 400 |
| `GET /api/huangli?date=2026-06-28` | 200 |
| `GET /api/huangli?date=2026/06/28` | 400 |

### 风水 API

| Case | 结果 |
| --- | --- |
| `POST /api/fengshui/bazhai` 正常输入 | 200, SSE `meta/chunk/done` |
| `POST /api/fengshui/house` 中文方位正常输入 | 200, SSE `meta/chunk/done` |
| `POST /api/fengshui/house` 坐山传 `"坎"` | 400, 该 API 接受 8 方位中文值 |
| `POST /api/fengshui/date` 正常日期范围 | 200, SSE `meta/chunk/done` |
| `POST /api/fengshui/date` 日期倒序 | 400 |
| `POST /api/fengshui/sha` 正常描述 | 200, SSE `meta/chunk/done`, 命中路冲煞+横梁压床 |
| `POST /api/fengshui/sha` 描述过短 | 400 |
| `POST /api/fengshui/bazi` 正常输入 | 200, SSE `meta/chunk/done` |
| `POST /api/fengshui/bazi` `year=1700` | 400 |

### AI/SSE API

| API | 结果 |
| --- | --- |
| `/api/interpret` | 200, `meta/chunk/done` |
| `/api/qian/interpret` | 200, `meta/chunk/done` |
| `/api/bazi/interpret` 使用真实 `bazi/cast` payload | 200, `meta/chunk/done` |
| `/api/naming/interpret` | 200, `meta/chunk/done` |
| `/api/dream/interpret` | 200, `meta/chunk/done` |
| `/api/yinyuan/red` | 200, `meta/chunk/done` |
| `/api/fengshui/*` 流式接口 | 200, `meta/chunk/done` |

说明: 使用简化伪造 payload 调 `/api/bazi/interpret` 会返回 SSE `error`，但使用真实 `/api/bazi/cast` 输出作为 payload 后通过，因此不计为产品缺陷。

### 认证、存档、支付

| Case | 结果 |
| --- | --- |
| `GET /api/auth/me` 未登录 | 200, `{"user":null}` |
| `GET /api/readings` 未登录 | 401 |
| `POST /api/payment/local-checkout` 未登录 | 401 |
| `POST /api/auth/email/request` dev 模式 | 200, 返回 `devCode` |
| `POST /api/auth/email/verify` | 200, 设置 `mingli_session` cookie |
| 登录后 `POST /api/hexagram/cast` | 200, 生成登录用户 reading |
| `POST /api/payment/local-checkout` | 200, 生成本地订单 |
| `POST /api/payment/local-verify/[orderId]` | 200, 订单 paid, reading unlocked |
| 登录后 `GET /api/readings` | 200, 返回已解锁 reading |

## 非法 JSON 覆盖

| API | 结果 |
| --- | --- |
| `/api/hexagram/cast` | 500 |
| `/api/qian/draw` | 500 |
| `/api/ziwei/cast` | 500 |
| `/api/bazi/cast` | 500 |
| `/api/naming/suggest` | 500 |
| `/api/fengshui/bazhai` | 400 |
| `/api/fengshui/house` | 400 |
| `/api/fengshui/date` | 400 |
| `/api/fengshui/sha` | 400 |
| `/api/fengshui/bazi` | 400 |
| `/api/yinyuan/red` | 400 |
| `/api/dream/interpret` | 400 |
| `/api/interpret` | 400 |
| `/api/qian/interpret` | 400 |
| `/api/bazi/interpret` | 400 |
| `/api/naming/interpret` | 400 |

结论: 基础 cast/suggest API 的非法 JSON 状态码需要统一为 400。

## 浏览器 UI 验证

桌面视口:

- 12 个主页面均加载成功。
- 页面均有 `main`。
- 捕获到的页面控制台 error 为空。
- 未发现文档级水平溢出。

关键交互:

- `/hexagram`: 输入问题并点击起卦成功，出现卦象、爻辞、AI 试读、解锁按钮。
- `/qian`: 输入问题并点击求签成功，出现签号、签诗、传统解读、AI 解签按钮。
- `/fengshui`: 点击“④ 煞气识别”成功切换 tab，显示煞气描述输入和识别按钮。

移动视口 `390x844`:

- 12 个主页面均无文档级水平溢出。
- 首页底部横向导航和风水 tab 存在横向滚动项目，这是当前设计形态，不计为布局失败。
- `/fengshui` 第 5 个 tab 在首屏右侧露出，但容器 `overflow-x-auto`，可横向滚动访问。

## 总结

整体结果: 部分通过。

阻塞级问题: 无。  
主要待修复: 5 个基础 API 非法 JSON 返回 500。  
低优先级优化: `/fengshui` metadata、首页 `h1`。

建议优先级:

1. 统一基础 API JSON parse 错误为 400。
2. 拆分 `/fengshui` server page + client shell，恢复 page-level metadata。
3. 给首页补一个语义 `h1`。
