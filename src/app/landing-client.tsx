"use client";

// 首页落地页 (改版第一批): 深底金盘活卦盘首屏 + 示例/场景/工具/今日/方法/定价/FAQ
// 文案三语: zh 原文, zh-TW 走 toTraditional, en 英文 (与 pricing 页同模式)

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { BaguaDisc } from "@/components/bagua-disc";
import { MingliSealMark } from "@/components/mingli-seal-mark";
import { LoginDialog } from "@/components/login-dialog";
import { useAuth, type SessionUser } from "@/components/auth-context";
import { toTraditional, useLang } from "@/lib/i18n";

type C = (zh: string, en: string) => string;

const SCENES: { href: string; zh: string; en: string; subZh: string; subEn: string }[] = [
  { href: "/hexagram", zh: "事业抉择", en: "Career decisions", subZh: "进退取舍，先问一卦", subEn: "Cast before you commit" },
  { href: "/yinyuan", zh: "感情姻缘", en: "Love & relationships", subZh: "关系参考，不预测婚期", subEn: "Reference, not prophecy" },
  { href: "/bazi", zh: "财运流年", en: "Wealth & timing", subZh: "四柱大运，看节奏", subEn: "Four Pillars and luck cycles" },
  { href: "/huangli", zh: "今日宜忌", en: "Today's almanac", subZh: "黄历与今日一签", subEn: "Almanac and daily verse" },
  { href: "/naming", zh: "宝宝起名", en: "Baby naming", subZh: "透明字库，不用三才五格", subEn: "Transparent character library" },
  { href: "/dream", zh: "梦境困惑", en: "Dreams", subZh: "文化意象梳理，不作预言", subEn: "Reflection, not prediction" },
];

const MAIN_TOOLS: { href: string; zh: string; en: string; outZh: string; outEn: string; timeZh: string; timeEn: string }[] = [
  {
    href: "/hexagram",
    zh: "周易问卦",
    en: "I Ching",
    outZh: "三枚铜钱起六爻，得本卦、动爻、变卦与白话解读",
    outEn: "Six lines, primary and changed hexagrams, plain-language reading",
    timeZh: "约 1 分钟",
    timeEn: "~1 min",
  },
  {
    href: "/bazi",
    zh: "八字命盘",
    en: "Ba Zi",
    outZh: "四柱排盘、五行旺衰、用神喜忌与大运流年",
    outEn: "Four Pillars, element balance, useful god, luck cycles",
    timeZh: "约 2 分钟",
    timeEn: "~2 min",
  },
  {
    href: "/ziwei",
    zh: "紫微斗数",
    en: "Zi Wei Dou Shu",
    outZh: "十二宫命盘、十四主星、四化飞星与真太阳时校正",
    outEn: "12-palace chart, 14 main stars, transformations",
    timeZh: "约 2 分钟",
    timeEn: "~2 min",
  },
];

const MORE_TOOLS: { href: string; zh: string; en: string; outZh: string; outEn: string; free?: boolean; costZh?: string; costEn?: string }[] = [
  { href: "/qian", zh: "灵签", en: "Fortune sticks", outZh: "50 支文化签诗 + AI 解签", outEn: "50 cultural verses + AI reading" },
  { href: "/naming", zh: "起名", en: "Naming", outZh: "3 个姓名候选与入选依据", outEn: "3 name candidates with rationale", costZh: "AI 点评扣 1 次", costEn: "AI commentary: 1 credit" },
  { href: "/yinyuan", zh: "姻缘", en: "Relationships", outZh: "四柱咸池查法对照", outEn: "Xianchi reference check" },
  { href: "/fengshui", zh: "风水", en: "Feng shui", outZh: "八宅命卦与空间核对", outEn: "Bazhai and space checklist", costZh: "每 tab 扣 1 次", costEn: "1 credit per tab" },
  { href: "/dream", zh: "解梦", en: "Dreams", outZh: "梦境意象与自我反思梳理", outEn: "Dream imagery reflection" },
  { href: "/huangli", zh: "黄历", en: "Almanac", outZh: "宜忌、冲煞、彭祖百忌", outEn: "Daily almanac fields", free: true },
  { href: "/daily", zh: "每日一签", en: "Daily verse", outZh: "每日固定一支文化签诗", outEn: "One verse a day", free: true },
  { href: "/ziwei-deep", zh: "紫微深度报告", en: "Zi Wei deep report", outZh: "八字+紫微+综合三步深度报告", outEn: "Ba Zi + Zi Wei + combined deep report", costZh: "完整报告共扣 3 次 · Pro 不扣", costEn: "3 credits total · Pro unlimited" },
];

