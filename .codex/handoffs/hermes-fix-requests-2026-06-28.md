# 给 Hermes 的修改意见

项目: `/Users/chenchao/mingli`  
依据:
- `.codex/reports/code-review-2026-06-28.md`
- `.codex/reports/functional-test-report-2026-06-28.md`

## P1 必修: 统一非法 JSON 错误为 400

当前 5 个基础接口收到非法 JSON 时返回 `500`，应统一改成 `400 {"error":"Invalid JSON"}`。

涉及文件:
- `src/app/api/hexagram/cast/route.ts`
- `src/app/api/qian/draw/route.ts`
- `src/app/api/ziwei/cast/route.ts`
- `src/app/api/bazi/cast/route.ts`
- `src/app/api/naming/suggest/route.ts`

修改要求:
- 不要把 `await req.json()` 放在包住全业务逻辑的大 `try/catch` 里直接落到 `500`。
- 单独解析 body:
  - parse 失败: `400 Invalid JSON`
  - 参数校验失败: 现有 `400` 文案保持
  - 真实内部错误: 保持 `500`
- 五个接口行为保持一致。

验收命令:

```bash
for ep in \
  /api/hexagram/cast \
  /api/qian/draw \
  /api/ziwei/cast \
  /api/bazi/cast \
  /api/naming/suggest
do
  curl -i -X POST "http://localhost:3000$ep" \
    -H 'content-type: application/json' \
    --data '{bad-json}'
done
```

期望: 全部 HTTP `400`，body 为稳定 JSON 错误，不再暴露 parser 原始异常。

## P2 建议: 恢复 `/fengshui` 页面 metadata

当前 `src/app/fengshui/page.tsx` 是 Client Component，无法按 Next 16 规则导出 page-level `metadata`，浏览器标题退回到站点默认标题。

修改建议:
- 新增或抽出 client shell，例如 `src/app/fengshui/fengshui-shell-client.tsx`。
- `src/app/fengshui/page.tsx` 改回 Server Component:
  - 导入 `pageMetadata`
  - `export const metadata = pageMetadata("fengshui")`
  - 渲染 `<FengshuiShellClient />`
- 保持现有 5 个 tab 行为不变。

验收:
- `npm run build` 通过。
- 浏览器访问 `/fengshui`，`document.title` 应匹配 `src/lib/seo.ts` 中风水页配置。
- 五个 tab 均可切换。

## P2 建议: 首页补语义 h1

当前首页首屏没有可读 `h1`。这不阻塞功能，但对可访问性和语义 SEO 不理想。

修改建议:
- 在 `src/app/home-client.tsx` 首屏加入一个符合设计的 `h1`。
- 如果视觉上不希望展示大标题，可用项目已有样式或 Tailwind 的 visually-hidden/sr-only 方式提供语义标题。
- 不要破坏现有首页进入动画和分类入口。

验收:
- 浏览器访问 `/`，`document.querySelector("h1")?.textContent` 非空。
- 首页首屏视觉和交互保持一致。

## 回归测试要求

完成修改后至少跑:

```bash
npm run lint
npm run build
```

启动本地服务后补测:

```bash
npm run dev
```

重点复测:
- 5 个非法 JSON case 全部为 400。
- `/api/ziwei/cast year=1700` 仍为 400。
- `/api/bazi/cast hour=15` 仍为 400。
- `/api/fengshui/sha` 仍返回 SSE `meta/chunk/done`。
- `/fengshui` 五个 tab 切换正常。
- `/`、`/fengshui` 移动端无文档级横向溢出。

## 不要改的边界

- 不要重构术数算法。
- 不要改 mock AI 文案。
- 不要新增测试框架依赖。
- 不要清理或回退用户已有未提交改动。
- 不要改 `.codex/reports/` 的审查报告，除非需要追加新的验证结果。
