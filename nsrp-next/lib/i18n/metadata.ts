import type { Metadata } from "next";
import { localizePath, translate, type Locale } from "./shared";

export function pageMetadata(locale: Locale, title: string, path: string): Metadata {
  return {
    title: title === "신서울공작창"
      ? translate(locale, title)
      : `${translate(locale, title)} | ${translate(locale, "신서울공작창")}`,
    ...(/^\/inquiry\//.test(path) ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: localizePath(path, locale),
      languages: { ko: localizePath(path, "ko"), ja: localizePath(path, "ja"), "x-default": localizePath(path, "ko") },
    },
  };
}
