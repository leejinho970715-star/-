import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadI18n } from "../../test-support/i18n-loader.mjs";

const { translate, localizePath, translateContent } = loadI18n("shared");
const { LocaleProvider, LocalizedContent } = loadI18n();

test("page links switch languages without losing query or hash, and never prefix APIs or assets", () => {
  for (const page of ["/", "/dot", "/dot/7", "/inquiry/find", "/notice?pageNo=2&search=a#list", "/guide/20", "/introduce"]) {
    const japanese = localizePath(page, "ja");
    assert.ok(japanese.startsWith("/ja"));
    assert.equal(localizePath(japanese, "ja"), japanese);
    assert.equal(localizePath(japanese, "ko"), page);
  }
  assert.equal(localizePath("/ja//external.test", "ko"), "/external.test");
  for (const url of ["/api/public/info", "/images/logo.png", "//external.test/dot", "https://example.com/dot", "#top", "/japan"]) {
    assert.equal(localizePath(url, "ja"), url);
  }
});

test("Japanese text interpolates names and counts while Korean and unknown text stay intact", () => {
  assert.equal(translate("ja", "총 {count}개의 게시물이 있습니다.", { count: 3 }), "全 3 件の投稿があります。");
  assert.equal(translate("ko", "총 {count}개의 게시물이 있습니다.", { count: 3 }), "총 3개의 게시물이 있습니다.");
  assert.equal(translate("ja", "{name} 삭제", { name: "電車.png" }), "電車.png を削除");
  assert.equal(translate("ja", "new content"), "new content");
  for (const text of ["constructor", "__proto__", "toString", "{constructor}"]) {
    assert.equal(translate("ja", text), text);
    assert.equal(translateContent("ja", text).text, text);
  }
});

test("policy translation matches its exact source version and never hides later Korean edits", () => {
  const policies = JSON.parse(fs.readFileSync(path.resolve("lib/i18n/content-ja.json"), "utf8"));
  const source = Object.keys(policies)[0];
  assert.equal(translateContent("ja", source).isOriginal, false);
  assert.match(translateContent("ja", source).text, /AI学習/);
  assert.equal(translateContent("ja", source + "\n새 규정").isOriginal, true);
  assert.equal(translateContent("ko", source).text, source);
});

test("untranslated content is labelled as Korean and HTML content retains markup", () => {
  const html = renderToStaticMarkup(React.createElement(LocaleProvider, { locale: "ja" }, React.createElement(LocalizedContent, { text: "새로운 글" })));
  assert.match(html, /日本語訳がまだない/);
  assert.match(html, /lang="ko"/);
  const original = renderToStaticMarkup(React.createElement(LocaleProvider, { locale: "ko" }, React.createElement(LocalizedContent, { text: "<strong>공지</strong>", html: true })));
  assert.match(original, /<strong>공지<\/strong>/);
  assert.doesNotMatch(original, /translation-note/);
});

test("each Korean page has a Japanese counterpart", () => {
  const base = path.resolve("app/(public)");
  for (const entry of fs.readdirSync(base, { recursive: true })) {
    if (entry === "page.tsx" || entry.endsWith(`${path.sep}page.tsx`)) {
      assert.ok(fs.existsSync(path.resolve("app/(japanese)/ja", entry)), entry);
    }
  }
});


test("page metadata identifies each language and excludes private inquiry pages from indexing", () => {
  const { pageMetadata } = loadI18n("metadata");
  const publicPage = pageMetadata("ja", "공지사항", "/notice/13");
  assert.equal(publicPage.title, "お知らせ | 新ソウル工廠");
  assert.equal(publicPage.alternates.canonical, "https://nsrp.co.kr/ja/notice/13");
  assert.equal(publicPage.alternates.languages.ko, "https://nsrp.co.kr/notice/13");
  assert.equal(publicPage.alternates.languages.ja, publicPage.alternates.canonical);
  assert.equal(publicPage.openGraph.url, publicPage.alternates.canonical);
  assert.equal(publicPage.openGraph.images[0].url, "https://nsrp.co.kr/images/og-image.png");
  assert.equal(publicPage.openGraph.locale, "ja_JP");
  assert.equal(publicPage.twitter.card, "summary_large_image");
  assert.equal(publicPage.robots.index, true);
  assert.equal(pageMetadata("ja", "제작의뢰", "/inquiry/123").robots.index, false);
  assert.equal(pageMetadata("ko", "작성한 글 찾기", "/inquiry/find").robots.index, false);
});
