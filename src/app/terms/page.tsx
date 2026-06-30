import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("terms");

export default function TermsPage() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12 prose prose-invert">
      <h1 className="font-heading text-3xl tracking-[-0.02em] mb-6">服务条款</h1>
      <p className="text-sm text-muted-foreground">最后更新: 2026-06-28</p>

      <h2 className="font-heading text-xl mt-8 mb-3">1. 服务说明</h2>
      <p className="text-sm text-foreground/85">
        问卦 mingli (mingli.dev) 是一个东方玄学 + AI 命理解读工具,提供周易六爻、紫微斗数、八字命理、灵签、起名、姻缘、风水、黄历、周公解梦、每日运势等 11 个工具。
        服务面向海外华人群体,以中英双语形式提供。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">2. 免责申明 (重要)</h2>
      <div className="text-sm text-foreground/85 space-y-2 bg-amber-500/10 border border-amber-500/30 rounded-md p-4">
        <p><strong>mingli 的所有解读仅供参考、文化研究和娱乐,不构成任何专业建议。</strong></p>
        <p>包括但不限于:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>不构成医疗、心理、法律、财务、投资、婚恋等专业建议</li>
          <li>AI 解读可能不准确、存在错误,不应作为重大人生决策的唯一依据</li>
          <li>重大决策请咨询专业命理师、心理咨询师、医生、律师等持证专业人士</li>
        </ul>
        <p>使用本服务即表示你理解并接受此免责申明。</p>
      </div>

      <h2 className="font-heading text-xl mt-8 mb-3">3. 使用规则</h2>
      <p className="text-sm text-foreground/85">你同意不会:</p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-foreground/85">
        <li>将本服务用于任何非法目的</li>
        <li>通过自动化脚本大量抓取 AI 解读(违反 rate limit)</li>
        <li>尝试绕过付费墙(如重复注册新账号)</li>
        <li>上传违法、暴力、色情、骚扰等内容</li>
        <li>散布 AI 解读的虚假信息误导他人</li>
      </ul>

      <h2 className="font-heading text-xl mt-8 mb-3">4. 知识产权</h2>
      <p className="text-sm text-foreground/85">
        本服务的代码、UI 设计、品牌商标归 mingli 所有。
        你输入的命理数据归你所有 — 我们不会出售或公开。
        AI 生成的解读内容归你个人使用,不应用于商业再分发。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">5. 付费与退款</h2>
      <p className="text-sm text-foreground/85">
        当前为本地 mock 付费墙(无真实支付)。
        上线真 Stripe 后: 7 天内未使用的解读可申请全额退款。已下载的解读不退款。
        价格: ¥9.9 试读扩展 / ¥29.9 完整解读。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">6. 服务变更与终止</h2>
      <p className="text-sm text-foreground/85">
        我们保留随时修改或终止服务的权利。重大变更会提前 30 天通知已注册用户。
        终止服务后,数据按隐私政策保留 90 天供导出,之后永久删除。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">7. 争议解决</h2>
      <p className="text-sm text-foreground/85">
        本条款适用美国加州法律。争议优先协商,协商不成提交加州仲裁。
        你作为消费者仍享有当地法律赋予的所有权利。
      </p>

      <h2 className="font-heading text-xl mt-8 mb-3">8. 联系</h2>
      <p className="text-sm text-foreground/85">
        服务相关: <a href="mailto:support@mingli.dev" className="underline">support@mingli.dev</a>
      </p>
    </main>
  );
}
