import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("terms");

const SUPPORT_EMAIL = "help@mingli.dev";

export default function TermsPage() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12 prose prose-invert">
      <h1 className="mb-6 font-heading text-3xl tracking-[-0.02em]">服务条款</h1>
      <p className="text-sm text-muted-foreground">最后更新: 2026-07-07</p>

      <p className="text-sm leading-7 text-foreground/85">
        欢迎使用问卦 mingli（mingli.dev）。在注册、登录、浏览、订阅或使用本网站任何功能前，请仔细阅读本服务条款。
        你继续使用本服务，即表示你已理解并同意本条款。
      </p>

      <h2 className="mt-8 font-heading text-xl">1. 签约主体与联系方式</h2>
      <p className="text-sm leading-7 text-foreground/85">
        本服务由 Mingli / mingli.dev 项目运营方（以下简称“我们”）提供，服务网站为
        <a className="mx-1 underline" href="https://mingli.dev">https://mingli.dev</a>。
        如需咨询账户、订阅、退款、数据或合规事项，请联系专属客服邮箱
        <a className="ml-1 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>。
      </p>

      <h2 className="mt-8 font-heading text-xl">2. 产品与服务内容</h2>
      <p className="text-sm leading-7 text-foreground/85">
        问卦 mingli 是东方玄学与 AI 解读工具，提供周易金钱卦、灵签、紫微斗数、八字命理、起名、姻缘、风水、黄历、解梦、每日运势等功能。
        本服务以文化研究、娱乐参考和个人记录为目的，部分功能可能需要注册、登录、消耗 AI credit 或订阅 Pro 后使用。
      </p>

      <h2 className="mt-8 font-heading text-xl">3. 账户与使用规则</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>你应提供真实、可联系的登录信息，并妥善保管自己的登录设备、邮箱和第三方登录账户。</li>
        <li>你不得冒用他人身份、出售或转让账户、批量注册账户、绕过额度或订阅限制。</li>
        <li>你不得通过脚本、爬虫、压测、逆向工程等方式干扰网站正常运行或批量抓取内容。</li>
        <li>你不得输入、上传或传播违法、侵权、骚扰、仇恨、色情、暴力、诈骗或其他不适当内容。</li>
        <li>你应自行判断 AI 生成内容的适用性，不得将其用于误导他人或替代专业判断。</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">4. 收费标准与计费周期</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>新注册用户通常可获得 5 个 AI credit，有效期以页面展示为准；每日签到通常增加 2 个 credit。基础浏览、基础排盘和公开页面不消耗 credit。</li>
        <li>未订阅用户使用 AI 深度解读时，通常每次消耗 1 个 AI credit，具体扣费提示以页面展示为准。</li>
        <li>Pro Monthly 当前价格为 USD 4.99 / 月。订阅有效期内，支持的 AI 解读功能不再按次扣除 credit。</li>
        <li>订阅为按月计费，账单周期、币种、税费、支付方式和最终金额以支付页面展示及支付服务商确认为准。</li>
        <li>订阅支付由 Waffo Pancake 或其合作支付机构处理。我们不会直接保存完整银行卡号、信用卡号、CVV 或支付密码。</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">5. 续费、取消与退款政策</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>订阅可能按月自动续费，具体以支付页面、订阅管理页或支付服务商提示为准。</li>
        <li>你可以在订阅管理入口或通过客服邮箱申请协助取消。取消后，已开通的当前订阅周期通常可继续使用至周期结束。</li>
        <li>除适用法律强制要求、重复扣费、系统错误扣费、付款成功但订阅未开通等情形外，已开始的订阅周期原则上不做按比例退款。</li>
        <li>如遇重复扣费、无法开通、严重技术故障导致无法使用等问题，请在发现后 7 日内通过 {SUPPORT_EMAIL} 联系我们。我们会核验订单并视情况退款、补发权益或延长服务期。</li>
        <li>因用户违反本条款导致账号被限制或终止的，已支付费用可能不予退还，法律另有强制规定的除外。</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">6. 免责声明</h2>
      <div className="space-y-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-foreground/85">
        <p><strong>问卦 mingli 的所有内容仅供文化研究、娱乐和个人参考，不构成任何专业建议。</strong></p>
        <p>
          AI 解读和命理结果可能存在错误、不完整、延迟或不适用于你的具体情况。任何关于医疗、心理、法律、财务、投资、婚恋、就业、移民、房产等重大事项的决定，
          都应咨询具备资质的专业人士，并由你自行承担最终决策责任。
        </p>
      </div>

      <h2 className="mt-8 font-heading text-xl">7. 知识产权</h2>
      <p className="text-sm leading-7 text-foreground/85">
        本网站的品牌、界面设计、代码、数据库结构、排盘逻辑、文案和视觉资产归我们或相应权利人所有。
        你输入的问题、生辰信息和个人资料归你所有；你可以在个人范围内使用为你生成的解读内容，但不得批量复制、出售、抓取、再训练模型或以混淆来源的方式商业分发。
      </p>

      <h2 className="mt-8 font-heading text-xl">8. 责任限制</h2>
      <p className="text-sm leading-7 text-foreground/85">
        在适用法律允许的最大范围内，我们不对因使用或无法使用本服务产生的间接损失、利润损失、数据丢失、业务中断、情绪损害、决策损失或第三方索赔承担责任。
        如依法必须承担责任，我们对同一事件的累计赔偿责任以你在争议发生前 3 个月内实际向本服务支付的金额为上限；免费用户的赔偿上限为 USD 10。
      </p>

      <h2 className="mt-8 font-heading text-xl">9. 违约处置措施</h2>
      <p className="text-sm leading-7 text-foreground/85">
        如你违反本条款或存在安全、欺诈、滥用风险，我们可视情况采取提示整改、限制功能、暂停 AI 调用、冻结或终止账户、删除违法违规内容、拒绝退款、保留证据并向主管机关或权利人披露必要信息等措施。
      </p>

      <h2 className="mt-8 font-heading text-xl">10. 服务变更与终止</h2>
      <p className="text-sm leading-7 text-foreground/85">
        我们可能因产品迭代、合规要求、供应商调整或安全原因变更、暂停或终止部分功能。对已付费且仍在有效期内的核心订阅权益，我们会尽合理努力提供替代方案、延期或按本条款处理退款。
      </p>

      <h2 className="mt-8 font-heading text-xl">11. 法律管辖与争议解决</h2>
      <p className="text-sm leading-7 text-foreground/85">
        本条款适用美国加利福尼亚州法律，但不影响消费者所在地法律赋予你的强制性权利。争议应优先通过友好协商解决；协商不成的，提交服务运营方所在地有管辖权的法院或仲裁机构处理。
      </p>

      <h2 className="mt-8 font-heading text-xl">12. 联系我们</h2>
      <p className="text-sm leading-7 text-foreground/85">
        服务、订阅、退款、账户或条款相关问题，请联系
        <a className="ml-1 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>。
      </p>
    </main>
  );
}
