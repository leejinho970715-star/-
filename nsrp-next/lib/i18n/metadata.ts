import type { Metadata } from "next";
import { isPagesPreview, pagesBasePath, publicSiteOrigin } from "../pages-preview";
import { localizePath, translate, type Locale } from "./shared";

const origin = isPagesPreview
  ? process.env.NEXT_PUBLIC_NSRP_PAGES_ORIGIN ?? "https://leejinho970715-star.github.io"
  : publicSiteOrigin;
const siteName = "신서울공작창";
const defaultDescription = "신서울공작창은 철도 차량과 노선을 픽셀 아트로 기록하는 철도도트 아카이브입니다.";
const descriptions: Record<string, string> = {
  철도도트: "노선과 운영사별로 차량을 찾아보고, 차량 도트와 편성 정보를 살펴보세요.",
  제작의뢰: "원하는 차량과 참고 자료를 담아 제작을 문의하고, 작성한 글을 다시 확인할 수 있습니다.",
  "안내 규정": "철도도트 자료를 사용하기 전에 이용 규정을 확인해 주세요.",
  공지사항: "사이트 운영 소식과 새로 올라온 공지를 확인해 보세요.",
  홈소개: "신서울공작창은 철도차량의 과거를 기억하고, 현재를 기록합니다.",
};

function pageUrl(path: string, locale: Locale) {
  const localized = localizePath(path, locale);
  const pathname = isPagesPreview ? `${localized.replace(/\/$/, "")}/` : localized;
  return new URL(`${pagesBasePath}${pathname}`, origin).href;
}

export function pageMetadata(locale: Locale, title: string, path: string): Metadata {
  const name = translate(locale, siteName);
  const pageTitle = title === siteName ? name : `${translate(locale, title)} | ${name}`;
  const description = translate(locale, descriptions[title] ?? defaultDescription);
  const canonical = pageUrl(path, locale);
  const image = {
    url: new URL(`${pagesBasePath}/images/og-image.png`, origin).href,
    width: 1774,
    height: 887,
    alt: `${name} · New Seoul Railway Plant`,
    type: "image/png",
  };
  return {
    metadataBase: new URL(origin),
    title: pageTitle,
    description,
    robots: /^\/inquiry\//.test(path) ? { index: false, follow: false } : { index: true, follow: true },
    alternates: {
      canonical,
      languages: { ko: pageUrl(path, "ko"), ja: pageUrl(path, "ja"), "x-default": pageUrl(path, "ko") },
    },
    openGraph: {
      type: "website",
      siteName: name,
      title: pageTitle,
      description,
      url: canonical,
      locale: locale === "ko" ? "ko_KR" : "ja_JP",
      alternateLocale: [locale === "ko" ? "ja_JP" : "ko_KR"],
      images: [image],
    },
    twitter: { card: "summary_large_image", title: pageTitle, description, images: [image] },
  };
}
