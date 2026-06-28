"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Baby,
  BookOpen,
  CalendarDays,
  CircleDot,
  Compass,
  Heart,
  Home,
  Moon,
  ScanLine,
  ScrollText,
  Sparkles,
} from "lucide-react";

const ORACLE_LINKS: {
  href: string;
  icon: LucideIcon;
  label: string;
  sigil: string;
}[] = [
  { href: "/hexagram", icon: Compass, label: "周易", sigil: "乾" },
  { href: "/qian", icon: ScrollText, label: "灵签", sigil: "签" },
  { href: "/ziwei", icon: Sparkles, label: "紫微", sigil: "星" },
  { href: "/bazi", icon: CircleDot, label: "八字", sigil: "命" },
  { href: "/naming", icon: Baby, label: "起名", sigil: "名" },
  { href: "/yinyuan", icon: Heart, label: "姻缘", sigil: "缘" },
  { href: "/fengshui", icon: Home, label: "风水", sigil: "宅" },
  { href: "/huangli", icon: CalendarDays, label: "黄历", sigil: "日" },
  { href: "/dream", icon: Moon, label: "解梦", sigil: "梦" },
  { href: "/daily", icon: ScanLine, label: "每日", sigil: "卜" },
  { href: "/my", icon: BookOpen, label: "我的", sigil: "录" },
];

const CATEGORY_GROUPS = [
  {
    title: "问事推演",
    items: ORACLE_LINKS.filter((item) => ["/hexagram", "/qian", "/daily"].includes(item.href)),
  },
  {
    title: "命盘格局",
    items: ORACLE_LINKS.filter((item) => ["/bazi", "/ziwei"].includes(item.href)),
  },
  {
    title: "人事姻名",
    items: ORACLE_LINKS.filter((item) => ["/yinyuan", "/naming", "/dream"].includes(item.href)),
  },
  {
    title: "时空宅运",
    items: ORACLE_LINKS.filter((item) => ["/fengshui", "/huangli", "/my"].includes(item.href)),
  },
];

const STAR_POINTS = [
  [8, 18], [18, 72], [28, 28], [37, 82], [46, 14], [55, 68],
  [64, 24], [73, 78], [82, 18], [91, 62], [14, 43], [32, 57],
  [50, 38], [68, 51], [86, 36], [6, 88], [24, 8], [42, 92],
  [60, 7], [78, 91], [95, 12], [12, 61], [72, 8], [88, 83],
];

const ORBIT_LINES = Array.from({ length: 16 }, (_, index) => index);
const TALISMAN_PANELS = Array.from({ length: 12 }, (_, index) => index);
const HEXAGRAM_LINES = [true, false, true, true, false, false];

