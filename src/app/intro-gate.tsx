"use client";

import { useRouter } from "next/navigation";
import { LoginDialog } from "@/components/login-dialog";
import { useAuth, type SessionUser } from "@/components/auth-context";
import { GUEST_MODE_KEY } from "@/components/app-chrome";
import { useLang } from "@/lib/i18n";

export function IntroGate() {
  const router = useRouter();
  const { user, login, refresh } = useAuth();
  const lang = useLang();
  // 引导页 — LoginDialog 永远挂载, 鼠标 hover 右边自动滑出
  // 不需要 loginOpen state 触发 (Codex 原始 hover-to-open 行为)

  const isEn = lang === "en";
  const isTw = lang === "zh-TW";

  function guestEnter() {
    window.localStorage.setItem(GUEST_MODE_KEY, "1");
    router.push("/home");
  }

  async function handleLogin(userInfo: SessionUser) {
    login(userInfo);
    await refresh();
    window.localStorage.removeItem(GUEST_MODE_KEY);
    router.push("/home");
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black">
      <iframe
        src="/prototypes/bagua-heart.html"
        title="问卦 mingli 八卦引导动画"
        className="absolute inset-0 h-full w-full border-0"
      />
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_48%,transparent_0,transparent_28%,rgba(0,0,0,0.18)_60%,rgba(0,0,0,0.52)_100%)]" />
      {/* 右下角浮动按钮: 仅"以游客模式浏览" (登录走 drawer hover) */}
      <div className="absolute right-5 bottom-20 z-20 flex flex-col items-end gap-2 md:right-10">
        {user ? (
          <button
            type="button"
            onClick={() => router.push("/home")}
            className="rounded-full border border-vermilion/60 bg-vermilion/12 px-5 py-2 text-sm text-vermilion transition-colors hover:bg-vermilion/20"
          >
            {isEn ? "Enter Mingli" : isTw ? "進入問卦" : "进入问卦"}
          </button>
        ) : (
          <button
            type="button"
            onClick={guestEnter}
            className="rounded-full border border-white/15 bg-white/[0.03] px-4 py-1.5 text-xs text-white/60 transition-colors hover:border-white/30 hover:text-white"
          >
            {isEn ? "Continue as guest" : isTw ? "以遊客模式瀏覽" : "以游客模式浏览"}
          </button>
        )}
      </div>
      <LoginDialog open={true} onClose={() => router.push("/home")} onLogin={handleLogin} />
    </div>
  );
}
