"use client";

import { cn } from "@/lib/utils";

export function MingliSealMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("block shrink-0", className)}
    >
      <defs>
        <linearGradient id="sealVermilion" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d35145" />
          <stop offset="56%" stopColor="#aa3029" />
          <stop offset="100%" stopColor="#6f1b18" />
        </linearGradient>
        <radialGradient id="sealGlow" cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#f0c36d" stopOpacity="0.24" />
          <stop offset="58%" stopColor="#bb382f" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#3d0808" stopOpacity="0.2" />
        </radialGradient>
      </defs>

      <rect x="5" y="5" width="54" height="54" rx="10" fill="url(#sealVermilion)" />
      <rect x="5.6" y="5.6" width="52.8" height="52.8" rx="9.4" fill="url(#sealGlow)" />
      <circle cx="32" cy="32" r="20.5" fill="none" stroke="#f7ead0" strokeWidth="1.4" strokeOpacity="0.52" />
      <circle cx="32" cy="32" r="14.2" fill="none" stroke="#8ee4d1" strokeWidth="1" strokeOpacity="0.38" />

      <g stroke="#f7ead0" strokeLinecap="round" strokeWidth="3.2">
        <path d="M22 21.5h20" />
        <path d="M22 31.8h7.2M34.8 31.8H42" />
        <path d="M22 42.1h20" />
      </g>

      <g fill="#8ee4d1" opacity="0.92">
        <circle cx="46.3" cy="17.8" r="1.35" />
        <circle cx="16.4" cy="36.4" r="1.15" />
        <circle cx="42.6" cy="47.5" r="1" />
      </g>
      <path d="M32 14.2v5.2M32 44.6v5.2M14.2 32h5.2M44.6 32h5.2" stroke="#f2dcb3" strokeWidth="1.2" strokeLinecap="round" opacity="0.42" />
    </svg>
  );
}
