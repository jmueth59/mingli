"use client";

import Link from "next/link";
import { Mail, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth, type SessionUser } from "./auth-context";
import { LangSwitcher } from "./lang-switcher";
import { Button } from "./ui/button";
import { MingliSealMark } from "./mingli-seal-mark";
import { toTraditional, useLang, t, type Lang } from "@/lib/i18n";

function localized(lang: Lang, zh: string, en: string) {
  if (lang === "en") return en;
  return lang === "zh-TW" ? toTraditional(zh) : zh;
}

function providerLabel(provider: string | undefined, hasEmail: boolean, lang: Lang) {
  if (provider === "google") return "Google";
  if (provider === "apple") return "Apple";
  if (provider === "wechat") return localized(lang, "微信", "WeChat");
  if (provider === "email" || hasEmail) return localized(lang, "邮箱", "Email");
  return localized(lang, "账号", "Account");
}

interface CreditStatus {
  creditsRemaining: number;
  creditsExpiresAt: string | null;
  hasActiveSubscription: boolean;
  subscriptionStatus: string | null;
  subscriptionCurrentPeriodEnd: string | null;
  canUseAI: boolean;
  referralCode?: string | null;
  referralUrl?: string | null;
  dailyCheckin?: {
    checkedToday: boolean;
    checkinDate: string;
  };
}

