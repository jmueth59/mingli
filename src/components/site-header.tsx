"use client";

import Link from "next/link";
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
