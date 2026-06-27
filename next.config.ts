import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 关掉开发模式的浮窗(N 圆圈 + dev tools 按钮)
  devIndicators: false,
  // [DEV ONLY] 允许用 127.0.0.1 访问 dev 资源 (HMR 不会按跨域屏蔽导致 hydrate 卡死)
  //   生产 build 不生效,部署到 Vercel 后这个字段被忽略
  //   如果用户从局域网 / 隧道 (ngrok / cloudflared) 访问 dev,把对应 host 也加进来
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
