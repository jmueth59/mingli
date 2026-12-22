"use client";

import { toTraditional, useLang } from "@/lib/i18n";

const SUPPORT_EMAIL = "help@mingli.dev";

// 法律页三语呈现：zh 为原文，en 为逐节对应翻译（不增删条款），
// zh-TW 暂由 toTraditional(zh) 自动繁化；法律文本的繁体人工核校列为后续事项。
export default function PrivacyClient() {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;

  return (
    <main className="container mx-auto max-w-3xl px-4 py-12 prose prose-invert">
      <h1 className="mb-6 font-heading text-3xl tracking-[-0.02em]">{c("隐私政策", "Privacy Policy")}</h1>
      <p className="text-sm text-muted-foreground">{c("最后更新: 2026-07-07", "Last updated: July 7, 2026")}</p>

      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "本隐私政策说明问卦 mingli（mingli.dev）如何收集、存储、使用、保护及共享你的个人信息，以及你对个人信息享有的查阅、更正、删除和账号注销等权利。使用本网站即表示你已阅读并理解本政策。",
          "This Privacy Policy explains how Wen Gua mingli (mingli.dev) collects, stores, uses, protects, and shares your personal information, and the rights you have over your personal information, including access, correction, deletion, and account cancellation. By using this website, you indicate that you have read and understood this Policy.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("1. 数据控制者与联系方式", "1. Data Controller and Contact")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "本服务由 Mingli / mingli.dev 项目运营方提供。隐私、数据、账户注销或订阅数据相关问题，请联系",
          "This service is provided by the operator of the Mingli / mingli.dev project. For questions about privacy, data, account cancellation, or subscription data, please contact",
        )}
        <a className="ml-1 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        {c("。", ".")}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("2. 我们收集的信息", "2. Information We Collect")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li><strong>{c("账户信息：", "Account information: ")}</strong>{c("邮箱地址、登录方式、第三方登录标识（如 Google、微信、Apple 提供的用户标识）、昵称、头像、注册时间、推广/referral 标识等。", "email address, sign-in method, third-party sign-in identifiers (such as user identifiers provided by Google, WeChat, or Apple), nickname, avatar, registration time, referral identifiers, and the like.")}</li>
        <li><strong>{c("认证与安全信息：", "Authentication and security information: ")}</strong>{c("验证码发送记录、登录 session、设备和浏览器信息、IP 地址、User-Agent、访问时间、异常登录和反滥用日志。", "verification code sending records, sign-in sessions, device and browser information, IP address, User-Agent, access times, and anomalous sign-in and anti-abuse logs.")}</li>
        <li><strong>{c("账号密码：", "Account passwords: ")}</strong>{c("当前服务不提供传统密码登录，因此不会收集或保存明文账号密码。若未来启用密码登录，我们只会保存不可逆加密哈希，不保存明文密码。", "the service does not currently offer traditional password sign-in, so it does not collect or store plaintext account passwords. If password sign-in is enabled in the future, we will store only irreversible cryptographic hashes, not plaintext passwords.")}</li>
        <li><strong>{c("命理输入与用户内容：", "Metaphysics inputs and user content: ")}</strong>{c("你输入的出生日期、时间、性别、出生地或经度、起卦问题、梦境描述、起名偏好、风水信息、AI 解读结果和历史记录。", "the date and time of birth, gender, birthplace or longitude, divination questions, dream descriptions, name preferences, and feng shui information you enter, as well as AI reading results and history records.")}</li>
        <li><strong>{c("订阅与支付状态：", "Subscription and payment status: ")}</strong>{c("订单号、订阅计划、订阅状态、有效期、金额、币种、支付服务商返回的客户或订阅标识、webhook 事件和开通记录。", "order numbers, subscription plans, subscription status, validity periods, amounts, currencies, customer or subscription identifiers returned by payment providers, webhook events, and activation records.")}</li>
        <li><strong>{c("客服沟通信息：", "Support communications: ")}</strong>{c("你通过邮件或其他渠道向我们提供的联系方式、问题描述、附件和处理记录。", "contact details, issue descriptions, attachments, and handling records you provide to us by email or other channels.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("3. 我们不直接收集的信息", "3. Information We Do Not Collect Directly")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>{c("我们不会直接收集或保存完整银行卡号、信用卡号、CVV、安全码、支付密码或银行账户密码。", "We do not directly collect or store full bank card numbers, credit card numbers, CVV or security codes, payment passwords, or bank account passwords.")}</li>
        <li>{c("我们不会读取你的通讯录、相册、短信、通话记录或精确 GPS 位置。", "We do not read your contacts, photo library, text messages, call records, or precise GPS location.")}</li>
        <li>{c("除非你主动在问题或资料中填写，我们不会要求你提供真实姓名、身份证件号码、家庭住址或电话号码。", "Unless you voluntarily provide them in a question or profile, we do not require you to provide your real name, identity document number, home address, or phone number.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("4. 信息使用目的", "4. Purposes of Use")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li>{c("创建和维护账户、验证登录身份、保存历史解读。", "Creating and maintaining accounts, verifying sign-in identity, and saving reading history.")}</li>
        <li>{c("生成排盘、AI 解读、起名建议、风水分析、每日运势等服务结果。", "Generating service results such as charts, AI readings, name suggestions, feng shui analysis, and daily fortunes.")}</li>
        <li>{c("计算 AI credit、订阅状态、月卡到期日、推广奖励和每日签到权益。", "Calculating AI credits, subscription status, monthly plan expiry dates, referral rewards, and daily check-in benefits.")}</li>
        <li>{c("处理支付、订阅开通、退款核验、账单争议和客服请求。", "Processing payments, subscription activation, refund verification, billing disputes, and support requests.")}</li>
        <li>{c("保障安全、防止欺诈、恶意注册、爬虫抓取、接口滥用和违反服务条款的行为。", "Ensuring security and preventing fraud, malicious registration, crawler scraping, API abuse, and violations of the Terms of Service.")}</li>
        <li>{c("改进产品体验、修复故障、统计服务稳定性和合规留痕。", "Improving the product experience, fixing faults, measuring service stability, and keeping compliance records.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("5. 数据存储与保护", "5. Data Storage and Protection")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "我们使用托管数据库、云服务和日志系统存储必要数据，并采取 HTTPS/TLS 传输、访问权限控制、随机 session token、最小化授权、日志留存控制和供应商安全能力等措施保护数据。互联网服务无法保证绝对安全，但我们会采取合理措施降低未授权访问、泄露、篡改或丢失风险。",
          "We store necessary data using hosted databases, cloud services, and logging systems, and protect data through measures such as HTTPS/TLS transmission, access controls, random session tokens, least-privilege authorization, log retention controls, and provider security capabilities. Internet services cannot guarantee absolute security, but we take reasonable measures to reduce the risk of unauthorized access, leakage, tampering, or loss.",
        )}
      </p>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "账户、订阅和历史记录通常会在账户存续期间保留。安全日志、支付核验记录和合规记录会按实现目的所需期限保留。你申请删除账户后，我们会删除或匿名化非必要个人信息；但法律、支付争议、反欺诈、安全审计或合规义务要求保留的记录可能在必要期限内继续保存。",
          "Accounts, subscriptions, and history records are typically retained for as long as the account exists. Security logs, payment verification records, and compliance records are retained for the period needed to fulfill their purposes. After you request account deletion, we will delete or anonymize non-essential personal information; however, records that must be retained for legal, payment-dispute, anti-fraud, security-audit, or compliance obligations may continue to be kept for the necessary period.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("6. 第三方服务与数据共享", "6. Third-Party Services and Data Sharing")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "我们不会出售你的个人信息。为了提供服务，我们可能与下列服务商共享必要信息，且仅限实现相应目的：",
          "We do not sell your personal information. To provide the service, we may share necessary information with the following providers, solely to fulfill the corresponding purposes:",
        )}
      </p>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li><strong>{c("支付服务商：", "Payment providers: ")}</strong>{c("Waffo Pancake 及其合作支付机构，用于创建订单、处理订阅、确认支付状态和处理退款。", "Waffo Pancake and its partner payment institutions, used to create orders, process subscriptions, confirm payment status, and handle refunds.")}</li>
        <li><strong>{c("AI 服务商：", "AI providers: ")}</strong>{c("用于生成命理、解梦、起名、风水等 AI 解读。我们会尽量只发送完成解读所需的输入和上下文。", "used to generate AI readings for metaphysics, dream reflection, naming, feng shui, and the like. We endeavor to send only the inputs and context needed to complete the reading.")}</li>
        <li><strong>{c("邮件服务商：", "Email providers: ")}</strong>{c("Resend 等，用于发送验证码、登录邮件、重要账户通知或客服回复。", "such as Resend, used to send verification codes, sign-in emails, important account notices, or support replies.")}</li>
        <li><strong>{c("托管与基础设施：", "Hosting and infrastructure: ")}</strong>{c("Vercel、Cloudflare、数据库和日志服务商，用于网站托管、CDN、安全防护、数据库存储和故障排查。", "Vercel, Cloudflare, and database and logging providers, used for website hosting, CDN, security protection, database storage, and troubleshooting.")}</li>
        <li><strong>{c("第三方登录提供方：", "Third-party sign-in providers: ")}</strong>{c("Google、Apple、微信等，用于 OAuth 或扫码登录身份验证。", "such as Google, Apple, and WeChat, used for OAuth or QR-code sign-in authentication.")}</li>
        <li><strong>{c("法律与安全场景：", "Legal and security circumstances: ")}</strong>{c("当法律法规、司法机关、监管机构或保护我们、用户及公众安全所必需时，我们可能依法披露必要信息。", "where required by laws and regulations, judicial or regulatory authorities, or to protect the safety of us, our users, and the public, we may disclose necessary information as required by law.")}</li>
      </ul>

      <h2 className="mt-8 font-heading text-xl">{c("7. Cookies、本地存储与追踪", "7. Cookies, Local Storage, and Tracking")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "我们会使用 cookies 或浏览器本地存储保存登录 session、语言偏好、游客模式、推广来源、基础安全状态和必要的页面状态。你可以在浏览器中清除 cookies 或本地存储，但这可能导致退出登录、无法识别推广来源或部分功能不可用。",
          "We use cookies or browser local storage to save sign-in sessions, language preferences, guest mode, referral sources, basic security state, and necessary page state. You can clear cookies or local storage in your browser, but doing so may sign you out, prevent referral sources from being recognized, or make some features unavailable.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("8. 你的数据权利", "8. Your Data Rights")}</h2>
      <ul className="list-disc space-y-2 pl-6 text-sm text-foreground/85">
        <li><strong>{c("查阅：", "Access: ")}</strong>{c("你可以登录账户查看个人中心、订阅状态和历史解读记录。", "you can sign in to your account to view your profile center, subscription status, and reading history.")}</li>
        <li><strong>{c("更正：", "Correction: ")}</strong>{c("如账户信息、联系邮箱或历史记录存在错误，可通过客服邮箱申请更正或删除。", "if account information, contact email, or history records contain errors, you may request correction or deletion via the support email.")}</li>
        <li><strong>{c("删除与账号注销：", "Deletion and account cancellation: ")}</strong>{c("你可以申请删除历史记录或注销账户。我们会在核验身份后处理，并说明无法立即删除的法定或合规保留事项。", "you may request deletion of history records or cancellation of your account. We will process the request after verifying your identity and explain any legal or compliance retention items that cannot be deleted immediately.")}</li>
        <li><strong>{c("导出：", "Export: ")}</strong>{c("你可以申请导出与你账户相关的主要历史记录和账户数据。", "you may request an export of the main history records and account data associated with your account.")}</li>
        <li><strong>{c("撤回同意：", "Withdrawal of consent: ")}</strong>{c("你可以停止使用相关功能、清除浏览器数据或申请注销账户。撤回同意不影响撤回前基于同意已经进行的数据处理。", "you may stop using the relevant features, clear browser data, or request account cancellation. Withdrawal of consent does not affect data processing already carried out on the basis of consent before withdrawal.")}</li>
      </ul>
      <p className="text-sm leading-7 text-foreground/85">
        {c("如需行使上述权利，请联系 ", "To exercise the above rights, please contact ")}
        {SUPPORT_EMAIL}
        {c("。为保护账户安全，我们可能要求你证明账户所有权。我们会在合理期限内回复你的请求。", ". To protect account security, we may ask you to prove account ownership. We will respond to your request within a reasonable period.")}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("9. 跨境传输", "9. Cross-Border Transfers")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "本服务面向全球用户，网站托管、数据库、AI、邮件和支付服务商可能位于你所在国家或地区以外。当你使用本服务时，你理解相关数据可能被传输、存储或处理至境外服务器，并适用相应服务商所在地的数据保护规则。",
          "This service is offered to users worldwide, and website hosting, database, AI, email, and payment providers may be located outside your country or region. By using this service, you understand that relevant data may be transferred to, stored on, or processed on servers abroad, subject to the data protection rules of the respective providers' locations.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("10. 未成年人", "10. Minors")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c("本服务不面向 13 岁以下儿童。若你未达到所在地法律规定的独立同意年龄，应在父母或监护人同意和指导下使用。如监护人认为未成年人向我们提供了个人信息，请联系 ", "This service is not directed at children under 13. If you have not reached the age of independent consent under the laws of your location, you should use the service with the consent and guidance of a parent or guardian. If a guardian believes a minor has provided us with personal information, please contact ")}
        {SUPPORT_EMAIL}
        {c(" 处理。", " for handling.")}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("11. 政策更新", "11. Policy Updates")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "我们可能因产品、法律或供应商变化更新本政策。重大变更会通过页面提示、站内提示或邮件等合理方式通知，并更新本页“最后更新”日期。",
          "We may update this Policy due to product, legal, or supplier changes. Material changes will be notified through reasonable means such as page notices, in-site notices, or email, and the \"Last updated\" date on this page will be revised.",
        )}
      </p>

      <h2 className="mt-8 font-heading text-xl">{c("12. 联系我们", "12. Contact Us")}</h2>
      <p className="text-sm leading-7 text-foreground/85">
        {c(
          "隐私、数据、账户注销或安全问题，请联系",
          "For privacy, data, account cancellation, or security questions, please contact",
        )}
        <a className="ml-1 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        {c("。", ".")}
      </p>
    </main>
  );
}
