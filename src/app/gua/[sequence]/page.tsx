import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentMetadata } from "@/lib/seo";
import {
  allGuaBySequence,
  changedGua,
  getGua,
  guaDescription,
  guaFaq,
  guaLines,
  guaRelations,
  structureReading,
  TRIGRAMS,
} from "@/lib/content/gua";
import {
  ArticleJsonLd,
  BreadcrumbJsonLd,
  FaqJsonLd,
} from "@/components/content/json-ld";
import { GuaDetailClient } from "./gua-detail-client";

export function generateStaticParams() {
  return allGuaBySequence().map((g) => ({ sequence: String(g.sequence) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sequence: string }>;
}): Promise<Metadata> {
  const { sequence } = await params;
  const gua = getGua(Number(sequence));
  if (!gua) return {};
  return contentMetadata({
    title: `${gua.fullName}详解 · 第${gua.sequence}卦卦辞爻辞`,
    description: guaDescription(gua),
    path: `/gua/${gua.sequence}`,
    keywords: [
      `${gua.fullName}`,
      `${gua.name}卦`,
      `第${gua.sequence}卦`,
      `${gua.name}卦卦辞`,
      `${gua.name}卦爻辞`,
      `${gua.name}卦变卦`,
    ],
    image: "/og-hexagram.svg",
  });
}

export default async function GuaDetailPage({
  params,
}: {
  params: Promise<{ sequence: string }>;
}) {
  const { sequence } = await params;
  const gua = getGua(Number(sequence));
  if (!gua) notFound();
  const faq = guaFaq(gua);
  const prev = getGua(gua.sequence - 1);
  const next = getGua(gua.sequence + 1);
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "六十四卦详解", path: "/gua" },
          { name: gua.fullName, path: `/gua/${gua.sequence}` },
        ]}
      />
      <ArticleJsonLd
        title={`${gua.fullName}详解`}
        description={guaDescription(gua)}
        path={`/gua/${gua.sequence}`}
      />
      <FaqJsonLd items={faq} />
      <GuaDetailClient
        gua={gua}
        lines={guaLines(gua)}
        upper={TRIGRAMS[gua.upperTrigram]}
        lower={TRIGRAMS[gua.lowerTrigram]}
        structure={structureReading(gua)}
        changed={gua.yaos.map((yao, i) => {
          const target = changedGua(gua, i);
          return {
            yaoName: yao.name,
            sequence: target.sequence,
            fullName: target.fullName,
          };
        })}
        relations={guaRelations(gua).map((r) => ({
          label: r.label,
          note: r.note,
          sequence: r.gua.sequence,
          fullName: r.gua.fullName,
          lines: guaLines(r.gua),
        }))}
        faq={faq}
        prev={prev ? { sequence: prev.sequence, fullName: prev.fullName } : null}
        next={next ? { sequence: next.sequence, fullName: next.fullName } : null}
      />
    </>
  );
}
