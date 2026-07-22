"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

export function SubscribeButton({ label }: { label?: string }) {
  const lang = useLang();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const defaultLabel = lang === "en" ? "Subscribe for $4.99/month" : lang === "zh-TW" ? "訂閱 $4.99/月" : "订阅 $4.99/月";
  const loadingLabel = lang === "en" ? "Redirecting..." : lang === "zh-TW" ? "正在前往付款..." : "正在前往付款...";
  const fallbackError = lang === "en" ? "Unable to start checkout" : lang === "zh-TW" ? "無法建立付款頁面" : "无法创建付款页面";

  async function subscribe() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payment/waffo-checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ language: lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || fallbackError);
      }
      window.location.assign(data.checkoutUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button onClick={subscribe} disabled={loading} className="bg-brand text-brand-foreground">
        {loading ? loadingLabel : (label || defaultLabel)}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
