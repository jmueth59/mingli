import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Serif_SC } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const zhSerif = Noto_Serif_SC({
  variable: "--font-zh-serif",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "问卦 mingli — 命理 AI 解读",
  description: "周易 + 紫微 + 八字,基于倪海厦天纪体系的 AI 命理解读",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} ${zhSerif.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-serif">
        <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-heading text-lg font-semibold">
              <span className="text-brand">☰</span>
              <span>问卦</span>
              <span className="text-xs text-muted-foreground font-mono">mingli</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href="/hexagram" className="rounded-md px-3 py-1.5 hover:bg-accent transition-colors">
                周易
              </Link>
              <Link href="/ziwei" className="rounded-md px-3 py-1.5 hover:bg-accent transition-colors">
                紫微
              </Link>
              <span className="rounded-md px-3 py-1.5 text-muted-foreground/50 cursor-not-allowed">
                八字 · 即将上线
              </span>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
          <div className="container mx-auto max-w-5xl px-4">
            <p>问卦 mingli · 基于倪海厦《天纪》体系 · 仅供文化研究与娱乐参考</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
