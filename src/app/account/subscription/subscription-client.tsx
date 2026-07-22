"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscribeButton } from "@/components/subscribe-button";
import { toTraditional, useLang } from "@/lib/i18n";

interface SubscriptionStatus {
  creditsRemaining: number;
  creditsExpiresAt: string | null;
  hasActiveSubscription: boolean;
  subscriptionStatus: string | null;
  subscriptionCurrentPeriodEnd: string | null;
  canUseAI: boolean;
}

function formatDate(value: string | null, lang: "zh" | "zh-TW" | "en") {
  if (!value) return lang === "en" ? "None" : lang === "zh-TW" ? "無" : "无";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return lang === "en" ? "None" : lang === "zh-TW" ? "無" : "无";
  return date.toLocaleDateString(lang === "en" ? "en-US" : lang === "zh-TW" ? "zh-TW" : "zh-CN");
}

export function SubscriptionClient({
  initialStatus,
  paymentSuccess,
}: {
  initialStatus: SubscriptionStatus;
  paymentSuccess: boolean;
}) {
  const lang = useLang();
  const [status, setStatus] = useState(initialStatus);
  const [syncing, setSyncing] = useState(paymentSuccess && !initialStatus.hasActiveSubscription);
  const c = (zh: string, en: string) => lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;

  useEffect(() => {
    if (!paymentSuccess || status.hasActiveSubscription) {
      setSyncing(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    const poll = async () => {
      attempts += 1;
      try {
        const response = await fetch("/api/user/credits", { cache: "no-store" });
        const data = await response.json();
        if (!cancelled && response.ok) {
          setStatus(data);
          if (data.hasActiveSubscription) {
            setSyncing(false);
            window.dispatchEvent(new Event("mingli:credits-updated"));
            return;
          }
        }
      } catch {
        // Keep the last confirmed status while the webhook is still syncing.
      }
      if (!cancelled && attempts < 8) window.setTimeout(poll, 2000);
      else if (!cancelled) setSyncing(false);
    };
    const timer = window.setTimeout(poll, 800);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [paymentSuccess, status.hasActiveSubscription]);

  const statusLabel = (() => {
    switch (status.subscriptionStatus) {
      case "active": return c("已生效", "Active");
      case "canceling": return c("已取消续费，本周期内有效", "Cancels at period end");
      case "past_due": return c("付款逾期", "Past due");
      case "canceled": return c("已结束", "Canceled");
      default: return c("未订阅", "Not subscribed");
    }
  })();

  return (
    <main className="container mx-auto max-w-3xl px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-2xl">{c("订阅状态", "Subscription")}</CardTitle>
          <CardDescription>
            {syncing
              ? c("付款已返回，正在同步订阅状态…", "Payment returned. Syncing your subscription...")
              : paymentSuccess && status.hasActiveSubscription
                ? c("订阅已生效。", "Your subscription is active.")
                : c("查看你的 AI 解读额度和订阅状态。", "View your AI credits and subscription status.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="grid gap-3 rounded-lg border border-border/50 p-4">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{c("备用额度", "Banked credits")}</span>
              <span>{status.creditsRemaining}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{c("额度到期", "Credit expiry")}</span>
              <span>{formatDate(status.creditsExpiresAt, lang)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{c("订阅状态", "Plan status")}</span>
              <span>{statusLabel}</span>
            </div>
            {status.hasActiveSubscription && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{c("当前周期至", "Current period ends")}</span>
                <span>{formatDate(status.subscriptionCurrentPeriodEnd, lang)}</span>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{c("AI 解读", "AI readings")}</span>
              <span>{status.hasActiveSubscription ? c("无限使用，不扣额度", "Unlimited; credits are not deducted") : status.canUseAI ? c("可用", "Available") : c("需要订阅", "Subscription required")}</span>
            </div>
          </div>

          {!status.hasActiveSubscription && !syncing && (
            <div className="rounded-lg border border-brand/30 bg-brand/5 p-4">
              <p className="mb-3 text-muted-foreground">{c("订阅 Pro 后可无限使用 AI 解读。", "Subscribe to Pro for unlimited AI readings.")}</p>
              <SubscribeButton />
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