function SectionTitle({ zh, en, c, major }: { zh: string; en: string; c: C; major?: boolean }) {
  return (
    <h2
      className={`font-heading tracking-[0.04em] text-foreground text-center ${
        major ? "text-3xl md:text-4xl" : "text-2xl md:text-[1.7rem]"
      }`}
    >
      {c(zh, en)}
    </h2>
  );
}

// 主力工具卡铜金晕光 (SpotlightCard 思路, 纯 CSS 变量 + globals .mingli-spotlight)
function SpotlightLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`mingli-spotlight ${className}`}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </Link>
  );
}

export function LandingClient() {
  const lang = useLang();
  const c: C = (zh, en) => (lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh);
  const [today, setToday] = useState("");
  // 注册无独立路由: 复用顶栏同一 LoginDialog (app-chrome 内部状态无法从外部触发)
  const { user, login, refresh } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);

  async function handleLogin(userInfo: SessionUser) {
    login(userInfo);
    await refresh();
    setLoginOpen(false);
  }

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat(lang === "en" ? "en-US" : "zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long",
    });
    setToday(fmt.format(new Date()));
  }, [lang]);

  return (
    <div className="relative">
      {/* ===== 首屏: 深底金盘活卦盘 ===== */}
      <section className="relative overflow-hidden px-4 pt-10 pb-16 md:pt-14 md:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(194,155,69,0.14),transparent_34rem)]"
        />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center text-center">
          <div className="mb-5 flex items-center gap-3">
            <MingliSealMark className="size-9 drop-shadow-[0_0_18px_rgba(190,48,43,0.25)]" />
            <span className="rounded-full border border-brand/45 px-3 py-1 text-xs tracking-[0.14em] text-brand">
              {c("注册送 5 次免费解读", "5 free readings at sign-up")}
            </span>
          </div>
          <h1 className="mingli-shiny-title font-heading text-[clamp(2.4rem,7vw,4.2rem)] leading-[1.05] tracking-[0.06em]">
            {c("问一卦 · 知进退", "Ask the I Ching · Know when to move")}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            {c(
              "周易 · 紫微 · 八字 · 灵签 · 起名 — 程序按固定规则排盘，AI 只负责白话解读。基于倪海厦《天纪》体系，诚实边界。",
              "I Ching · Zi Wei · Ba Zi · fortune sticks · naming — charts are calculated by fixed rules, AI only explains them in plain language.",
            )}
          </p>

          <div className="mt-8">
            <BaguaDisc />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/hexagram"
              className="rounded-full bg-brand px-9 py-3.5 text-base font-medium tracking-[0.08em] text-brand-foreground shadow-[0_10px_36px_-12px_rgba(194,155,69,0.65)] transition-opacity hover:opacity-90"
            >
              {c("免费起卦", "Cast a hexagram")}
            </Link>
            <a
              href="#example"
              className="px-2 py-3 text-sm tracking-[0.08em] text-muted-foreground underline decoration-foreground/30 underline-offset-8 transition-colors hover:text-jade hover:decoration-jade/70"
            >
              {c("看示例解读", "See a sample reading")}
            </a>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {c(
              "排盘浏览免费 · AI 解读每次扣 1 次（深度报告共 3 次）· Pro $4.99/月无限解读",
              "Browsing and charting are free · each AI reading uses 1 credit (deep report: 3 total) · Pro $4.99/mo unlimited",
            )}
          </p>
        </div>
      </section>

      {/* ===== 示例解读 ===== */}
      <section id="example" className="mx-auto w-full max-w-4xl scroll-mt-24 px-4 py-20 md:py-28">
        <SectionTitle zh="示例解读" en="Sample reading" c={c} major />
        <p className="mt-3 text-center text-xs tracking-[0.14em] text-muted-foreground">
          {c("以下为示例，非真实用户记录", "Illustrative sample — not a real user record")}
        </p>
        <div className="mingli-aurora-panel mt-8 rounded-2xl border border-brand/25 p-6 md:p-8">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="font-heading text-2xl text-foreground">{c("风火家人", "Wind over Fire")}</span>
            <span className="text-sm text-vermilion">{c("初爻动", "Line 1 moves")}</span>
            <span className="text-sm text-muted-foreground">{c("之卦 风山渐", "becomes Wind over Mountain")}</span>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3 text-base leading-relaxed">
            <div>
              <h3 className="font-heading text-brand mb-2">{c("卦象", "The hexagram")}</h3>
              <p className="text-muted-foreground">
                {c(
                  "家人卦讲的是内在秩序：先把自己的位置站稳，再谈向外推进。初爻动，变化从根基处开始。",
                  "The Family hexagram is about inner order: secure your own position before pushing outward. The first line moves — change starts at the root.",
                )}
              </p>
            </div>
            <div>
              <h3 className="font-heading text-brand mb-2">{c("时机", "Timing")}</h3>
              <p className="text-muted-foreground">
                {c(
                  "之卦为渐，宜缓不宜急。适合用数周时间逐步验证，而不是一次押注。",
                  "It changes to Gradual Progress: slow beats sudden. Validate over weeks rather than betting all at once.",
                )}
              </p>
            </div>
            <div>
              <h3 className="font-heading text-brand mb-2">{c("行动", "Action")}</h3>
              <p className="text-muted-foreground">
                {c(
                  "先列出可逆的小步，约定复盘日期；不可逆的决定，留到信息更全时再做。",
                  "List reversible small steps and set a review date; leave irreversible decisions until you know more.",
                )}
              </p>
            </div>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            {c(
              "真实解读会结合你的问题与卦辞爻辞逐条展开。仅供文化研究与娱乐参考，不构成现实决策建议。",
              "A real reading works through your question and the classical texts line by line. For cultural study and entertainment only.",
            )}
          </p>
        </div>
      </section>

      {/* ===== 场景入口 ===== */}
      <section className="mx-auto w-full max-w-5xl px-4 py-12 md:py-16">
        <SectionTitle zh="你现在想问什么" en="What are you asking about?" c={c} />
        <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 md:grid-cols-3">
          {SCENES.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="group bg-background/95 px-5 py-7 transition-colors hover:bg-card"
            >
              <div className="font-heading text-lg md:text-xl text-foreground group-hover:text-jade transition-colors">
                {c(s.zh, s.en)}
              </div>
              <div className="mt-1.5 text-xs md:text-sm text-muted-foreground">{c(s.subZh, s.subEn)}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== 工具清单 ===== */}
      <section className="mx-auto w-full max-w-5xl px-4 py-20 md:py-28">
        <SectionTitle zh="命理工具" en="Tools" c={c} major />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {MAIN_TOOLS.map((tool) => (
            <SpotlightLink
              key={tool.href}
              href={tool.href}
              className="mingli-aurora-panel group block overflow-hidden rounded-2xl border border-brand/25 p-6 transition-colors hover:border-brand/60"
            >
              <div className="font-heading text-xl text-foreground group-hover:text-jade transition-colors">
                {c(tool.zh, tool.en)}
              </div>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">{c(tool.outZh, tool.outEn)}</p>
              <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span>{c(tool.timeZh, tool.timeEn)}</span>
                <span className="text-brand">{c("AI 解读扣 1 次", "AI reading: 1 credit")}</span>
              </div>
            </SpotlightLink>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 sm:grid-cols-2">
          {MORE_TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex items-baseline gap-3 bg-background/95 px-5 py-4 transition-colors hover:bg-card"
            >
              <span className="font-heading text-base text-foreground group-hover:text-jade transition-colors">
                {c(tool.zh, tool.en)}
              </span>
              <span className="text-xs md:text-sm text-muted-foreground">{c(tool.outZh, tool.outEn)}</span>
              <span className="ml-auto shrink-0 text-xs text-brand">
                {tool.free ? c("免费浏览", "Free") : tool.costZh && tool.costEn ? c(tool.costZh, tool.costEn) : c("扣 1 次", "1 credit")}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== 今日模块 ===== */}
      <section className="mx-auto w-full max-w-5xl px-4 py-12 md:py-16">
        <SectionTitle zh="今日" en="Today" c={c} />
        {today && <p className="mt-3 text-center text-sm text-muted-foreground">{today}</p>}
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <Link
            href="/huangli"
            className="group rounded-2xl border border-foreground/12 bg-card/60 p-6 transition-colors hover:border-jade/60"
          >
            <div className="font-heading text-xl text-foreground group-hover:text-jade transition-colors">
              {c("今日黄历", "Today's almanac")}
            </div>
            <p className="mt-2 text-base text-muted-foreground">
              {c("宜忌、冲煞、二十八宿、彭祖百忌，每日更新，免登录可看。", "Daily almanac fields, updated every day, no sign-in needed.")}
            </p>
          </Link>
          <Link
            href="/daily"
            className="group rounded-2xl border border-foreground/12 bg-card/60 p-6 transition-colors hover:border-jade/60"
          >
            <div className="font-heading text-xl text-foreground group-hover:text-jade transition-colors">
              {c("今日一签", "Daily verse")}
            </div>
            <p className="mt-2 text-base text-muted-foreground">
              {c("每天固定一支文化签诗，签到另得 2 次解读额度。", "One cultural verse a day; daily check-in adds 2 reading credits.")}
            </p>
          </Link>
        </div>
      </section>

      {/* ===== 方法与诚实边界 ===== */}
      <section className="mx-auto w-full max-w-4xl px-4 py-16 md:py-20 text-center">
        <SectionTitle zh="玄学为体，AI 为用" en="Classical method, AI as the lens" c={c} />
        <div className="mt-8 grid gap-8 text-left md:grid-cols-3 text-base leading-relaxed">
          <div>
            <h3 className="font-heading text-brand mb-2">{c("排盘可复验", "Verifiable charts")}</h3>
            <p className="text-muted-foreground">
              {c(
                "节气、真太阳时、子时换日都按固定规则计算，同一生辰每次排盘结果一致，可以核对。",
                "Solar terms, true solar time and day-boundary rules are fixed: the same birth data always yields the same chart.",
              )}
            </p>
          </div>
          <div>
            <h3 className="font-heading text-brand mb-2">{c("AI 只做解读", "AI only explains")}</h3>
            <p className="text-muted-foreground">
              {c(
                "卦象与命盘由程序按古法排出，AI 负责把卦辞、宫位、十神讲成白话，不凭空编造盘面。",
                "Charts come from classical rules in code; AI turns the texts and palaces into plain language — it does not invent the chart.",
              )}
            </p>
          </div>
          <div>
            <h3 className="font-heading text-brand mb-2">{c("诚实边界", "Honest boundaries")}</h3>
            <p className="text-muted-foreground">
              {c(
                "不预测婚期、不诊断疾病、不保证结果。起名不用三才五格，解梦不作预言。仅供文化研究与娱乐参考。",
                "No wedding-date predictions, no medical claims, no guaranteed outcomes. For cultural study and entertainment only.",
              )}
            </p>
          </div>
        </div>
      </section>

      {/* ===== 定价 ===== */}
      <section className="mx-auto w-full max-w-5xl px-4 py-20 md:py-28">
        <SectionTitle zh="定价" en="Pricing" c={c} major />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-foreground/12 bg-card/60 p-6">
            <div className="font-heading text-lg text-foreground">{c("免费", "Free")}</div>
            <div className="mt-3 text-3xl text-foreground">
              5 <span className="text-sm text-muted-foreground">{c("次 AI 解读", "AI readings")}</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>{c("注册自动获得，约 30 天有效", "Granted at sign-up, valid ~30 days")}</li>
              <li>{c("每日签到 +2 次", "Daily check-in +2")}</li>
              <li>{c("推广好友注册 +10 次，被推广人订阅再 +20 次", "Refer a friend: +10, +20 more if they subscribe")}</li>
              <li>{c("AI 生成失败自动退点", "Failed AI generation refunds the credit")}</li>
              <li>{c("排盘浏览不扣次数", "Charting does not use credits")}</li>
            </ul>
            {user ? (
              <Link
                href="/hexagram"
                className="mt-6 inline-block px-1 py-2 text-sm text-brand underline decoration-brand/40 underline-offset-8 transition-colors hover:text-jade hover:decoration-jade/70"
              >
                {c("开始解读", "Start a reading")}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="mt-6 inline-block px-1 py-2 text-sm text-brand underline decoration-brand/40 underline-offset-8 transition-colors hover:text-jade hover:decoration-jade/70"
              >
                {c("免费注册领 5 次", "Sign up free — 5 credits")}
              </button>
            )}
          </div>
          <div className="mingli-aurora-panel rounded-2xl border border-brand/40 p-6">
            <div className="font-heading text-lg text-foreground">Pro</div>
            <div className="mt-3 text-3xl text-foreground">
              $4.99 <span className="text-sm text-muted-foreground">{c("/ 月", "/ month")}</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>{c("无限 AI 解读", "Unlimited AI readings")}</li>
              <li>{c("含紫微深度报告与风水各 tab，不另收费", "Includes the Zi Wei deep report and every feng shui tab")}</li>
              <li>{c("按月计费，可取消续费", "Monthly billing, cancel renewal anytime")}</li>
            </ul>
            <Link
              href="/pricing"
              className="mt-6 inline-block rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90"
            >
              {c("查看定价与订阅", "See pricing")}
            </Link>
          </div>
          <div className="rounded-2xl border border-foreground/12 bg-card/60 p-6">
            <div className="font-heading text-lg text-foreground">{c("紫微深度报告", "Zi Wei deep report")}</div>
            <div className="mt-3 text-base text-muted-foreground">
              {c("完整报告共扣 3 次", "3 credits for the full report")}
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>{c("八字分析、紫微分析、综合长文各扣 1 次", "Ba Zi, Zi Wei and combined report: 1 credit each")}</li>
              <li>{c("Pro 会员不扣次数", "Pro members: no credits deducted")}</li>
              <li>{c("适合重大决策前细看", "For careful review before big decisions")}</li>
            </ul>
            <Link
              href="/ziwei-deep"
              className="mt-6 inline-block rounded-full border border-foreground/25 px-6 py-2.5 text-sm text-foreground transition-colors hover:border-jade/70 hover:text-jade"
            >
              {c("了解深度报告", "About the report")}
            </Link>
          </div>
        </div>
        <p className="mt-6 text-center text-xs leading-6 text-muted-foreground">
          {c(
            "额度规则：AI 生成失败自动退点；任何额度发放（签到、推广等）都会把整个余额的有效期顺延至发放后约 30 天；推广好友注册 +10 次、被推广人订阅再 +20 次；Pro 含紫微深度报告与风水各 tab。",
            "Credit rules: failed AI generation refunds the credit; any grant (check-in, referral, etc.) extends your whole balance to ~30 days from that grant; refer a friend for +10 credits, +20 more if they subscribe; Pro includes the deep report and every feng shui tab.",
          )}
        </p>
      </section>

      {/* ===== 内容库 (P2 SEO 长尾入口) ===== */}
      <section className="mx-auto w-full max-w-5xl px-4 py-12 md:py-16">
        <SectionTitle zh="内容库" en="Library" c={c} />
        <p className="mx-auto mt-3 max-w-2xl text-center text-base leading-relaxed text-muted-foreground">
          {c(
            "免登录可读：六十四卦与 50 支签诗逐条详解、十二生肖、黄历日期查询与命理科普。",
            "Free to read, no sign-in: all 64 hexagrams, 50 verses, 12 zodiac signs, almanac by date and beginner guides.",
          )}
        </p>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 md:grid-cols-5">
          {[
            { href: "/gua", zh: "六十四卦详解", en: "64 Hexagrams", subZh: "卦辞爻辞 · 变卦对照", subEn: "Judgments & lines" },
            { href: "/lingqian", zh: "灵签详解", en: "50 Verses", subZh: "50 支文化签诗逐签解", subEn: "Verse by verse" },
            { href: "/shengxiao", zh: "十二生肖", en: "12 Zodiac Signs", subZh: "性格事业 · 民间说法", subEn: "Character & folk notes" },
            { href: "/riqi", zh: "黄历查询", en: "Almanac by Date", subZh: "未来三十天宜忌", subEn: "Next 30 days" },
            { href: "/zhishi", zh: "命理科普", en: "Guides", subZh: "周易八字紫微入门", subEn: "Beginner guides" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-foreground/10 bg-card/50 px-4 py-5 text-center transition-colors hover:border-brand/50"
            >
              <span className="block font-heading text-base text-foreground">{c(item.zh, item.en)}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{c(item.subZh, item.subEn)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="mx-auto w-full max-w-3xl px-4 py-16 md:py-20">
        <SectionTitle zh="常见问题" en="FAQ" c={c} />
        <div className="mt-10 divide-y divide-foreground/10 border-y border-foreground/10">
          {[
            {
              qZh: "免费能看什么？",
              qEn: "What is free?",
              aZh: "黄历、每日一签和各工具介绍免登录可看；注册送 5 次 AI 解读（约 30 天有效，每次发放都会把整个余额有效期顺延约 30 天），排盘浏览不扣次数。",
              aEn: "The almanac, daily verse and tool introductions are open. Sign-up grants 5 AI readings (valid ~30 days; each grant extends your whole balance by ~30 days); charting itself is free.",
            },
            {
              qZh: "点数怎么扣？",
              qEn: "How do credits work?",
              aZh: "每次 AI 解读扣 1 次，紫微深度报告完整流程共扣 3 次（八字、紫微、综合各 1 次），Pro 会员不扣（含深度报告与风水各 tab）。AI 生成失败自动退点。每日签到 +2 次；推广好友注册 +10 次，被推广人订阅再 +20 次。",
              aEn: "Each AI reading uses 1 credit; the Zi Wei deep report uses 3 credits in total (Ba Zi, Zi Wei and combined report, 1 each). Pro is unlimited, including the deep report and every feng shui tab. Failed AI generation refunds the credit automatically. Daily check-in adds 2 credits; refer a friend who registers for +10 credits, and +20 more if they subscribe.",
            },
            {
              qZh: "排盘准不准？",
              qEn: "Are the charts accurate?",
              aZh: "排盘按固定规则计算（节气、真太阳时、子时换日），结果可复验；解读部分是文化参考，不保证预测结果。",
              aEn: "Charts follow fixed rules and are reproducible; interpretations are cultural reference, not guaranteed predictions.",
            },
            {
              qZh: "生辰数据如何处理？",
              qEn: "How is my birth data handled?",
              aZh: "仅用于排盘与保存你的解读历史，详见隐私政策。你可以随时查看与管理自己的记录。",
              aEn: "Used only for charting and your saved history. See the privacy policy for details.",
            },
          ].map((item) => (
            <details key={item.qZh} className="group py-4">
              <summary className="cursor-pointer list-none font-heading text-base text-foreground marker:hidden">
                {c(item.qZh, item.qEn)}
              </summary>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">{c(item.aZh, item.aEn)}</p>
            </details>
          ))}
        </div>
        <p className="mt-10 text-center text-xs leading-relaxed text-muted-foreground">
          {c(
            "问卦 mingli · 基于倪海厦《天纪》体系 · 仅供文化研究与娱乐参考",
            "Mingli · Based on Ni Hai-Xia's Tianji method · For cultural study and entertainment only",
          )}
        </p>
      </section>
      {!user && (
        <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleLogin} />
      )}
    </div>
  );
}
