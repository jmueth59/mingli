import type { NextConfig } from "next";

function securityHeaders(isProd: boolean, frameAncestors: "'none'" | "'self'" = "'none'") {
  return [
    // 防 clickjacking — 默认不允许 iframe 嵌入；引导页动画文件会单独覆盖为 SAMEORIGIN。
    { key: "X-Frame-Options", value: frameAncestors === "'self'" ? "SAMEORIGIN" : "DENY" },
    // 防 MIME sniffing
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Referrer 严格
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // 权限策略 — 关掉危险 API
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    },
    // HSTS — HTTPS 强制 (生产才开, dev 会破坏 HMR)
    ...(isProd
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
        ]
      : []),
    // CSP — 内容安全策略 (允许 inline style/scripts 给引导动画与 Tailwind)
    {
      key: "Content-Security-Policy",
      value: [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        // 引导页 bagua 动画需要 blob: workers
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        // 引导页 iframe 加载 prototypes
        "frame-src 'self'",
        "font-src 'self' data:",
        // MiniMax / Resend
        "connect-src 'self' https://api.minimax.io https://api.minimaxi.chat https://api.resend.com",
        "form-action 'self'",
        "base-uri 'self'",
        `frame-ancestors ${frameAncestors}`,
      ].join("; "),
    },
  ];
}

const nextConfig: NextConfig = {
  // 关掉开发模式的浮窗(N 圆圈 + dev tools 按钮)
  devIndicators: false,
  // [DEV ONLY] 允许用 127.0.0.1 访问 dev 资源 (HMR 不会按跨域屏蔽导致 hydrate 卡死)
  //   生产 build 不生效,部署到 Vercel 后这个字段被忽略
  //   如果用户从局域网 / 隧道 (ngrok / cloudflared) 访问 dev,把对应 host 也加进来
  allowedDevOrigins: ["127.0.0.1"],
  // API body size limit — 防 DoS / 滥用 (1MB 默认太大, 500kb 够用)
  experimental: {
    serverActions: { bodySizeLimit: "500kb" },
  },
  // P0 #2 — 全局安全 headers (CSP/HSTS/X-Frame-Options/...)
  // ⚠️ 顺序敏感: Next.js 对同一路径的同名 header 以后匹配规则为准,
  // 因此 /prototypes/* 例外必须放在 /:path* 后面覆盖全局 DENY。
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    return [
      {
        source: "/:path*",
        headers: securityHeaders(isProd),
      },
      {
        source: "/prototypes/:path*",
        headers: securityHeaders(isProd, "'self'"),
      },
    ];
  },
};

export default nextConfig;
