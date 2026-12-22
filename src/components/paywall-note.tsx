"use client";

// 统一付费墙提示: 402 额度不足时页内展示, 不跳转, 保留已填表单与已排盘面。
// 三语: zh / en 手写, zh-TW 由 toTraditional 繁化 (与 tool-intro 的 c() 模式一致)。

import Link from "next/link";
import { toTraditional, useLang } from "@/lib/i18n";

export function PaywallNote({ className = "" }: { className?: string }) {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  return (
    <div
      role="alert"
      className={`rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm ${className}`}
    >
      <p className="font-medium text-foreground">
        {c(
          "免费次数已用完或已过期",
          "Your free readings are used up or have expired",
        )}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
        <li>
          {c(
            "订阅 Pro $4.99/月：无限解读，含深度报告",
            "Subscribe to Pro for $4.99/month: unlimited readings, including deep reports",
          )}
        </li>
        <li>{c("每日签到 +2 次", "Daily check-in: +2 credits")}</li>
        <li>
          {c(
            "推广好友 +10 次，好友订阅再 +20 次",
            "Invite friends: +10 credits, plus +20 more if they subscribe",
          )}
        </li>
      </ul>
      <Link
        href="/pricing"
        className="mt-2 inline-block font-medium text-brand underline transition-colors hover:text-jade"
      >
        {c("查看定价与订阅", "View pricing & subscribe")} →
      </Link>
    </div>
  );
}
