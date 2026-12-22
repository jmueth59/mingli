"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubscribeButton } from "@/components/subscribe-button";
import { LoginDialog } from "@/components/login-dialog";
import { useAuth, type SessionUser } from "@/components/auth-context";
import { toTraditional, useLang } from "@/lib/i18n";

export function PricingClient() {
  const lang = useLang();
  const c = (zh: string, en: string) => lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  // 注册无独立路由: 复用顶栏同一 LoginDialog (app-chrome 内部状态无法从外部触发)
  const { user, login, refresh } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);

  async function handleLogin(userInfo: SessionUser) {
    login(userInfo);
    await refresh();
    setLoginOpen(false);
  }

  return (
    <main className="container mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8">
        <p className="text-sm text-brand">Mingli Pro</p>
        <h1 className="font-heading text-3xl text-foreground">{c("订阅后无限使用 AI 解读", "Unlimited AI readings with Pro")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {c("新用户注册送 5 次 AI 解读，约 30 天有效；任何额度发放都会把整个余额的有效期顺延至发放后约 30 天。额度用完后可每日签到、推广好友，或订阅 Pro 无限使用（含紫微深度报告）。", "New users receive 5 AI credits, valid for about 30 days; any credit grant extends your whole balance to about 30 days from that grant. When credits run out, check in daily, refer friends, or subscribe to Pro for unlimited readings (deep report included).")}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">{c("Pro 月卡", "Pro Monthly")}</CardTitle>
            <CardDescription>{c("适合持续使用周易、八字、紫微、起名、风水等工具", "For ongoing use across I Ching, Ba Zi, Zi Wei, naming, feng shui, and more")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <span className="text-4xl font-semibold">$4.99</span>
              <span className="ml-2 text-sm text-muted-foreground">{c("/ 月", "/ month")}</span>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>{c("无限 AI 解读次数", "Unlimited AI readings")}</li>
              <li>{c("含紫微深度报告与风水各 tab，不另收费", "Includes the Zi Wei deep report and every feng shui tab at no extra charge")}</li>
              <li>{c("支持周易、灵签、紫微、八字、起名、解梦、姻缘、风水、深度报告", "Covers I Ching, fortune sticks, Zi Wei, Ba Zi, naming, dreams, relationships, feng shui, and the deep report")}</li>
              <li>{c("按月计费，可在订阅管理入口取消续费", "Billed monthly; manage renewal from your subscription account")}</li>
              <li>{c("订阅支付由 Waffo Pancake 处理", "Payments are processed by Waffo Pancake")}</li>
            </ul>
            <p className="text-xs leading-5 text-muted-foreground">
              {c("退款与订阅规则见", "See our")} {" "}
              <Link className="underline transition-colors hover:text-jade" href="/terms">
                {c("服务条款", "Terms of Service")}
              </Link>
              {c("，个人信息处理方式见", ", and review data handling in our")} {" "}
              <Link className="underline transition-colors hover:text-jade" href="/privacy">
                {c("隐私政策", "Privacy Policy")}
              </Link>
              {c("。", ".")}
            </p>
            <SubscribeButton />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">{c("免费方案", "Free")}</CardTitle>
            <CardDescription>{c("注册后自动获得", "Granted automatically at registration")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <span className="text-4xl font-semibold">5</span>
              <span className="ml-2 text-sm text-muted-foreground">{c("AI 额度", "AI credits")}</span>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>{c("约 30 天有效，每次发放顺延整个余额", "Valid ~30 days; each grant extends the whole balance")}</li>
              <li>{c("每次 AI 解读消耗 1 次（深度报告完整流程共 3 次）", "Each AI reading uses 1 credit (deep report: 3 total)")}</li>
              <li>{c("每日签到增加 2 次额度", "Daily check-in adds 2 credits")}</li>
              <li>{c("推广好友注册 +10 次，被推广人订阅再 +20 次", "Refer a friend: +10 credits, +20 more if they subscribe")}</li>
              <li>{c("AI 生成失败自动退点", "Failed AI generation refunds the credit automatically")}</li>
              <li>{c("基础浏览和排盘不扣次数", "Browsing and chart calculation do not use credits")}</li>
            </ul>
            {user ? (
              <Link href="/hexagram">
                <Button variant="outline">{c("开始解读", "Start a reading")}</Button>
              </Link>
            ) : (
              <Button variant="outline" onClick={() => setLoginOpen(true)}>
                {c("免费注册领 5 次", "Sign up free — 5 credits")}
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">{c("紫微深度报告", "Zi Wei Deep Report")}</CardTitle>
            <CardDescription>{c("完整命盘深度解读，适合重大决策前细看", "In-depth full-chart reading for careful review")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="text-base text-muted-foreground">
              {c("完整报告共扣 3 次", "3 credits for the full report")}
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>{c("八字分析、紫微分析、综合长文各扣 1 次", "Ba Zi analysis, Zi Wei analysis and the combined report: 1 credit each")}</li>
              <li>{c("Pro 会员不扣次数", "Pro members: no credits deducted")}</li>
              <li>{c("十二宫与四化逐项展开", "Palaces and transformations in detail")}</li>
            </ul>
            <Link href="/ziwei-deep">
              <Button variant="outline">{c("了解深度报告", "About the report")}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 rounded-xl border border-brand/25 bg-card/60 px-5 py-4">
        <h2 className="font-heading text-base text-foreground">{c("额度规则", "Credit rules")}</h2>
        <ul className="mt-2 space-y-1.5 text-sm leading-6 text-muted-foreground">
          <li>{c("AI 生成失败自动退点，不扣次数。", "If AI generation fails, the credit is refunded automatically.")}</li>
          <li>{c("任何额度发放（签到、推广等）都会把整个余额的有效期顺延至发放后约 30 天。", "Any credit grant (check-in, referral, etc.) extends your whole balance to about 30 days from that grant.")}</li>
          <li>{c("推广好友注册 +10 次；被推广人订阅 Pro 后，推广人再 +20 次。", "Refer a friend who registers: +10 credits; if they subscribe to Pro, you get +20 more.")}</li>
          <li>{c("Pro 无限解读含紫微深度报告与风水各 tab，不另收费。", "Pro unlimited includes the Zi Wei deep report and every feng shui tab at no extra charge.")}</li>
        </ul>
      </div>

      {!user && (
        <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleLogin} />
      )}
    </main>
  );
}
