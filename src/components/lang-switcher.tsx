"use client";

import { useLang, useSetLang, LANGS, type Lang } from "@/lib/i18n";

export function LangSwitcher() {
  const current = useLang();
  const setLang = useSetLang();

  return (
    <div className="flex items-center gap-0.5 text-xs rounded-md border border-border/40 overflow-hidden">
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code as Lang)}
          className={`px-2 py-1 transition-colors ${
            current === l.code
              ? "bg-brand text-brand-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-accent"
          }`}
          title={l.label}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