export function HomeClient() {
  const [entered, setEntered] = useState(false);

  function handleEnterKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setEntered(true);
    }
  }

  return (
    <div className={`mingli-landing mingli-visual-landing relative overflow-hidden ${entered ? "mingli-entered" : ""}`}>
      <div aria-hidden className="mingli-ink-field" />
      <div aria-hidden className="mingli-tech-grid" />
      <div aria-hidden className="mingli-cinema-vignette" />
      <div aria-hidden className="mingli-cinema-sweep" />
      <div aria-hidden className="mingli-red-thread" />
      {/* 语义 h1 (sr-only): 屏幕阅读器 + SEO 看到, 视觉用户不显示 */}
      <h1 className="sr-only">问卦 mingli — 周易/紫微/八字/灵签/起名/姻缘/风水的 AI 命理解读平台</h1>

      <div aria-hidden className="mingli-starfield">
        {STAR_POINTS.map(([left, top], index) => (
          <span
            key={index}
            style={{
              "--delay": `${index * -0.22}s`,
              left: `${left}%`,
              top: `${top}%`,
            } as CSSProperties}
          />
        ))}
      </div>

      {!entered ? (
        <section
          className="mingli-intro-scene relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl cursor-pointer place-items-center px-4 py-8 md:px-6"
          role="button"
          tabIndex={0}
          aria-label="进入分类主界面"
          onClick={() => setEntered(true)}
          onKeyDown={handleEnterKey}
        >
          <CinematicGate />
          <FlowingTalismanDock />
        </section>
      ) : (
        <section className="relative mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 md:px-6">
          <CinematicBackdrop />

          <motion.div
            className="mingli-category-shell"
            initial={{ opacity: 0, y: 28, scale: 0.98, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mingli-category-grid">
              {CATEGORY_GROUPS.map((group, groupIndex) => (
                <motion.div
                  key={group.title}
                  className="mingli-category-panel"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.52, delay: 0.12 + groupIndex * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="mingli-category-title">{group.title}</div>
                  <div className="mingli-category-items">
                    {group.items.map((item) => (
                      <Link key={item.href} href={item.href} className="mingli-category-link">
                        <span>{item.sigil}</span>
                        <item.icon className="size-4" />
                        <b>{item.label}</b>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <FlowingTalismanDock compact />
        </section>
      )}
    </div>
  );
}

function CinematicGate() {
  return (
    <div aria-hidden className="mingli-cinematic-gate">
      <motion.div
        className="mingli-gate-stage"
        initial={{ opacity: 0, scale: 0.92, filter: "blur(18px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mingli-ritual-veil" />
        <div className="mingli-ink-clouds">
          <span />
          <span />
          <span />
        </div>

        <div className="mingli-mountain-reel">
          <span />
          <span />
          <span />
        </div>

        <svg className="mingli-mountain-svg" viewBox="0 0 900 360" preserveAspectRatio="none">
          <path d="M0 246 C80 212 128 224 190 184 C248 146 296 160 350 114 C414 58 474 108 524 88 C590 62 640 124 700 118 C780 108 830 156 900 134 L900 360 L0 360 Z" />
          <path d="M0 286 C92 252 168 270 242 224 C304 186 356 208 418 170 C500 120 548 178 612 156 C690 130 752 198 900 168 L900 360 L0 360 Z" />
          <path d="M64 194 C126 166 162 172 224 134 C282 98 332 128 392 82 C472 22 536 86 598 70 C676 50 730 112 816 92" />
        </svg>

        <div className="mingli-celestial-disc">
          {ORBIT_LINES.map((line) => (
            <span key={line} style={{ "--angle": `${line * 22.5}deg` } as CSSProperties} />
          ))}
        </div>

        <div className="mingli-compass-ignition">
          <span />
          <span />
          <span />
        </div>

        <div className="mingli-gate-rings">
          <span />
          <span />
          <span />
        </div>

        <div className="mingli-talisman-field">
          {TALISMAN_PANELS.map((panel) => (
            <span
              key={panel}
              style={{
                "--angle": `${panel * 30}deg`,
                "--angle-back": `${panel * -30}deg`,
                "--orbit-delay": `${panel * -0.9}s`,
                "--pulse-delay": `${panel * -0.24}s`,
              } as CSSProperties}
            >
              <i />
              <i />
              <i />
            </span>
          ))}
        </div>

        <div className="mingli-seal-core">
          <span className="mingli-seal-mark">卦</span>
          <i />
          <i />
          <i />
        </div>

        <div className="mingli-hexagram-build mingli-hero-hexagram">
          {HEXAGRAM_LINES.map((solid, index) => (
            <span
              key={index}
              className={solid ? "solid" : "broken"}
              style={{ "--delay": `${index * 0.18}s` } as CSSProperties}
            />
          ))}
        </div>

        <div className="mingli-ai-scan" />
        <div className="mingli-ink-burst" />
      </motion.div>
    </div>
  );
}

function CinematicBackdrop() {
  return (
    <div aria-hidden className="mingli-category-backdrop">
      <CinematicGate />
    </div>
  );
}

function FlowingTalismanDock({ compact = false }: { compact?: boolean }) {
  const streamItems = [...ORACLE_LINKS, ...ORACLE_LINKS];

  return (
    <nav className={`mingli-talisman-stream ${compact ? "mingli-talisman-stream-compact" : ""}`} aria-label="命理工具入口">
      <div className="mingli-talisman-stream-track">
        {streamItems.map((item, index) => (
          <Link
            key={`${item.href}-${index}`}
            href={item.href}
            aria-label={item.label}
            className="mingli-flow-talisman"
            onClick={(event) => event.stopPropagation()}
          >
            <span>{item.sigil}</span>
            <em>
              <i />
              <i />
              <i />
            </em>
          </Link>
        ))}
      </div>
    </nav>
  );
}
