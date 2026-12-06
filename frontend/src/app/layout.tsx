import React from "react";
import ClientLayout from "./ClientLayout";
import "./globals.css";
import "./design-system.css";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getLocale } from "next-intl/server";
import { MATERIAL_SYMBOL_NAMES } from "@/lib/iconNames";
import { SITE_URL } from "@/lib/site";

// 앱(홈 화면 설치·앱 포장)으로 실행될 때 화면 끝까지 쓰고, 노치·홈 막대 여백은
// design-system.css의 env(safe-area-inset-*)로 처리한다.
export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isKorean = locale === "ko";
  const title = isKorean
    ? "HiddenPro | 내 일상에 꼭 맞는 전문가"
    : "HiddenPro | Find your everyday expert";
  const description = isKorean
    ? "홈케어부터 레슨, 비즈니스까지. HiddenPro에서 필요한 서비스를 찾고, 전문가의 견적을 비교하고, 나에게 맞는 전문가와 연결하세요."
    : "From home care to lessons and business services, find local experts on HiddenPro. Share what you need, compare quotes, and connect with the right professional.";

  return {
    // 상대 주소로 적은 대표 주소·공유 이미지를 https://hidden-pro.com 기준 절대 주소로 바꾼다.
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s | HiddenPro" },
    description,
    applicationName: "HiddenPro",
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180" },
    },
    appleWebApp: {
      capable: true,
      title: "HiddenPro",
      statusBarStyle: "default",
    },
    formatDetection: { telephone: false },
    openGraph: {
      type: "website",
      siteName: "HiddenPro",
      title,
      description,
      locale: isKorean ? "ko_KR" : "en_PH",
      alternateLocale: isKorean ? "en_PH" : "ko_KR",
    },
    twitter: { card: "summary", title, description },
  };
}

function GoogleFonts() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap"
        rel="stylesheet"
      />
      {/* 아이콘은 실제로 쓰는 것만 받는다(약 1.1MB → 수십 KB).
          새 아이콘을 쓰면 `node scripts/build_icon_list.mjs`(prebuild 자동)로 목록을 갱신한다.
          display=block: 글꼴이 오기 전 아이콘 이름 글자가 잠깐 보이는 현상을 막는다. */}
      <link
        href={`https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=${MATERIAL_SYMBOL_NAMES}&display=block`}
        rel="stylesheet"
      />
    </>
  );
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale}>
      <head>
        <GoogleFonts />
      </head>
      <body suppressHydrationWarning>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ClientLayout>{children}</ClientLayout>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
