import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("home");

const TOOLS = [
  {
    href: "/hexagram",
    emoji: "☰",
    title: "周易六爻",
    subtitle: "问事起卦",
    description: "三枚铜钱问吉凶,六爻排盘定乾坤。结合卦辞爻辞与倪海厦注解,看当下进退取舍。",
    color: "from-amber-500/20 to-amber-600/5",
    badge: "热门",
  },
  {
    href: "/qian",
    emoji: "🥢",
    title: "灵签",
    subtitle: "心诚则灵",
    description: "50 经典签诗 · 摇签筒 · AI 解签。问一段感情、问一个决定、问一段前程。",
    color: "from-rose-500/20 to-rose-600/5",
    badge: "新",
  },
  {
    href: "/ziwei",
    emoji: "✨",
    title: "紫微命盘",
    subtitle: "生辰排盘",
    description: "十二宫位 · 十四主星 · 四化飞星。基于生辰排出命盘,看一生命格走势。",
    color: "from-purple-500/20 to-purple-600/5",
  },
  {
    href: "/bazi",
    emoji: "☯",
    title: "八字命盘",
    subtitle: "四柱推命",
    description: "天干地支 · 五行强弱 · 用神喜忌。含大运流年,看先天格局与后天补救之道。",
    color: "from-emerald-500/20 to-emerald-600/5",
    badge: "新",
  },
  {
    href: "/naming",
    emoji: "名",
    title: "智能起名",
    subtitle: "为新生儿起名",
    description: "基于生辰八字喜用神 + 三才五格 + 汉字五行库,给新生儿起一个有根的名字。",
    color: "from-pink-500/20 to-pink-600/5",
    badge: "新",
  },
  {
    href: "/my",
    emoji: "📚",
    title: "我的解读",
    subtitle: "历史记录",
    description: "查看你的所有起卦、解签、排盘记录,登录后可永久保存。",
    color: "from-zinc-500/20 to-zinc-600/5",
  },
];

export default function HomePage() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-12 md:py-20">
      {/* Hero */}
      <section className="text-center mb-16">
        <div className="inline-block mb-6 px-3 py-1 text-xs font-mono rounded-full border border-brand/30 text-brand bg-brand/5">
          倪海厦《天纪》体系 · AI 解读
        </div>
        <h1 className="font-heading text-4xl md:text-6xl font-bold tracking-tight mb-4">
          问一卦 <span className="text-brand">知进退</span>
        </h1>
        <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          周易 · 紫微 · 八字 · 灵签 · 起名<br />
          古典智慧 × 现代 AI,给决策多一份底气
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/hexagram">
            <Button size="lg" className="font-heading bg-brand text-brand-foreground hover:bg-brand/90">
              🙏 立即起卦
            </Button>
          </Link>
          <Link href="/naming">
            <Button size="lg" variant="outline" className="font-heading">
              👶 为孩子起名
            </Button>
          </Link>
        </div>
      </section>

      {/* 6 工具卡 */}
      <section className="mb-16">
        <h2 className="font-heading text-2xl font-semibold mb-6 text-center">六大命理工具</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="block group">
              <Card className={`h-full p-4 md:p-6 transition-all bg-gradient-to-br ${t.color} hover:border-brand/50 hover:shadow-lg hover:shadow-brand/5 group-hover:-translate-y-0.5`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="text-3xl md:text-4xl text-brand">{t.emoji}</div>
                  {t.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand/20 text-brand font-medium">
                      {t.badge}
                    </span>
                  )}
                </div>
                <div className="text-[10px] md:text-xs text-muted-foreground font-mono mb-1">{t.subtitle}</div>
                <h3 className="font-heading text-lg md:text-xl font-semibold mb-1.5">{t.title}</h3>
                <p className="text-xs md:text-sm text-muted-foreground leading-relaxed line-clamp-2 md:line-clamp-3">
                  {t.description}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="border-t border-border/40 pt-12 mt-12">
        <h2 className="font-heading text-2xl font-semibold mb-8 text-center">为什么是问卦</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
          <Feature
            title="权威体系"
            body="周易 / 紫微 / 八字,基于倪海厦《天纪》教学体系,与世面泛泛之解不同。"
          />
          <Feature
            title="算法 + AI 双引擎"
            body="传统排盘算法 + AI 智能解读,引经据典给出可执行建议,而非笼统吉凶。"
          />
          <Feature
            title="海外华人友好"
            body="面向懂命理的海外华人,中英双语,微信扫码登录,本地文化 + 全球视野。"
          />
        </div>
      </section>

      {/* 价格透明 */}
      <section className="mt-16 text-center">
        <Card className="inline-block px-6 py-4 bg-gradient-to-br from-brand/10 to-brand/5 border-brand/30">
          <p className="text-sm text-muted-foreground">
            起卦免费,试读前 30% 解读 · 解锁完整解读 ¥29.9 起
          </p>
        </Card>
      </section>
    </div>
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
