"use client";

// P2 内容长尾页共享 UI: 面包屑 / FAQ / CTA / 免责 / 英文摘要
// 文案机制与全站一致: zh 原文, zh-TW 逐字繁化, en 标题/摘要级 (正文保留中文并标注)

import Link from "next/link";
import { toTraditional, useLang } from "@/lib/i18n";

export function useC() {
  const lang = useLang();
  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;
  return { lang, c };
}

export interface Crumb {
  labelZh: string;
  labelEn: string;
  href?: string;
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  const { c } = useC();
  return (
    <nav aria-label="breadcrumb" className="text-xs text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-jade">
                {c(item.labelZh, item.labelEn)}
              </Link>
            ) : (
              <span className="text-foreground">{c(item.labelZh, item.labelEn)}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function EnSummary({ titleEn, summaryEn }: { titleEn: string; summaryEn: string }) {
  const { lang } = useC();
  if (lang !== "en") return null;
  return (
    <div className="rounded-xl border border-jade/30 bg-card/60 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
      <p className="font-heading text-base text-foreground">{titleEn}</p>
      <p className="mt-1">{summaryEn}</p>
      <p className="mt-2 text-xs">
        Full text below is in Chinese; this summary is the English edition for now.
      </p>
    </div>
  );
}

export function SectionTitle({ zh, en }: { zh: string; en: string }) {
  const { c } = useC();
  return <h2 className="font-heading text-xl text-foreground md:text-2xl">{c(zh, en)}</h2>;
}

export interface FaqItem {
  qZh: string;
  aZh: string;
}

export function FaqBlock({ items }: { items: FaqItem[] }) {
  const { c, lang } = useC();
  return (
    <section className="mt-12">
      <SectionTitle zh="常见问题" en="FAQ" />
      <div className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10">
        {items.map((item) => (
          <details key={item.qZh} className="group py-4">
            <summary className="cursor-pointer list-none font-heading text-base text-foreground marker:hidden">
              {lang === "en" ? item.qZh : c(item.qZh, item.qZh)}
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {lang === "en" ? item.aZh : c(item.aZh, item.aZh)}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CtaCard({
  href,
  titleZh,
  titleEn,
  descZh,
  descEn,
  buttonZh,
  buttonEn,
}: {
  href: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  buttonZh: string;
  buttonEn: string;
}) {
  const { c } = useC();
  return (
    <section className="mt-12 rounded-2xl border border-brand/30 bg-card/60 px-5 py-6 text-center">
      <h2 className="font-heading text-xl text-foreground">{c(titleZh, titleEn)}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        {c(descZh, descEn)}
      </p>
      <Link
        href={href}
        className="mt-4 inline-block rounded-full border border-brand/60 px-6 py-2.5 text-sm text-brand transition-colors hover:bg-brand/10"
      >
        {c(buttonZh, buttonEn)}
      </Link>
    </section>
  );
}

export function Disclaimer() {
  const { c } = useC();
  return (
    <p className="mt-10 text-center text-xs leading-relaxed text-muted-foreground">
      {c(
        "问卦 mingli · 本页内容为传统文化整理，仅供文化研究与娱乐参考，不构成医疗、投资、法律等专业建议。",
        "Mingli · Traditional-culture reference for study and entertainment only; not medical, financial or legal advice.",
      )}
    </p>
  );
}

/** 工具页内链条: 从工具页链向对应内容库 (游客可点) */
export function ContentLinkStrip({
  href,
  labelZh,
  labelEn,
}: {
  href: string;
  labelZh: string;
  labelEn: string;
}) {
  const { c } = useC();
  return (
    <div data-guest-allow className="container mx-auto max-w-3xl px-4 pt-3">
      <p className="text-center text-xs text-muted-foreground">
        <Link href={href} className="underline transition-colors hover:text-jade">
          {c(labelZh, labelEn)}
        </Link>
      </p>
    </div>
  );
}

/** 卦象图: 六爻自上而下绘制 (lines 自下而上) */
export function HexagramFigure({
  lines,
  highlight,
  size = "md",
}: {
  lines: boolean[];
  highlight?: number; // 自下而上的爻位 index
  size?: "sm" | "md";
}) {
  const w = size === "sm" ? "w-14" : "w-24";
  const h = size === "sm" ? "h-1.5" : "h-2.5";
  const gap = size === "sm" ? "gap-1" : "gap-2";
  return (
    <div className={`flex flex-col-reverse ${gap}`} aria-hidden>
      {lines.map((yang, i) => {
        const color = highlight === i ? "bg-vermilion" : "bg-brand";
        return yang ? (
          <div key={i} className={`${w} ${h} rounded-sm ${color}`} />
        ) : (
          <div key={i} className={`${w} flex justify-between`}>
            <div className={`${h} w-[42%] rounded-sm ${color}`} />
            <div className={`${h} w-[42%] rounded-sm ${color}`} />
          </div>
        );
      })}
    </div>
  );
}
