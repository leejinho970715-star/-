"use client";

import { usePathname } from "next/navigation";
import { localizePath, type Locale } from "@/lib/i18n/shared";
import { useI18n } from "@/lib/i18n/client";
import { siteAsset } from "@/lib/pages-preview";

export function LanguageSwitch() {
  const pathname = usePathname();
  const { locale, t } = useI18n();
  return (
    <select
      className="language-switch"
      aria-label={t("언어 선택")}
      value={locale}
      onChange={(event) => {
        window.location.assign(siteAsset(localizePath(pathname, event.target.value as Locale)) + window.location.search + window.location.hash);
      }}
    >
      <option value="ko" lang="ko">한국어</option>
      <option value="ja" lang="ja">日本語</option>
    </select>
  );
}
