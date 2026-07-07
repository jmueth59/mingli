import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubscribeButton } from "@/components/subscribe-button";

export default function PricingPage() {
  return (
    <main className="container mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8">
        <p className="text-sm text-brand">Mingli Pro</p>
        <h1 className="font-heading text-3xl text-foreground">订阅后无限使用 AI 解读</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          新用户可免费使用 3 次 AI 解读，有效期 30 天。额度用完或过期后，订阅 Pro 即可继续使用所有命理工具的 AI 解读。
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">Pro Monthly</CardTitle>
            <CardDescription>适合持续使用周易、八字、紫微、起名、风水等工具</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <span className="text-4xl font-semibold">$4.99</span>
              <span className="ml-2 text-sm text-muted-foreground">/ month</span>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>无限 AI 解读次数</li>
              <li>保存起卦与解读历史</li>
              <li>支持周易、灵签、八字、起名、解梦、姻缘、风水</li>
              <li>按月计费，可在订阅管理入口取消续费</li>
              <li>订阅支付由 Waffo Pancake 处理</li>
            </ul>
            <p className="text-xs leading-5 text-muted-foreground">
              退款与订阅规则见{" "}
              <Link className="underline transition-colors hover:text-jade" href="/terms">
                服务条款
              </Link>
              ，个人信息处理方式见{" "}
              <Link className="underline transition-colors hover:text-jade" href="/privacy">
                隐私政策
              </Link>
              。
            </p>
            <SubscribeButton />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">Free</CardTitle>
            <CardDescription>注册后自动获得</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <span className="text-4xl font-semibold">3</span>
              <span className="ml-2 text-sm text-muted-foreground">AI credits</span>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>30 天内有效</li>
              <li>每次 AI 解读消耗 1 次</li>
              <li>基础浏览和排盘不扣次数</li>
            </ul>
            <Link href="/home">
              <Button variant="outline">返回功能主页</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
