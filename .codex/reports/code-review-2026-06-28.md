# mingli 代码审查报告

审查时间: 2026-06-28 15:35 CST  
项目路径: `/Users/chenchao/mingli`  
审查方式: 静态代码审查 + Next 16 本地文档核对 + 运行时 API/UI 验证  
代码状态: 工作区已有未提交/未跟踪改动，本次未修改业务代码

## 基线

- Node: `v22.22.3`
- npm: `10.9.8`
- Next.js: `16.2.9`
- 关键环境变量: 当前 shell 未暴露 `MINIMAX*`、`TURSO*`、`RESEND*`、`STRIPE*`
- 本地 Next 文档已核对:
  - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`
  - `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`
  - `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`
  - `node_modules/next/dist/docs/03-architecture/accessibility.md`
  - `node_modules/next/dist/docs/03-architecture/supported-browsers.md`

## Findings

### P1: 多个基础 API 对非法 JSON 返回 500

影响文件:
- `src/app/api/hexagram/cast/route.ts:10`
- `src/app/api/qian/draw/route.ts:11`
- `src/app/api/ziwei/cast/route.ts:5`
- `src/app/api/bazi/cast/route.ts:8`
- `src/app/api/naming/suggest/route.ts:11`

证据:

```bash
curl -X POST http://localhost:3000/api/bazi/cast \
  -H 'content-type: application/json' \
  --data '{bad-json}'
```

实际结果:

```json
{"error":"Expected property name or '}' in JSON at position 1 (line 1 column 2)"}
```

HTTP 状态为 `500`。同类结果覆盖:

- `/api/hexagram/cast`: `500`
- `/api/qian/draw`: `500`
- `/api/ziwei/cast`: `500`
- `/api/bazi/cast`: `500`
- `/api/naming/suggest`: `500`

影响:

- 客户端错误被归类成服务端错误，影响监控、告警和调用方重试策略。
- 错误信息直接暴露 JSON parser 细节，不严重但没有必要。

建议:

- 将 `await req.json()` 单独包一层 `try/catch`，非法 JSON 返回 `400 {"error":"Invalid JSON"}`。
- 保留后续业务异常的 `500`，不要把 parse error 和内部错误混在同一个 catch 中。

### P2: `/fengshui` 缺少页面级 metadata

影响文件:

- `src/app/fengshui/page.tsx:1`
- `src/app/fengshui/page.tsx:17`
- `src/lib/seo.ts:99`

证据:

- Next 16 本地文档说明 `metadata` 和 `generateMetadata` 只支持 Server Components。
- 当前 `src/app/fengshui/page.tsx` 是 Client Component，不能直接导出 `metadata`。
- 浏览器验证 `/fengshui` 的 title 为站点默认标题，而不是 `src/lib/seo.ts` 已定义的风水 SEO 标题。

影响:

- 风水页 SEO 和分享标题退化，低于其他工具页的一致性。

建议:

- 将 `/fengshui/page.tsx` 改回 Server Component，导出 `metadata = pageMetadata("fengshui")`。
- 将当前交互逻辑移动到独立 `fengshui-shell-client.tsx` 或同类 client entry。

### P2: 首页首屏没有可读 `h1`

影响文件:

- `src/app/home-client.tsx:101`
- `src/app/home-client.tsx:154`

证据:

- 浏览器 DOM 抽查 `/` 返回 `h1: ""`。
- Next accessibility 文档说明路由播报会优先使用 `document.title`，然后查找 `<h1>`，再退回 URL pathname。

影响:

- 对屏幕阅读器和页面语义不够友好。
- 不影响当前功能流程。

建议:

- 在首页首屏加入视觉上符合设计的 `h1`，或使用可访问隐藏文本表达站点主标题。

## 已复核的旧问题

- 紫微 `year=1700`: 已返回 `400 {"error":"year 必须在 1900-2100 之间"}`。
- 紫微 `hour=15`: 已返回 `400 {"error":"hour 必须是 0-11 的时辰支"}`。
- 八字 `year=1700`: 已返回 `400 {"error":"year 必须在 1900-2100 之间"}`。
- 八字 `hour=15`: 已返回 `400 {"error":"hour 必须是 0-11 的时辰支"}`。
- `fengshui/sha` AI 流式: 已确认返回 SSE `meta/chunk/done`。

## 通过项

- `npm run lint`: 通过。
- `npm run build`: 最终通过。首次运行曾出现 Turbopack 导入解析错误，复跑后稳定通过，当前不列为产品缺陷。
- 认证边界:
  - `/api/readings` 未登录返回 `401`。
  - `/api/payment/local-checkout` 未登录返回 `401`。
  - `/api/auth/me` 未登录返回 `200 {"user":null}`，这是常见会话探测接口行为。
- 支付/解锁链路:
  - 邮箱 OTP dev 模式登录成功。
  - 登录态起卦生成 `readingId`。
  - 本地 checkout 生成 `orderId`。
  - 本地 verify 后 reading 变为 `unlocked:true`。

## Git 状态说明

审查时工作区已有改动和未跟踪文件，包括但不限于:

- `src/app/fengshui/page.tsx`
- `src/app/globals.css`
- `src/app/home-client.tsx`
- `src/lib/interpret/*`
- `src/lib/fengshui/*`
- `src/app/api/fengshui/bazi/`
- `.codex/`
- `docs/TEST-PLAN-2026-06-27.md`
- `docs/TEST-REPORT-2026-06-27.md`

本次只新增 `.codex/reports/` 下的报告文件。
