import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/security";
import { getCreditStatus } from "@/lib/payment/credits";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscribeButton } from "@/components/subscribe-button";

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const params = await searchParams;
  const status = await getCreditStatus(user.id);

  return (
    <main className="container mx-auto max-w-3xl px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-2xl">订阅状态</CardTitle>
          <CardDescription>
            {params?.status === "success" ? "支付完成后，系统会通过 webhook 自动更新订阅状态。" : "查看你的 AI 解读额度和订阅状态。"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="grid gap-3 rounded-lg border border-border/50 p-4">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">免费额度</span>
              <span>{status.creditsRemaining} 次</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">额度到期</span>
              <span>{status.creditsExpiresAt ? status.creditsExpiresAt.toLocaleDateString("zh-CN") : "无"}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">订阅状态</span>
              <span>{status.subscriptionStatus || "未订阅"}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">可用 AI 解读</span>
              <span>{status.canUseAI ? "可用" : "需要订阅"}</span>
            </div>
          </div>

          {!status.hasActiveSubscription && (
            <div className="rounded-lg border border-brand/30 bg-brand/5 p-4">
              <p className="mb-3 text-muted-foreground">订阅 Pro 后可无限使用 AI 解读。</p>
              <SubscribeButton />
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
