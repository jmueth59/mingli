"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useLang, useSetLang, LANGS, type Lang } from "@/lib/i18n";

export function LangSwitcher() {
  const current = useLang();
  const setLang = useSetLang();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const currentLang = LANGS.find((l) => l.code === current) || LANGS[0];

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

  function chooseLang(lang: Lang) {
    setLang(lang);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative text-xs">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-10 items-center gap-1.5 rounded-full border border-border/45 bg-background/70 px-3 text-foreground transition-colors hover:border-jade/45 hover:bg-jade/10"
        title={currentLang.label}
      >
        <span className="min-w-5 text-center font-semibold">{currentLang.short}</span>
        <ChevronDownIcon className={`size-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-32 overflow-hidden rounded-lg border border-border/50 bg-popover/95 p-1 text-popover-foreground shadow-[0_18px_50px_-30px_var(--jade)] backdrop-blur-md"
        >
          {LANGS.map((l) => {
            const selected = current === l.code;
            return (
              <button
                key={l.code}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => chooseLang(l.code as Lang)}
                className={[
                  "flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left transition-colors",
                  selected
                    ? "bg-brand/16 text-brand"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                ].join(" ")}
              >
                <span>{l.label}</span>
                {selected && <CheckIcon className="size-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
