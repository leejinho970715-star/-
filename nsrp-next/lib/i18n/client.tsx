"use client";

import { createContext, useContext } from "react";
import { localizePath, translate, translateContent, type Locale } from "./shared";

const LocaleContext = createContext<Locale>("ko");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  return {
    locale,
    dateLocale: locale === "ja" ? "ja-JP" : "ko-KR",
    t: (text: string, values?: Record<string, string | number>) => translate(locale, text, values),
    href: (path: string) => localizePath(path, locale),
    content: (text: string | null | undefined) => translateContent(locale, text),
  };
}

export function LocalizedContent({ text, html = false }: { text: string | null | undefined; html?: boolean }) {
  const { content, t, locale } = useI18n();
  const translated = content(text);
  return (
    <>
      {translated.isOriginal && <span className="translation-note" lang="ja">{t("원문 안내")}</span>}
      {html ? (
        <div lang={translated.isOriginal ? "ko" : locale} dangerouslySetInnerHTML={{ __html: translated.text }} />
      ) : (
        <span lang={translated.isOriginal ? "ko" : locale} style={{ whiteSpace: "pre-wrap" }}>{translated.text}</span>
      )}
    </>
  );
}
