"use client";

import Link from "next/link";
import { useLang, t } from "@/lib/i18n";

export function MyLoginPrompt() {
  const lang = useLang();
  return (
    <div className="container mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="font-heading text-3xl mb-4">{t(lang, "page.my.title")}</h1>
      <p className="text-muted-foreground mb-6">{t(lang, "page.my.loginHint")}</p>
      <Link href="/home" className="text-brand hover:underline">
        {lang === "en" ? "Back to Home →" : "返回首页 →"}
      </Link>
    </div>
  );
}
