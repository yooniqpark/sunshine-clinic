import "./globals.css";
import type { Viewport } from "next";
import { getLocale } from "next-intl/server";
import { siteFontStylesheets } from "@/lib/site-fonts";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // admin 등 intl 미들웨어 밖 경로는 getLocale이 실패할 수 있어 ko로 폴백
  const locale = await getLocale().catch(() => "ko");
  const fonts = siteFontStylesheets(locale);
  return (
    <html lang={locale} className="h-full" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {fonts.map(href => <link key={href} rel="stylesheet" href={href} precedence="clinic-fonts" />)}
      </head>
      <body className="flex min-h-full flex-col bg-cream text-ink">{children}</body>
    </html>
  );
}
