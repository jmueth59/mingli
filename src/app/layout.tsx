import type { Metadata } from "next";
import localFont from "next/font/local";
import { AppChrome } from "@/components/app-chrome";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--font-geist-sans",
  display: "swap",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  display: "swap",
  weight: "100 900",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mingli.dev";
const SITE_NAME = "问卦 mingli";
const SITE_DESC = "周易 + 紫微 + 八字 + 灵签 + 起名 · 基于倪海厦《天纪》体系的 AI 命理解读 · 海外华人专业命理平台";
const APP_VERSION = "0.2.5";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — 命理 AI 解读师 · 周易/紫微/八字`,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESC,
  keywords: [
    "命理", "AI 解读", "周易", "六爻", "起卦", "紫微", "紫微斗数", "八字", "四柱",
    "灵签", "抽签", "起名", "倪海厦", "天纪",
    "Chinese metaphysics", "AI fortune telling", "I Ching", "Zi Wei Dou Shu", "Ba Zi",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    alternateLocale: ["zh_TW", "en_US"],
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — 命理 AI 解读师`,
    description: SITE_DESC,
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — 命理 AI 解读师`,
    description: SITE_DESC,
    images: ["/og-image.svg"],
    creator: "@wengua_ai",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
    languages: {
      "zh-CN": SITE_URL,
      "zh-TW": SITE_URL,
      "en": SITE_URL,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "256x256", type: "image/x-icon" },
    ],
  },
  other: {
    "app-version": APP_VERSION,
    "visual-system": "mingli-v0.2.5-home-particles",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <head>
        {/* JSON-LD: SoftwareApplication */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: SITE_NAME,
              description: SITE_DESC,
              url: SITE_URL,
              applicationCategory: "LifestyleApplication",
              operatingSystem: "Web",
              inLanguage: ["zh-CN", "zh-Hant-TW", "en"],
              offers: {
                "@type": "Offer",
                price: "4.99",
                priceCurrency: "USD",
                url: `${SITE_URL}/pricing`,
                availability: "https://schema.org/InStock",
              },
            }),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
