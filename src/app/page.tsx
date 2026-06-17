import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-12 md:py-20">
      {/* Hero */}
      <section className="text-center mb-16">
        <div className="inline-block mb-6 px-3 py-1 text-xs font-mono rounded-full border border-border/60 text-muted-foreground">
          倪海厦《天纪》体系 · AI 解读
        </div>
        <h1 className="font-heading text-4xl md:text-6xl font-bold tracking-tight mb-4">
          问一卦 <span className="text-brand">知进退</span>
        </h1>
        <p className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          周易六爻 · 紫微命盘 · 倪师注解<br />
          古典智慧 × 现代 AI,给决策多一份底气
        </p>
      </section>

      {/* Three pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
        <PillarCard
          href="/hexagram"
          emoji="☰"
          title="周易六爻"
          subtitle="问事起卦"
          description="三枚铜钱问吉凶,六爻排盘定乾坤。结合卦辞爻辞与倪海厦注解,看当下进退取舍。"
        />
        <PillarCard
          href="/ziwei"
          emoji="☷"
          title="紫微命盘"
          subtitle="生辰排盘"
          description="十二宫位 · 十四主星 · 四化飞星。基于生辰排出命盘,看一生命格走势。"
          comingSoon={false}
        />
        <PillarCard
          href="#"
          emoji="☵"
          title="八字旺衰"
          subtitle="四柱推命"
          description="天干地支 · 五行强弱 · 用神喜忌。看先天格局与后天补救之道。"
          comingSoon
        />
      </section>

      {/* Why us */}
      <section className="border-t border-border/40 pt-12 mt-12">
        <h2 className="font-heading text-2xl font-semibold mb-6 text-center">为什么是问卦</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
          <Feature
            title="权威体系"
            body="全部基于倪海厦《天纪》教学体系,与世面泛泛之解不同。"
          />
          <Feature
            title="古籍原文"
            body="内置 64 卦辞 · 384 爻辞 · 骨髓赋等古籍原文,解读有据可查。"
          />
          <Feature
            title="AI 流式解读"
            body="基于 Claude 大模型,流式输出 1000-2000 字深度解读,引经据典。"
          />
        </div>
      </section>

      <div className="text-center mt-12">
        <Link href="/hexagram">
          <Button size="lg" className="font-heading">开始起卦 →</Button>
        </Link>
      </div>
    </div>
  );
}

function PillarCard({
  href,
  emoji,
  title,
  subtitle,
  description,
  comingSoon,
}: {
  href: string;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  comingSoon?: boolean;
}) {
  const content = (
    <Card className={`h-full p-6 transition-all ${comingSoon ? "opacity-50" : "hover:border-brand/50 hover:shadow-lg hover:shadow-brand/5"}`}>
      <div className="text-4xl mb-3 text-brand">{emoji}</div>
      <div className="text-xs text-muted-foreground font-mono mb-1">{subtitle}</div>
      <h3 className="font-heading text-xl font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      {comingSoon && (
        <div className="mt-4 text-xs text-muted-foreground/70">即将上线</div>
      )}
    </Card>
  );

  if (comingSoon) {
    return <div>{content}</div>;
  }
  return (
    <Link href={href} className="block">
      {content}
    </Link>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h4 className="font-semibold mb-1.5 text-foreground">{title}</h4>
      <p className="text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