function creditCopy(lang: Lang, status: CreditStatus | null) {
  if (!status) {
    return {
      title: lang === "en" ? "Checking credits" : lang === "zh-TW" ? "正在查詢額度" : "正在查询额度",
      line1: "...",
      line2: lang === "en" ? "AI credits" : lang === "zh-TW" ? "AI 額度" : "AI 额度",
      href: "/account/subscription",
    };
  }

  if (status.hasActiveSubscription) {
    const credits = status.creditsRemaining;
    return {
      title: lang === "en"
        ? `Mingli Pro · ${credits} credits banked`
        : lang === "zh-TW"
          ? `Mingli Pro · ${credits} 次額度備用`
          : `Mingli Pro · ${credits} 次额度备用`,
      line1: String(credits),
      line2: "Pro",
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

function CreditBadge({ userId, lang }: { userId: string; lang: Lang }) {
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
    window.addEventListener("mingli:credits-updated", loadCredits);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", loadCredits);
      window.removeEventListener("mingli:credits-updated", loadCredits);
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

function displayName(user: SessionUser) {
  return (user.nickname || user.email?.split("@")[0] || "").trim();
}

function formatDate(value: string | null | undefined, lang: Lang) {
  if (!value) return localized(lang, "未开通", "Not active");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return localized(lang, "未开通", "Not active");
  return date.toLocaleDateString(lang === "en" ? "en-US" : lang === "zh-TW" ? "zh-TW" : "zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function AccountMenu({ user, lang, onLogout }: { user: SessionUser; lang: Lang; onLogout: () => void }) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<CreditStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    async function loadStatus() {
      try {
        const response = await fetch("/api/user/credits", { cache: "no-store" });
        const data = await response.json();
        if (alive) setStatus(response.ok ? data : null);
      } catch {
        if (alive) setStatus(null);
      }
    }
    loadStatus();
    function refreshOnFocus() {
      if (document.visibilityState === "visible") loadStatus();
    }

    window.addEventListener("focus", loadStatus);
    window.addEventListener("mingli:credits-updated", loadStatus);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", loadStatus);
      window.removeEventListener("mingli:credits-updated", loadStatus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const isPro = Boolean(status?.hasActiveSubscription);
  const name = displayName(user);
  const honorific = isPro
    ? localized(lang, "享友", "Patron")
    : localized(lang, "问友", "Friend");
  const accountName = name ? (lang === "en" ? `${honorific} ${name}` : `${honorific}${name}`) : honorific;
  const subscriptionLine = isPro
    ? `${localized(lang, "到期", "Expires")} ${formatDate(status?.subscriptionCurrentPeriodEnd, lang)}`
    : localized(lang, "订阅为享友", "Subscribe as Patron");

  async function claimCheckin() {
    setBusy(true);
    setActionError(null);
    try {
      const response = await fetch("/api/user/checkin", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || localized(lang, "签到失败，请重试", "Check-in failed. Please try again."));
      setStatus((current) => current ? {
        ...current,
        creditsRemaining: data.creditsRemaining ?? current.creditsRemaining,
        creditsExpiresAt: data.creditsExpiresAt ?? current.creditsExpiresAt,
        dailyCheckin: {
          checkedToday: true,
          checkinDate: data.checkin?.checkinDate || current.dailyCheckin?.checkinDate || "",
        },
      } : current);
      window.dispatchEvent(new Event("mingli:credits-updated"));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : localized(lang, "签到失败，请重试", "Check-in failed. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function copyReferral() {
    if (!status?.referralUrl) return;
    setActionError(null);
    try {
      if (!navigator.clipboard) throw new Error(localized(lang, "浏览器不支持复制，请手动复制链接", "Copy is unavailable in this browser."));
      await navigator.clipboard.writeText(status.referralUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : localized(lang, "复制失败，请重试", "Copy failed. Please try again."));
    }
  }

  return (
    <div ref={rootRef} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex max-w-[172px] flex-col items-end rounded-lg border border-transparent px-1.5 py-1 text-right transition-all hover:border-jade/30 hover:bg-jade/18 hover:shadow-[0_0_24px_-14px_var(--jade)]"
      >
        <span className="truncate text-sm tracking-[-0.01em] text-foreground">{accountName}</span>
        <span className="truncate text-[10px] text-muted-foreground tracking-[-0.01em]">{subscriptionLine}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-64 rounded-lg border border-border/50 bg-popover/95 p-3 text-sm text-popover-foreground shadow-[0_18px_60px_-32px_var(--jade)] backdrop-blur-md"
        >
          <div className="border-b border-border/45 pb-3">
            <div className="font-heading text-base">{accountName}</div>
            <div className="mt-1 text-xs text-muted-foreground">{providerLabel(user.provider, Boolean(user.email), lang)}</div>
          </div>

          <div className="space-y-2 border-b border-border/45 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{localized(lang, "可用额度", "Credits")}</span>
              <span className="text-jade">{isPro ? localized(lang, "无限", "Unlimited") : `${status?.creditsRemaining ?? "..."}`}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{localized(lang, "月卡状态", "Monthly plan")}</span>
              <span>{isPro ? formatDate(status?.subscriptionCurrentPeriodEnd, lang) : localized(lang, "未开通", "Inactive")}</span>
            </div>
            {!isPro && (
              <Link
                href="/pricing"
                onClick={() => setOpen(false)}
                className="flex h-8 items-center justify-center rounded-md border border-brand/35 bg-brand/10 text-xs text-brand transition-colors hover:bg-brand/15"
              >
                {localized(lang, "订阅为享友", "Subscribe as Patron")}
              </Link>
            )}
          </div>

          <div className="space-y-2 border-b border-border/45 py-3">
            <button
              type="button"
              onClick={claimCheckin}
              disabled={busy || status?.dailyCheckin?.checkedToday}
              className="flex h-8 w-full items-center justify-between rounded-md border border-jade/30 px-2.5 text-xs text-jade transition-colors hover:bg-jade/10 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <span>{status?.dailyCheckin?.checkedToday ? localized(lang, "今日已签到", "Checked in today") : localized(lang, "每日签到", "Daily check-in")}</span>
              <span>+2</span>
            </button>
            <button
              type="button"
              onClick={copyReferral}
              className="flex h-8 w-full items-center justify-between rounded-md border border-border/50 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <span>{copied
                ? localized(lang, "已复制", "Copied")
                : lang === "zh-TW" ? "推廣可得 10 額度" : localized(lang, "推广得 10 credits", "Refer for 10 credits")}</span>
              <span>{status?.referralCode || "..."}</span>
            </button>
            {actionError && <p role="alert" className="text-xs leading-5 text-destructive">{actionError}</p>}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="mt-3 h-8 w-full rounded-md text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {t(lang, "common.logout")}
          </button>
        </div>
      )}
    </div>
  );
}

export function SiteHeader({ onLoginClick }: { onLoginClick: () => void }) {
  const { user, loading, logout } = useAuth();
  const lang = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  // 路由变化时收起移动菜单
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const mobileGroups: { zh: string; en: string; links: { href: string; label: string }[] }[] = [
    {
      zh: "问事",
      en: "Ask",
      links: [
        { href: "/hexagram", label: t(lang, "nav.hexagram") },
        { href: "/qian", label: t(lang, "nav.qian") },
        { href: "/yinyuan", label: t(lang, "nav.yinyuan") },
        { href: "/dream", label: t(lang, "nav.dream") },
      ],
    },
    {
      zh: "命盘",
      en: "Charts",
      links: [
        { href: "/ziwei", label: t(lang, "nav.ziwei") },
        { href: "/bazi", label: t(lang, "nav.bazi") },
        { href: "/naming", label: t(lang, "nav.naming") },
        { href: "/fengshui", label: t(lang, "nav.fengshui") },
      ],
    },
    {
      zh: "日常",
      en: "Daily",
      links: [
        { href: "/huangli", label: t(lang, "nav.huangli") },
        { href: "/daily", label: t(lang, "nav.daily") },
        { href: "/my", label: t(lang, "nav.my") },
      ],
    },
    {
      zh: "内容库",
      en: "Library",
      links: [
        { href: "/gua", label: localized(lang, "六十四卦详解", "64 Hexagrams") },
        { href: "/lingqian", label: localized(lang, "灵签详解", "50 Verses") },
        { href: "/shengxiao", label: localized(lang, "十二生肖", "12 Zodiac Signs") },
        { href: "/riqi", label: localized(lang, "黄历查询", "Almanac by Date") },
        { href: "/zhishi", label: localized(lang, "命理科普", "Guides") },
      ],
    },
  ];
  const navLinkClass =
    "shrink-0 whitespace-nowrap px-2 py-1.5 text-sm tracking-[-0.01em] hover:text-jade transition-colors xl:px-3";

  return (
    <header className="sticky top-0 z-40 border-b border-foreground/10 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-3 group">
          <MingliSealMark className="size-8 drop-shadow-[0_0_18px_rgba(190,48,43,0.22)]" />
          <div className="flex flex-col">
            <span className="font-heading text-lg tracking-[-0.02em] text-foreground">{t(lang, "common.brand")}</span>
            <span className="text-[10px] text-muted-foreground -mt-1 tracking-[-0.02em]">{t(lang, "common.tagline")}</span>
          </div>
        </Link>

        <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 md:flex lg:gap-1">
          <Link href="/hexagram" className={navLinkClass}>{t(lang, "nav.hexagram")}</Link>
          <Link href="/qian" className={navLinkClass}>{t(lang, "nav.qian")}</Link>
          <Link href="/ziwei" className={navLinkClass}>{t(lang, "nav.ziwei")}</Link>
          <Link href="/bazi" className={navLinkClass}>{t(lang, "nav.bazi")}</Link>
          <Link href="/naming" className={navLinkClass}>{t(lang, "nav.naming")}</Link>
          <Link href="/yinyuan" className={navLinkClass}>{t(lang, "nav.yinyuan")}</Link>
          <Link href="/fengshui" className={navLinkClass}>{t(lang, "nav.fengshui")}</Link>
          <Link href="/dream" className={navLinkClass}>{t(lang, "nav.dream")}</Link>
          <Link href="/huangli" className={navLinkClass}>{t(lang, "nav.huangli")}</Link>
          <Link href="/daily" className={navLinkClass}>{t(lang, "nav.daily")}</Link>
          <Link href="/my" className={navLinkClass}>{t(lang, "nav.my")}</Link>
          <Link href="/pricing" className={`${navLinkClass} text-brand`}>{localized(lang, "定价", "Pricing")}</Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? localized(lang, "关闭菜单", "Close menu") : localized(lang, "打开菜单", "Open menu")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-jade/15 md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <a
            href="mailto:help@mingli.dev"
            aria-label={t(lang, "help.aria")}
            title={t(lang, "help.title")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-jade/15 hover:text-foreground"
          >
            <Mail className="h-4 w-4" />
          </a>
          <LangSwitcher />
          {loading ? (
            <div className="w-20 h-8" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <CreditBadge userId={user.id} lang={lang} />
              <AccountMenu user={user} lang={lang} onLogout={logout} />
              <Button onClick={logout} variant="ghost" size="sm" className="rounded-full sm:hidden">{t(lang, "common.logout")}</Button>
            </div>
          ) : (
            <Button onClick={onLoginClick} size="sm" className="rounded-full">
              {t(lang, "common.login")}
            </Button>
          )}
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label={localized(lang, "移动端导航", "Mobile navigation")}
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-foreground/10 bg-background/95 px-4 py-4 backdrop-blur-md md:hidden"
        >
          {mobileGroups.map((group) => (
            <div key={group.zh} className="mb-4 last:mb-1">
              <div className="mb-1.5 text-xs tracking-[0.18em] text-brand">
                {localized(lang, group.zh, group.en)}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {group.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 py-2 text-base text-foreground transition-colors hover:bg-jade/10 hover:text-jade"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <Link
            href="/pricing"
            onClick={() => setMenuOpen(false)}
            className="mt-2 flex min-h-11 items-center justify-center rounded-full border border-brand/45 px-4 py-2 text-base text-brand transition-colors hover:bg-brand/10"
          >
            {localized(lang, "定价", "Pricing")}
          </Link>
        </nav>
      )}
    </header>
  );
}
