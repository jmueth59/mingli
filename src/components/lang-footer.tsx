"use client";

import { useLang, t } from "@/lib/i18n";

export function LangFooter() {
  const lang = useLang();
  return (
    <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
      <div className="container mx-auto max-w-5xl px-4">
        <p>{t(lang, "footer.disclaimer")}</p>
      </div>
    </footer>
  );
}
