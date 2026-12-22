"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubscribeButton } from "@/components/subscribe-button";
import { toTraditional, useLang } from "@/lib/i18n";

export default function PricingPage() {
  const lang = useLang();
  const c = (zh: string, en: string) => lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;

  return (
    <main className="container mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8">
        <p className="text-sm text-brand">Mingli Pro</p>
        <h1 className="font-heading text-3xl text-foreground">{c("订阅后无限使用 AI 解读", "Unlimited AI readings with Pro")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {c("新用户可免费使用 5 次 AI 解读，有效期 30 天。额度用完或过期后，订阅 Pro 即可继续使用所有命理工具的 AI 解读。", "New users receive 5 AI credits valid for 30 days. Subscribe to Pro for unlimited AI readings across all tools.")}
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
              <li>{c("保存排盘与解读历史", "Saved charts and reading history")}</li>
              <li>{c("支持周易、灵签、紫微、八字、起名、解梦、姻缘、风水", "Includes I Ching, fortune sticks, Zi Wei, Ba Zi, naming, dreams, relationships, and feng shui")}</li>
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
              <li>{c("30 天内有效", "Valid for 30 days")}</li>
              <li>{c("每次 AI 解读消耗 1 次", "Each AI reading uses 1 credit")}</li>
              <li>{c("每日签到增加 2 次额度", "Daily check-in adds 2 credits")}</li>
              <li>{c("基础浏览和排盘不扣次数", "Browsing and chart calculation do not use credits")}</li>
            </ul>
            <Link href="/">
              <Button variant="outline">{c("返回首页", "Back to home")}</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">{c("紫微深度报告", "Zi Wei Deep Report")}</CardTitle>
            <CardDescription>{c("完整命盘深度解读，适合重大决策前细看", "In-depth full-chart reading for careful review")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="text-base text-muted-foreground">
              {c("价格以深度报告页为准", "See the report page for pricing")}
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>{c("十二宫与四化逐项展开", "Palaces and transformations in detail")}</li>
              <li>{c("与日常 AI 解读分开计费，规则见报告页", "Billed separately from daily AI readings; see report page")}</li>
            </ul>
            <Link href="/ziwei-deep">
              <Button variant="outline">{c("了解深度报告", "About the report")}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
