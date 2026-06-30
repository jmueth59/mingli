# Hermes 交接 — Vercel 引导页 iframe 破损问题

日期: 2026-06-30  
项目: `/Users/chenchao/mingli`  
相关线上地址: `https://mingli-beige.vercel.app/`

---

## 1. 线上现象

用户截图显示:

- 引导页右侧登录抽屉正常显示。
- 左侧本应显示八卦动画的位置变成大面积灰底。
- 中央出现浏览器的破损文件图标。

这不是 React 页面崩溃，也不是动画 HTML 文件不存在，而是 iframe 内容被浏览器安全策略拒绝加载。

---

## 2. 根因

引导页 `/` 使用 iframe 加载:

```tsx
<iframe src="/prototypes/bagua-heart.html" />
```

线上检查 `https://mingli-beige.vercel.app/prototypes/bagua-heart.html` 时，响应 header 包含:

```http
X-Frame-Options: DENY
Content-Security-Policy: ... frame-ancestors 'none'
```

这两个 header 的含义:

- `X-Frame-Options: DENY`: 禁止任何页面用 iframe 嵌入该资源。
- `frame-ancestors 'none'`: CSP 层面也禁止任何父页面嵌入。

所以即使 iframe 是同源的 `/prototypes/bagua-heart.html`，浏览器仍会拒绝渲染，最终显示破损图标。

---

## 3. 已做修复

修改文件:

- `next.config.ts`

修复方式:

1. 抽出 `securityHeaders(isProd, frameAncestors)` 统一生成安全 header。
2. 全站默认仍保持严格防 iframe:

```http
X-Frame-Options: DENY
Content-Security-Policy: ... frame-ancestors 'none'
```

3. 单独为 `/prototypes/:path*` 覆盖为允许同源嵌入:

```http
X-Frame-Options: SAMEORIGIN
Content-Security-Policy: ... frame-ancestors 'self'
```

这样只有本站自己的引导页可以嵌入动画文件，其它页面仍保留 clickjacking 防护。

不要把全站 `X-Frame-Options` 直接去掉，也不要把全站 `frame-ancestors` 改成 `self`。这个例外只应该作用在 `/prototypes/:path*`。

---

## 4. 验证结果

已执行:

```bash
npm run build
```

结果:

- 构建通过。
- 仅有 Next 16 的 `middleware` 命名弃用警告，不影响本问题。

本地生产服务验证:

```bash
npx next start -p 3017
curl -I http://localhost:3017/
curl -I http://localhost:3017/prototypes/bagua-heart.html
```

期望 header:

`/`:

```http
X-Frame-Options: DENY
Content-Security-Policy: ... frame-ancestors 'none'
```

`/prototypes/bagua-heart.html`:

```http
X-Frame-Options: SAMEORIGIN
Content-Security-Policy: ... frame-ancestors 'self'
```

Playwright 验证:

- `/` 页面 iframe 已加载。
- iframe URL 命中 `/prototypes/bagua-heart.html`。
- iframe 内有 `canvas`。
- 控制台无 iframe 安全策略错误。

---

## 5. 部署后验收

重新部署 Vercel 后，检查:

```bash
curl -I https://mingli-beige.vercel.app/prototypes/bagua-heart.html
```

必须看到:

```http
X-Frame-Options: SAMEORIGIN
Content-Security-Policy: ... frame-ancestors 'self'
```

然后打开:

```text
https://mingli-beige.vercel.app/
```

验收标准:

- 左侧不再是灰底破损图标。
- 八卦动画正常显示。
- 右侧注册 / 登录抽屉仍正常。
- 点击游客模式后能进入 `/home`。
- 未登录游客模式下功能入口仍被灰化并触发注册提示。

---

## 6. 额外注意

之前另一个 URL:

```text
https://mingli-ai1cehdcp-svenshop.vercel.app/
```

返回过 Vercel SSO 跳转:

```http
302 -> https://vercel.com/sso-api
```

那是 Vercel Deployment Protection / SSO 访问保护问题，和这次灰底破损图标不是同一个问题。

本次截图中的 `mingli-beige.vercel.app` 可以公开访问，问题明确是 iframe header 拦截。
