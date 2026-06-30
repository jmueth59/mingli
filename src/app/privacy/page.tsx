import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("privacy");

export default function PrivacyPage() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12 prose prose-invert">
      <h1 className="font-heading text-3xl tracking-[-0.02em] mb-6">隐私政策</h1>
      <p className="text-sm text-muted-foreground">最后更新: 2026-06-28</p>

      <h2 className="font-heading text-xl mt-8 mb-3">1. 我们收集什么</h2>
      <ul className="list-disc pl-6 space-y-2 text-sm text-foreground/85">
        <li><strong>邮箱地址</strong>: 注册 / 邮箱验证码登录时收集,用于身份验证和重要通知。</li>
        <li><strong>微信 OpenID / UnionID</strong>: 微信扫码登录时由微信官方提供,我们仅用于登录验证,不获取你的好友列表、聊天等数据。</li>
        <li><strong>命理问题与解读</strong>: 你输入的八字/紫微/起卦问题 + AI 生成的解读内容,保存在我们的数据库中,用于历史回看。</li>
        <li><strong>使用日志</strong>: IP 地址、浏览器 User-Agent,用于安全和反滥用(防暴力/防 spam)。</li>
      </ul>

      <h2 className="font-heading text-xl mt-8 mb-3">2. 我们不收集什么</h2>
      <ul className="list-disc pl-6 space-y-2 text-sm text-foreground/85">
        <li>不收集你的真实姓名、地址、电话号码(除非你主动填在问题里)。</li>
        <li>不读你的通讯录 / 相册 / 位置。</li>
        <li>不出售你的数据给第三方。</li>
      </ul>

      <h2 className="font-heading text-xl mt-8 mb-3">3. 数据存储与安全</h2>
      <p className="text-sm text-foreground/85">
        数据存储在 <strong>Turso (libSQL)</strong> 加密数据库中,服务器位于美国/欧洲(用户就近分配)。
        数据库连接强制 TLS。session token 用 256 位加密随机数生成。
        支付信息由 Stripe 独立处理(我们不存信用卡号)。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">4. 第三方服务</h2>
      <ul className="list-disc pl-6 space-y-2 text-sm text-foreground/85">
        <li><strong>MiniMax</strong>: AI 解读调用,内容只包含你输入的命理数据 + 通用 prompt。</li>
        <li><strong>Resend</strong>: 邮件发送(验证码、解读送达通知)。</li>
        <li><strong>Cloudflare</strong>: CDN + DNS,记录访问日志(30 天)。</li>
        <li><strong>Vercel</strong>: 应用托管,记录 serverless 函数日志。</li>
      </ul>

      <h2 className="font-heading text-xl mt-8 mb-3">5. 你的权利</h2>
      <ul className="list-disc pl-6 space-y-2 text-sm text-foreground/85">
        <li><strong>查看</strong>: 登录后到 <a href="/my" className="underline">/my</a> 查看所有你的历史解读。</li>
        <li><strong>删除</strong>: 发送邮件到 <code>privacy@mingli.dev</code>,我们会 7 天内删除你的全部数据。</li>
        <li><strong>导出</strong>: 同上,可要求 JSON 导出。</li>
      </ul>

      <h2 className="font-heading text-xl mt-8 mb-3">6. 政策变更</h2>
      <p className="text-sm text-foreground/85">
        政策有重大变更时,会在首页顶部横幅提示 7 天,然后更新本页面&quot;最后更新&quot;日期。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">7. 联系</h2>
      <p className="text-sm text-foreground/85">
        隐私相关问题: <a href="mailto:privacy@mingli.dev" className="underline">privacy@mingli.dev</a>
      </p>
    </main>
  );
}
