import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Serif_SC } from "next/font/google";
import { AuthProvider } from "@/components/auth-context";
import { SiteHeader } from "@/components/site-header";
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
        <AuthProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
            <div className="container mx-auto max-w-5xl px-4">
              <p>问卦 mingli · 基于倪海厦《天纪》体系 · 仅供文化研究与娱乐参考</p>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
