"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent, type FocusEvent } from "react";
import { AuthProvider, useAuth, type SessionUser } from "@/components/auth-context";
import { SiteHeader } from "@/components/site-header";
import { LangFooter } from "@/components/lang-footer";
import { MysticParticleBackground } from "@/components/mystic-particle-background";
import { LoginDialog } from "@/components/login-dialog";
import { useLang } from "@/lib/i18n";

export const GUEST_MODE_KEY = "mingli_guest_mode";

const LOCKED_ROUTES = [
  "/home",
  "/hexagram",
  "/qian",
  "/ziwei",
  "/bazi",
  "/naming",
  "/yinyuan",
  "/fengshui",
  "/huangli",
  "/dream",
  "/daily",
  "/my",
];

const LOCKED_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "textarea",
  "select",
  '[role="button"]',
  '[role="link"]',
  "[data-guest-lock]",
].join(",");

function isLockedRoute(pathname: string) {
  return LOCKED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AppChromeInner>{children}</AppChromeInner>
    </AuthProvider>
  );
}

function AppChromeInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, login, refresh } = useAuth();
  const lang = useLang();
  const isIntro = pathname === "/";
  const [loginOpen, setLoginOpen] = useState(false);
  const [guestSeen, setGuestSeen] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);

  useEffect(() => {
    setGuestSeen(window.localStorage.getItem(GUEST_MODE_KEY) === "1");
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const ref = url.searchParams.get("ref") || url.searchParams.get("invite") || url.searchParams.get("r");
    if (!ref) return;

    fetch("/api/referral/capture", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ref }),
    }).catch(() => {});

    url.searchParams.delete("ref");
    url.searchParams.delete("invite");
    url.searchParams.delete("r");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    if (user) {
      window.localStorage.removeItem(GUEST_MODE_KEY);
      setGuestSeen(false);
    }
  }, [user]);

  const guestLocked = !isIntro && isLockedRoute(pathname) && !loading && !user;

  function openRegistration() {
    setHintVisible(true);
    setLoginOpen(true);
    window.setTimeout(() => setHintVisible(false), 3200);
  }

  function isGuestLockedElement(target: EventTarget | null) {
    if (!(target instanceof Element)) return false;
    if (target.closest("[data-guest-allow]")) return false;
    return Boolean(target.closest(LOCKED_SELECTOR));
  }

  function blockGuestClick(event: MouseEvent<HTMLElement>) {
    if (!guestLocked || !isGuestLockedElement(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    openRegistration();
  }

  function blockGuestFocus(event: FocusEvent<HTMLElement>) {
    if (!guestLocked || !isGuestLockedElement(event.target)) return;
    event.preventDefault();
    (event.target as HTMLElement).blur();
    openRegistration();
  }

  async function handleLogin(userInfo: SessionUser) {
    login(userInfo);
    await refresh();
    window.localStorage.removeItem(GUEST_MODE_KEY);
    setGuestSeen(false);
    setLoginOpen(false);
  }

  const guestTitle =
    lang === "en"
      ? "Guest mode"
      : lang === "zh-TW"
        ? "遊客模式"
        : "游客模式";
  const guestMessage =
    lang === "en"
      ? "You can browse pages, but readings and form actions require registration."
      : lang === "zh-TW"
        ? "你可以瀏覽頁面，但排盤、填寫和解讀功能需要先註冊。"
        : "你可以浏览页面，但排盘、填写和解读功能需要先注册。";
  const guestAction =
    lang === "en"
      ? "Register / Sign in"
      : lang === "zh-TW"
        ? "註冊 / 登入"
        : "注册 / 登录";

  return (
    <>
      {!isIntro && <SiteHeader onLoginClick={() => setLoginOpen(true)} />}
      {!isIntro && <MysticParticleBackground />}
      <main
        className={isIntro ? "relative flex-1" : "relative z-10 flex-1"}
        data-guest-locked={guestLocked ? "true" : undefined}
        data-guest-mode={guestSeen ? "true" : undefined}
        onClickCapture={blockGuestClick}
        onFocusCapture={blockGuestFocus}
      >
        {children}
      </main>
      {!isIntro && guestLocked && (
        <div
          data-guest-allow
          className="fixed bottom-5 left-1/2 z-50 w-[min(92vw,560px)] -translate-x-1/2 rounded-lg border border-jade/35 bg-background/92 px-4 py-3 text-sm shadow-[0_18px_60px_-28px_rgba(118,220,199,0.45)] backdrop-blur-md"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-heading text-foreground">{guestTitle}</div>
              <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{guestMessage}</div>
            </div>
            <button
              type="button"
              onClick={openRegistration}
              className="shrink-0 rounded-md border border-jade/45 px-3 py-1.5 text-xs text-jade transition-colors hover:bg-jade/10"
            >
              {guestAction}
            </button>
          </div>
          {hintVisible && (
            <div className="mt-2 border-t border-foreground/10 pt-2 text-xs text-brand">
              {lang === "en" ? "Opening the registration panel..." : lang === "zh-TW" ? "正在打開註冊面板..." : "正在打开注册面板..."}
            </div>
          )}
        </div>
      )}
      <div className={isIntro ? "fixed inset-x-0 bottom-0 z-[60]" : "relative z-10"}>
        <LangFooter compact={isIntro} />
      </div>
      {!isIntro && !user && (
        <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleLogin} />
      )}
    </>
  );
}
