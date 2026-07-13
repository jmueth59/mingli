"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function SubscribeButton({ label = "订阅 $4.99/月" }: { label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subscribe() {
    const checkoutWindow = window.open("about:blank", "_blank");
    if (checkoutWindow) checkoutWindow.opener = null;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payment/waffo-checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || "创建支付会话失败");
      }
      if (checkoutWindow) {
        checkoutWindow.location.replace(data.checkoutUrl);
      } else {
        window.location.assign(data.checkoutUrl);
      }
    } catch (e) {
      checkoutWindow?.close();
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button onClick={subscribe} disabled={loading} className="bg-brand text-brand-foreground">
        {loading ? "处理中..." : label}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
