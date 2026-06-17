"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "./auth-context";
import { LoginDialog } from "./login-dialog";
import { Button } from "./ui/button";

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-brand to-brand/60 flex items-center justify-center text-white font-heading font-bold">
            卦
          </div>
          <div className="flex flex-col">
            <span className="font-heading text-lg font-semibold tracking-wide">问卦 mingli</span>
            <span className="text-[10px] text-muted-foreground -mt-1">专业 AI 解读师</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link href="/hexagram" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">周易</Link>
          <Link href="/qian" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">灵签</Link>
          <Link href="/ziwei" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">紫微</Link>
          <Link href="/bazi" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">八字</Link>
          <Link href="/naming" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">起名</Link>
          <Link href="/my" className="px-3 py-1.5 text-sm hover:text-brand transition-colors">我的</Link>
        </nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="w-20 h-8" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-medium">{user.nickname || user.email || "用户"}</span>
                <span className="text-[10px] text-muted-foreground">{user.email ? "邮箱" : "微信"}</span>
              </div>
              <Button onClick={logout} variant="ghost" size="sm">退出</Button>
            </div>
          ) : (
            <Button onClick={() => setLoginOpen(true)} size="sm" className="bg-brand text-brand-foreground hover:bg-brand/90">
              登录
            </Button>
          )}
        </div>
      </div>

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={(u) => {
          // 简单同步
          window.location.reload();
        }}
      />
    </header>
  );
}
