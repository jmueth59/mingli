import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contentMetadata } from "@/lib/seo";
import { QIAN_LIST, type Qian } from "@/lib/qian/qian-list";
import {
  ArticleJsonLd,
  BreadcrumbJsonLd,
  FaqJsonLd,
} from "@/components/content/json-ld";
import { LingqianDetailClient } from "./lingqian-detail-client";

function getQian(id: number): Qian | undefined {
  return QIAN_LIST.find((q) => q.id === id);
}

function qianFaq(q: Qian) {
  return [
    {
      qZh: `${q.number}「${q.title}」是什么签？`,
      aZh: `${q.number}「${q.title}」为${q.category}签，五行归属${q.element}，常见适用场景包括${q.scenarios.join("、")}。签诗与本站编辑签意见本页正文。`,
    },
    {
      qZh: `抽到${q.number}要注意什么？`,
      aZh: `先读签诗意象，再对照本站编辑签意与你所问之事：签意是文化创作的审慎提示，不是结果保证。涉及健康、财务、法律等事项，请以专业意见为准；想结合具体问题梳理，可到本站灵签工具抽签后 AI 解签。`,
    },
    {
      qZh: `这支签出自哪座寺庙或古籍？`,
      aZh: `本站 50 支签诗为文化创作内容，不对应特定寺庙、古籍或传统签谱，签题与签诗均为本站编辑创作，请勿当作传统签谱引用。`,
    },
  ];
}

export function generateStaticParams() {
  return QIAN_LIST.map((q) => ({ id: String(q.id) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const q = getQian(Number(id));
  if (!q) return {};
  return contentMetadata({
    title: `${q.number} ${q.title} · ${q.category}签详解`,
    description: `${q.number}「${q.title}」${q.category}签详解：签诗「${q.poem.replace(/\n/g, " ").slice(0, 36)}…」本站编辑签意、适用场景（${q.scenarios.join("、")}）与五行${q.element}归属。文化创作签诗，非寺庙古籍签谱。`,
    path: `/lingqian/${q.id}`,
    keywords: [q.number, q.title, `${q.category}签`, "灵签详解", "解签"],
    image: "/og-qian.svg",
  });
}

export default async function LingqianDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const q = getQian(Number(id));
  if (!q) notFound();
  const faq = qianFaq(q);
  const related = QIAN_LIST.filter((x) => x.category === q.category && x.id !== q.id)
    .slice(0, 6)
    .map((x) => ({ id: x.id, number: x.number, title: x.title }));
  const prev = getQian(q.id - 1);
  const next = getQian(q.id + 1);
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", path: "/" },
          { name: "灵签详解", path: "/lingqian" },
          { name: `${q.number} ${q.title}`, path: `/lingqian/${q.id}` },
        ]}
      />
      <ArticleJsonLd
        title={`${q.number} ${q.title}详解`}
        description={q.interpretation}
        path={`/lingqian/${q.id}`}
      />
      <FaqJsonLd items={faq} />
      <LingqianDetailClient
        qian={q}
        faq={faq}
        related={related}
        prev={prev ? { id: prev.id, number: prev.number, title: prev.title } : null}
        next={next ? { id: next.id, number: next.number, title: next.title } : null}
      />
    </>
  );
}
