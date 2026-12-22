"use client";

import { toTraditional, useLang } from "@/lib/i18n";

const SUPPORT_EMAIL = "help@mingli.dev";

// 法律页三语呈现：zh 为原文，en 为逐节对应翻译（不增删条款），
// zh-TW 暂由 toTraditional(zh) 自动繁化；法律文本的繁体人工核校列为后续事项。
// 第 4 节中推广奖励、深度报告计费与 AI 失败退点三条为补齐已实施规则的披露，待用户确认后生效口径。
export default function TermsClient() {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;

  return (
    <main className="container mx-auto max-w-3xl px-4 py-12 prose prose-invert">
      <h1 className="mb-6 font-heading text-3xl tracking-[-0.02em]">{c("服务条款", "Terms of Service")}</h1>
      <p className="text-sm text-muted-foreground">{c("最后更新: 2026-12-22", "Last updated: December 22, 2026")}</p>

      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "欢迎使用问卦 mingli（mingli.dev）。在注册、登录、浏览、订阅或使用本网站任何功能前，请仔细阅读本服务条款。你继续使用本服务，即表示你已理解并同意本条款。",
          "Welcome to Wen Gua mingli (mingli.dev). Please read these Terms of Service carefully before registering, signing in, browsing, subscribing, or using any feature of this website. By continuing to use the service, you indicate that you have understood and agree to these Terms.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("1. 签约主体与联系方式", "1. Contracting Party and Contact")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "本服务由 Mingli / mingli.dev 项目运营方（以下简称“我们”）提供，服务网站为",
          "This service is provided by the operator of the Mingli / mingli.dev project (\"we\", \"us\", or \"our\"), and the service website is",
        )}
        <a className="mx-1 underline" href="https://mingli.dev">https://mingli.dev</a>
        {c(
          "。如需咨询账户、订阅、退款、数据或合规事项，请联系专属客服邮箱",
          ". For questions about accounts, subscriptions, refunds, data, or compliance, please contact our dedicated support email",
        )}
        <a className="ml-1 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        {c("。", ".")}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("2. 产品与服务内容", "2. Product and Service")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "问卦 mingli 是东方玄学与 AI 解读工具，提供周易金钱卦、灵签、紫微斗数、八字命理、起名、姻缘、风水、黄历、解梦、每日运势等功能。本服务以文化研究、娱乐参考和个人记录为目的，部分功能可能需要注册、登录、消耗 AI credit 或订阅 Pro 后使用。",
          "Wen Gua mingli is an Eastern metaphysics and AI reading tool offering features such as I Ching coin divination, fortune sticks, Zi Wei Dou Shu, Ba Zi, name suggestions, relationships, feng shui, the Chinese almanac, dream reflection, and daily fortunes. The service is intended for cultural study, entertainment reference, and personal records. Some features may require registration, sign-in, AI credits, or a Pro subscription.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("3. 账户与使用规则", "3. Accounts and Rules of Use")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>{c("你应提供真实、可联系的登录信息，并妥善保管自己的登录设备、邮箱和第三方登录账户。", "You must provide accurate, reachable sign-in information and keep your sign-in devices, email, and third-party sign-in accounts secure.")}</li>
        <li>{c("你不得冒用他人身份、出售或转让账户、批量注册账户、绕过额度或订阅限制。", "You must not impersonate others, sell or transfer your account, register accounts in bulk, or circumvent credit or subscription limits.")}</li>
        <li>{c("你不得通过脚本、爬虫、压测、逆向工程等方式干扰网站正常运行或批量抓取内容。", "You must not interfere with the normal operation of the website or scrape content in bulk through scripts, crawlers, load testing, reverse engineering, or similar means.")}</li>
        <li>{c("你不得输入、上传或传播违法、侵权、骚扰、仇恨、色情、暴力、诈骗或其他不适当内容。", "You must not enter, upload, or disseminate content that is unlawful, infringing, harassing, hateful, pornographic, violent, fraudulent, or otherwise inappropriate.")}</li>
        <li>{c("你应自行判断 AI 生成内容的适用性，不得将其用于误导他人或替代专业判断。", "You must judge the suitability of AI-generated content for yourself and must not use it to mislead others or as a substitute for professional judgment.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("4. 收费标准与计费周期", "4. Fees and Billing Period")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>{c("新注册用户通常可获得 5 个 AI credit，有效期以页面展示为准；每日签到通常增加 2 个 credit。基础浏览、基础排盘和公开页面不消耗 credit。", "Newly registered users typically receive 5 AI credits, with the validity period as shown on the page; daily check-in typically adds 2 credits. Basic browsing, basic chart casting, and public pages do not consume credits.")}</li>
        <li>{c("未订阅用户使用 AI 深度解读时，通常每次消耗 1 个 AI credit，具体扣费提示以页面展示为准。", "Users without a subscription typically consume 1 AI credit each time they use an AI in-depth reading; the specific charge notice shown on the page prevails.")}</li>
        {/* 新增披露（补齐已实施规则，待用户确认）：推广奖励 */}
        <li>{c("通过你的推广链接注册的新用户完成注册时，你通常可获得 10 个 credit；该用户订阅 Pro 时，你通常可再获得 20 个 credit。推广奖励的发放条件与有效期以页面展示为准。", "When a new user who registers through your referral link completes registration, you typically receive 10 credits; when that user subscribes to Pro, you typically receive a further 20 credits. The conditions and validity period for referral rewards are as shown on the page.")}</li>
        {/* 新增披露（补齐已实施规则，待用户确认）：深度报告计费 */}
        <li>{c("紫微深度报告的完整流程（八字分析、紫微分析与综合报告）通常共消耗 3 个 credit，每一步消耗 1 个；只运行其中部分步骤时，按实际运行的步骤计。Pro 订阅有效期内，深度报告不按次扣除 credit。", "The complete Zi Wei in-depth report flow (Ba Zi analysis, Zi Wei analysis, and the combined report) typically consumes 3 credits in total, 1 credit per step; if you run only some of the steps, you are charged for the steps actually run. During an active Pro subscription, in-depth reports are not charged per use.")}</li>
        {/* 新增披露（补齐已实施规则，待用户确认）：AI 失败自动退点 */}
        <li>{c("AI 解读因系统或服务商原因生成失败且未交付结果时，本次已扣除的 credit 通常会自动退回你的账户。", "If an AI reading fails to generate due to a system or provider issue and no result is delivered, the credit deducted for that attempt will typically be automatically returned to your account.")}</li>
        <li>{c("Pro Monthly 当前价格为 USD 4.99 / 月。订阅有效期内，支持的 AI 解读功能不再按次扣除 credit。", "Pro Monthly is currently priced at USD 4.99 per month. During the subscription period, supported AI reading features are not charged per use.")}</li>
        <li>{c("订阅为按月计费，账单周期、币种、税费、支付方式和最终金额以支付页面展示及支付服务商确认为准。", "Subscriptions are billed monthly. The billing cycle, currency, taxes, payment method, and final amount are as shown on the payment page and confirmed by the payment provider.")}</li>
        <li>{c("订阅支付由 Waffo Pancake 或其合作支付机构处理。我们不会直接保存完整银行卡号、信用卡号、CVV 或支付密码。", "Subscription payments are processed by Waffo Pancake or its partner payment institutions. We do not directly store full bank card numbers, credit card numbers, CVV codes, or payment passwords.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("5. 续费、取消与退款政策", "5. Renewal, Cancellation, and Refunds")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>{c("订阅可能按月自动续费，具体以支付页面、订阅管理页或支付服务商提示为准。", "Subscriptions may renew automatically each month, as indicated on the payment page, the subscription management page, or by the payment provider.")}</li>
        <li>{c("你可以在订阅管理入口或通过客服邮箱申请协助取消。取消后，已开通的当前订阅周期通常可继续使用至周期结束。", "You may cancel through the subscription management entry point or request assistance via the support email. After cancellation, the current subscription period already activated typically remains usable until the end of that period.")}</li>
        <li>{c("除适用法律强制要求、重复扣费、系统错误扣费、付款成功但订阅未开通等情形外，已开始的订阅周期原则上不做按比例退款。", "Except where required by applicable law, or in cases such as duplicate charges, erroneous system charges, or successful payment without subscription activation, subscription periods that have already begun are in principle not refunded on a pro-rata basis.")}</li>
        <li>
          {c("如遇重复扣费、无法开通、严重技术故障导致无法使用等问题，请在发现后 7 日内通过 ", "If you encounter duplicate charges, failure to activate, serious technical faults that prevent use, or similar problems, please contact us within 7 days of discovering the issue at ")}
          {SUPPORT_EMAIL}
          {c(" 联系我们。我们会核验订单并视情况退款、补发权益或延长服务期。", ". We will verify the order and, as appropriate, issue a refund, reissue benefits, or extend the service period.")}
        </li>
        <li>{c("因用户违反本条款导致账号被限制或终止的，已支付费用可能不予退还，法律另有强制规定的除外。", "If an account is restricted or terminated because the user violated these Terms, fees already paid may not be refunded, except where mandatory law provides otherwise.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("6. 免责声明", "6. Disclaimer")}</h2>
      <div className="space-y-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-foreground/85">
        <p><strong>{c("问卦 mingli 的所有内容仅供文化研究、娱乐和个人参考，不构成任何专业建议。", "All content on Wen Gua mingli is for cultural study, entertainment, and personal reference only and does not constitute professional advice of any kind.")}</strong></p>
        <p>
          {c(
            "AI 解读和命理结果可能存在错误、不完整、延迟或不适用于你的具体情况。任何关于医疗、心理、法律、财务、投资、婚恋、就业、移民、房产等重大事项的决定，都应咨询具备资质的专业人士，并由你自行承担最终决策责任。",
            "AI readings and metaphysical results may contain errors, be incomplete or delayed, or be unsuitable for your specific circumstances. Decisions on major matters such as medical care, mental health, law, finance, investment, relationships and marriage, employment, immigration, or real estate should be made in consultation with qualified professionals, and you bear sole responsibility for your final decisions.",
          )}
        </p>
      </div>

      <h2 className="mt-8 font-heading text-xl">{c("7. 知识产权", "7. Intellectual Property")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "本网站的品牌、界面设计、代码、数据库结构、排盘逻辑、文案和视觉资产归我们或相应权利人所有。你输入的问题、生辰信息和个人资料归你所有；你可以在个人范围内使用为你生成的解读内容，但不得批量复制、出售、抓取、再训练模型或以混淆来源的方式商业分发。",
          "The brand, interface design, code, database structure, chart-casting logic, copy, and visual assets of this website belong to us or the respective rights holders. The questions, birth information, and personal data you enter belong to you; you may use readings generated for you for personal purposes, but you must not copy them in bulk, sell them, scrape them, use them to train models, or distribute them commercially in a way that obscures their source.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("8. 责任限制", "8. Limitation of Liability")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "在适用法律允许的最大范围内，我们不对因使用或无法使用本服务产生的间接损失、利润损失、数据丢失、业务中断、情绪损害、决策损失或第三方索赔承担责任。如依法必须承担责任，我们对同一事件的累计赔偿责任以你在争议发生前 3 个月内实际向本服务支付的金额为上限；免费用户的赔偿上限为 USD 10。",
          "To the maximum extent permitted by applicable law, we are not liable for indirect losses, lost profits, data loss, business interruption, emotional harm, decision losses, or third-party claims arising from the use of or inability to use this service. If we are legally required to bear liability, our aggregate liability for the same event is capped at the amount you actually paid for this service in the 3 months before the dispute arose; for free users, the cap is USD 10.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("9. 违约处置措施", "9. Measures for Breach")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "如你违反本条款或存在安全、欺诈、滥用风险，我们可视情况采取提示整改、限制功能、暂停 AI 调用、冻结或终止账户、删除违法违规内容、拒绝退款、保留证据并向主管机关或权利人披露必要信息等措施。",
          "If you violate these Terms or present security, fraud, or abuse risks, we may, as appropriate, require rectification, restrict features, suspend AI calls, freeze or terminate your account, delete unlawful or non-compliant content, refuse refunds, preserve evidence, and disclose necessary information to competent authorities or rights holders.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("10. 服务变更与终止", "10. Service Changes and Termination")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "我们可能因产品迭代、合规要求、供应商调整或安全原因变更、暂停或终止部分功能。对已付费且仍在有效期内的核心订阅权益，我们会尽合理努力提供替代方案、延期或按本条款处理退款。",
          "We may change, suspend, or terminate certain features due to product iteration, compliance requirements, supplier changes, or security reasons. For core subscription benefits already paid for and still within their validity period, we will make reasonable efforts to provide alternatives, extensions, or refunds in accordance with these Terms.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("11. 法律管辖与争议解决", "11. Governing Law and Dispute Resolution")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "本条款适用美国加利福尼亚州法律，但不影响消费者所在地法律赋予你的强制性权利。争议应优先通过友好协商解决；协商不成的，提交服务运营方所在地有管辖权的法院或仲裁机构处理。",
          "These Terms are governed by the laws of the State of California, United States, without affecting mandatory rights granted to you by the laws of your place of residence as a consumer. Disputes should first be resolved through friendly negotiation; if negotiation fails, they shall be submitted to a court or arbitration institution with jurisdiction where the service operator is located.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("12. 联系我们", "12. Contact Us")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "服务、订阅、退款、账户或条款相关问题，请联系",
          "For questions about the service, subscriptions, refunds, accounts, or these Terms, please contact",
        )}
        <a className="ml-1 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        {c("。", ".")}
      </p>
    </main>
  );
}
