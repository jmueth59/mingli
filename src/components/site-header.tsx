"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-context";
import { LangSwitcher } from "./lang-switcher";
import { Button } from "./ui/button";
import { MingliSealMark } from "./mingli-seal-mark";
import { useLang, t } from "@/lib/i18n";

function providerLabel(provider: string | undefined, hasEmail: boolean, lang: string) {
  if (provider === "google") return "Google";
  if (provider === "apple") return "Apple";
  if (provider === "wechat") return lang === "en" ? "WeChat" : "微信";
  if (provider === "email" || hasEmail) return lang === "en" ? "Email" : "邮箱";
  return lang === "en" ? "Account" : "账号";
}

interface CreditStatus {
  creditsRemaining: number;
  creditsExpiresAt: string | null;
  hasActiveSubscription: boolean;
  subscriptionStatus: string | null;
  canUseAI: boolean;
}

function creditCopy(lang: string, status: CreditStatus | null) {
  if (!status) {
    return {
      title: lang === "en" ? "Checking credits" : lang === "zh-TW" ? "正在查詢額度" : "正在查询额度",
      line1: "...",
      line2: lang === "en" ? "AI credits" : lang === "zh-TW" ? "AI 額度" : "AI 额度",
      href: "/account/subscription",
    };
  }

  if (status.hasActiveSubscription) {
    return {
      title: lang === "en" ? "Mingli Pro active" : lang === "zh-TW" ? "Mingli Pro 已啟用" : "Mingli Pro 已启用",
      line1: lang === "en" ? "Pro" : "Pro",
      line2: lang === "en" ? "Unlimited" : lang === "zh-TW" ? "無限解讀" : "无限解读",
      href: "/account/subscription",
    };
  }

  const credits = status.creditsRemaining;
  return {
    title:
      lang === "en"
        ? `${credits} AI credits remaining`
        : lang === "zh-TW"
          ? `剩餘 ${credits} 次 AI 額度`
          : `剩余 ${credits} 次 AI 额度`,
    line1: String(credits),
    line2: lang === "en" ? "Credits" : lang === "zh-TW" ? "AI 額度" : "AI 额度",
    href: credits > 0 ? "/account/subscription" : "/pricing",
  };
}

function CreditBadge({ userId, lang }: { userId: string; lang: string }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<CreditStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    async function loadCredits() {
      try {
        const response = await fetch("/api/user/credits", { cache: "no-store" });
        const data = await response.json();
        if (!alive) return;
        setStatus(response.ok ? data : null);
      } catch {
        if (alive) setStatus(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadCredits();

    function refreshOnFocus() {
      if (document.visibilityState === "visible") loadCredits();
    }

    window.addEventListener("focus", loadCredits);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", loadCredits);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [userId, pathname]);

  const copy = creditCopy(lang, status);
  const isEmpty = status && !status.hasActiveSubscription && status.creditsRemaining <= 0;

  return (
    <Link
      href={copy.href}
      title={copy.title}
      className={[
        "group flex h-10 items-center gap-2 rounded-full border px-2 text-left transition-all sm:px-3",
        "bg-background/70 shadow-[0_0_28px_-20px_var(--jade)] backdrop-blur-md",
        isEmpty
          ? "border-brand/45 text-brand hover:bg-brand/10"
          : "border-jade/40 text-jade hover:border-jade/70 hover:bg-jade/10",
      ].join(" ")}
    >
      <span
        className={[
          "relative flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
          isEmpty
            ? "border-brand/45 bg-brand/10 text-brand"
            : "border-jade/45 bg-jade/10 text-jade",
        ].join(" ")}
      >
        <span className={loading ? "animate-pulse" : ""}>{copy.line1}</span>
        {!isEmpty && <span className="absolute inset-0 rounded-full shadow-[0_0_18px_rgba(118,220,199,0.28)]" />}
      </span>
      <span className="hidden flex-col leading-none md:flex">
        <span className="text-[10px] uppercase tracking-[0.14em] opacity-70">
          {lang === "en" ? "Balance" : lang === "zh-TW" ? "餘額" : "余额"}
        </span>
        <span className="mt-1 text-xs font-medium tracking-[-0.01em]">{copy.line2}</span>
      </span>
    </Link>
  );
}

export function SiteHeader({ onLoginClick }: { onLoginClick: () => void }) {
  const { user, loading, logout } = useAuth();
  const lang = useLang();

  return (
    <header className="sticky top-0 z-40 border-b border-foreground/10 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/home" className="flex items-center gap-3 group">
          <MingliSealMark className="size-8 drop-shadow-[0_0_18px_rgba(190,48,43,0.22)]" />
          <div className="flex flex-col">
            <span className="font-heading text-lg tracking-[-0.02em] text-foreground">{t(lang, "common.brand")}</span>
            <span className="text-[10px] text-muted-foreground -mt-1 tracking-[-0.02em]">{t(lang, "common.tagline")}</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link href="/hexagram" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.hexagram")}</Link>
          <Link href="/qian" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.qian")}</Link>
          <Link href="/ziwei" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.ziwei")}</Link>
          <Link href="/bazi" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.bazi")}</Link>
          <Link href="/naming" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.naming")}</Link>
          <Link href="/yinyuan" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.yinyuan")}</Link>
          <Link href="/fengshui" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.fengshui")}</Link>
          <Link href="/dream" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.dream")}</Link>
          <Link href="/huangli" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.huangli")}</Link>
          <Link href="/daily" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.daily")}</Link>
          <Link href="/my" className="px-3 py-1.5 text-sm tracking-[-0.02em] hover:text-jade transition-colors">{t(lang, "nav.my")}</Link>
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitcher />
          {loading ? (
            <div className="w-20 h-8" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <CreditBadge userId={user.id} lang={lang} />
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm tracking-[-0.02em]">{user.nickname || user.email || t(lang, "common.myReadings")}</span>
                <span className="text-[10px] text-muted-foreground tracking-[-0.02em]">{providerLabel(user.provider, Boolean(user.email), lang)}</span>
              </div>
              <Button onClick={logout} variant="ghost" size="sm" className="rounded-full">{t(lang, "common.logout")}</Button>
            </div>
          ) : (
            <Button onClick={onLoginClick} size="sm" className="rounded-full">
              {t(lang, "common.login")}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
