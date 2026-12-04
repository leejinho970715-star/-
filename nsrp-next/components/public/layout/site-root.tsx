import type { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "@/app/providers";
import { LocaleProvider } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/shared";
import { pageMetadata } from "@/lib/i18n/metadata";
import PublicShell from "./public-shell";
import "@/app/globals.css";

const pretendard = localFont({
  src: "../../../app/fonts/PretendardVariable.woff2",
  variable: "--font-pretendard",
  display: "swap",
  weight: "45 920",
});

export const koreanMetadata: Metadata = {
  metadataBase: new URL("https://nsrp.co.kr"),
  ...pageMetadata("ko", "신서울공작창", "/"),
  title: "신서울공작창",
  description: "다양한 철도 도트를 게시하고 있습니다. 많은 관람 바랍니다.",
};

export const japaneseMetadata: Metadata = {
  metadataBase: new URL("https://nsrp.co.kr"),
  title: "新ソウル工廠 | 鉄道ドット絵",
  description: "韓国の鉄道車両を中心に、さまざまな鉄道ドット絵を公開しています。作品の閲覧や制作依頼はこちら。",
};

export function SiteRoot({ children, locale }: { children: React.ReactNode; locale: Locale }) {
  return (
    <html lang={locale}>
      <body className={`${pretendard.variable} antialiased`}>
        <Providers>
          <LocaleProvider locale={locale}>
            <PublicShell>{children}</PublicShell>
          </LocaleProvider>
        </Providers>
      </body>
    </html>
  );
}
