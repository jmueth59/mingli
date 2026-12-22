"use client";

import Link from "next/link";
import type { Gua, TrigramInfo } from "@/lib/content/gua";
import {
  Breadcrumb,
  CtaCard,
  Disclaimer,
  EnSummary,
  FaqBlock,
  HexagramFigure,
  SectionTitle,
  useC,
  type FaqItem,
} from "@/components/content/content-ui";

interface ChangedItem {
  yaoName: string;
  sequence: number;
  fullName: string;
}

interface RelationItem {
  label: string;
  note: string;
  sequence: number;
  fullName: string;
  lines: boolean[];
}

export function GuaDetailClient({
  gua,
  lines,
  upper,
  lower,
  structure,
  changed,
  relations,
  faq,
  prev,
  next,
}: {
  gua: Gua;
  lines: boolean[];
  upper: TrigramInfo;
  lower: TrigramInfo;
  structure: string;
  changed: ChangedItem[];
  relations: RelationItem[];
  faq: FaqItem[];
  prev: { sequence: number; fullName: string } | null;
  next: { sequence: number; fullName: string } | null;
}) {
  const { c } = useC();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <Breadcrumb
        items={[
          { labelZh: "首页", labelEn: "Home", href: "/" },
          { labelZh: "六十四卦详解", labelEn: "64 Hexagrams", href: "/gua" },
          { labelZh: gua.fullName, labelEn: gua.fullName },
        ]}
      />
      <div className="mt-6 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <HexagramFigure lines={lines} />
        <div>
          <h1 className="font-heading text-3xl text-foreground md:text-4xl">
            {c(
              `${gua.fullName} · 第${gua.sequence}卦`,
              `${gua.fullName} · Hexagram ${gua.sequence}`,
            )}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {c(
              `上卦 ${upper.name}${upper.symbol}（${upper.nature} · 五行${upper.element}） · 下卦 ${lower.name}${lower.symbol}（${lower.nature} · 五行${lower.element}）`,
              `Upper ${upper.name} ${upper.symbol} · Lower ${lower.name} ${lower.symbol}`,
            )}
          </p>
        </div>
      </div>
      <div className="mt-6">
        <EnSummary
          titleEn={`Hexagram ${gua.sequence}: ${gua.fullName}`}
          summaryEn={`Upper trigram ${upper.name} (${upper.nature}), lower trigram ${lower.name} (${lower.nature}). This page gives the judgment in modern Chinese (labeled as a rendering, not the classical original), the six line texts, and the hexagram each moving line transforms into.`}
        />
      </div>

      <section className="mt-10">
        <SectionTitle zh="卦辞（白话译文）" en="Judgment (modern rendering)" />
        <blockquote className="mt-4 rounded-xl border border-brand/25 bg-card/60 px-5 py-4 text-base leading-relaxed text-foreground">
          {c(gua.guaci, gua.guaci)}
        </blockquote>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {c(
            "来源性质：上为现代白话译文，非《周易》卦辞原文；译文出处本站未确证，不作原文引用。研读原文请对照通行本《周易》。",
            "Note: the judgment above is a modern Chinese rendering, not the classical original; its source is unverified and it should not be cited as the original text.",
          )}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {c(`大象传：${gua.xiang}`, `Image: ${gua.xiang}`)}
        </p>
      </section>

      <section className="mt-10">
        <SectionTitle zh="卦象结构" en="Structure" />
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
          {c(structure, structure)}
        </p>
        <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
          <li>
            {c(
              `上卦${upper.name}：象${upper.nature}，家人象为${upper.family}，性情${upper.trait}。`,
              `Upper ${upper.name}: ${upper.nature}.`,
            )}
          </li>
          <li>
            {c(
              `下卦${lower.name}：象${lower.nature}，家人象为${lower.family}，性情${lower.trait}。`,
              `Lower ${lower.name}: ${lower.nature}.`,
            )}
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <SectionTitle zh="六爻爻辞" en="The six lines" />
        <p className="mt-2 text-xs text-muted-foreground">
          {c(
            "爻辞与象传为繁体字形文本，自下而上排列；起卦时动爻落在哪一爻，重点读哪一爻。",
            "Line texts in traditional characters, bottom to top; read the moving line first.",
          )}
        </p>
        <ol className="mt-5 space-y-4">
          {[...gua.yaos].map((yao, i) => (
            <li
              key={yao.name}
              className="rounded-xl border border-foreground/10 bg-card/50 px-5 py-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading text-base text-foreground">
                  {c(`${yao.name}（${lines[i] ? "阳爻" : "阴爻"}）`, yao.name)}
                </h3>
                <Link
                  href={`/gua/${changed[i].sequence}`}
                  className="shrink-0 text-xs text-brand underline transition-colors hover:text-jade"
                >
                  {c(
                    `${yao.name}动 → 变${changed[i].fullName}`,
                    `Moving → ${changed[i].fullName}`,
                  )}
                </Link>
              </div>
              {yao.yaoci.split("\n").map((line, j) => (
                <p key={j} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {c(line, line)}
                </p>
              ))}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <SectionTitle zh="互卦 · 错卦 · 综卦" en="Related hexagrams" />
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {relations.map((r) => (
            <Link
              key={r.label}
              href={`/gua/${r.sequence}`}
              className="flex flex-col items-center gap-2 rounded-xl border border-foreground/10 bg-card/50 px-3 py-4 text-center transition-colors hover:border-brand/50"
            >
              <HexagramFigure lines={r.lines} size="sm" />
              <span className="font-heading text-sm text-foreground">
                {c(`${r.label} · ${r.fullName}`, `${r.label} · ${r.fullName}`)}
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {c(r.note, r.note)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <FaqBlock items={faq} />

      <nav className="mt-10 flex items-center justify-between text-sm">
        {prev ? (
          <Link href={`/gua/${prev.sequence}`} className="text-brand underline hover:text-jade">
            {c(`← 第${prev.sequence}卦 ${prev.fullName}`, `← ${prev.fullName}`)}
          </Link>
        ) : (
          <span />
        )}
        <Link href="/gua" className="text-muted-foreground underline hover:text-jade">
          {c("六十四卦总览", "All hexagrams")}
        </Link>
        {next ? (
          <Link href={`/gua/${next.sequence}`} className="text-brand underline hover:text-jade">
            {c(`第${next.sequence}卦 ${next.fullName} →`, `${next.fullName} →`)}
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <CtaCard
        href="/hexagram"
        titleZh={`就你的问题起一卦，看是否遇${gua.name}卦`}
        titleEn="Cast a hexagram for your own question"
        descZh="三枚铜钱起六爻，本卦、动爻、变卦一次呈现，AI 结合卦辞爻辞辅助梳理。注册送 5 次免费解读。"
        descEn="Cast six lines with three coins; primary, moving and changed hexagrams with AI-assisted reading. 5 free readings on sign-up."
        buttonZh="在线起卦"
        buttonEn="Cast now"
      />
      <Disclaimer />
    </div>
  );
}
