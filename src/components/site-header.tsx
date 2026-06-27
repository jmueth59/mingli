"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "./auth-context";
import { LoginDialog } from "./login-dialog";
import { LangSwitcher } from "./lang-switcher";
import { Button } from "./ui/button";
import { useLang, t } from "@/lib/i18n";

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const lang = useLang();

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-brand to-brand/60 flex items-center justify-center text-white font-heading font-bold">
            卦
          </div>
          <div className="flex flex-col">
            <span className="font-heading text-lg font-semibold tracking-wide">{t(lang, "common.brand")}</span>
            <span className="text-[10px] text-muted-foreground -mt-1">{t(lang, "common.tagline")}</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link href="/hexagram" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.hexagram")}</Link>
          <Link href="/qian" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.qian")}</Link>
          <Link href="/ziwei" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.ziwei")}</Link>
          <Link href="/bazi" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.bazi")}</Link>
          <Link href="/naming" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.naming")}</Link>
          <Link href="/yinyuan" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.yinyuan")}</Link>
          <Link href="/fengshui" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.fengshui")}</Link>
          <Link href="/dream" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.dream")}</Link>
          <Link href="/huangli" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.huangli")}</Link>
          <Link href="/daily" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.daily")}</Link>
          <Link href="/my" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">{t(lang, "nav.my")}</Link>
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitcher />
          {loading ? (
            <div className="w-20 h-8" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-medium">{user.nickname || user.email || t(lang, "common.myReadings")}</span>
                <span className="text-[10px] text-muted-foreground">{user.email ? (lang === "en" ? "Email" : "邮箱") : (lang === "en" ? "WeChat" : "微信")}</span>
              </div>
              <Button onClick={logout} variant="ghost" size="sm">{t(lang, "common.logout")}</Button>
            </div>
          ) : (
            <Button onClick={() => setLoginOpen(true)} size="sm" className="bg-brand text-brand-foreground hover:bg-brand/90">
              {t(lang, "common.login")}
            </Button>
          )}
        </div>
      </div>

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={() => {
          window.location.reload();
        }}
      />
    </header>
  );
}
