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

export const koreanMetadata = pageMetadata("ko", "신서울공작창", "/");
export const japaneseMetadata = pageMetadata("ja", "신서울공작창", "/");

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
