import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const source = fs.readFileSync(path.resolve("app/(public)/introduce/page.tsx"), "utf8");

test("도움주신 분들을 운영진 소개 본문 아래에 표시한다", () => {
  const staffContentIndex = source.indexOf("introData?.staffIntro");
  const contributorsHeadingIndex = source.indexOf('{t("도움주신 분들")}</h2>');

  assert.ok(staffContentIndex >= 0);
  assert.ok(contributorsHeadingIndex > staffContentIndex);
  assert.match(source, /introData\?\.contributors/);
});

test("모바일에서 소개 메뉴가 본문을 덮지 않도록 고정 위치를 해제한다", () => {
  const css = fs.readFileSync(path.resolve("public/css/rail-layout.css"), "utf8");
  const menuRule = css.match(/\.rail-introduction__nav\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(source, /<nav className="rail-introduction__nav"/);
  assert.match(menuRule, /flex-wrap:\s*wrap/);
  assert.doesNotMatch(menuRule, /position:\s*(fixed|absolute)/);
});

test("모바일 운영진 소개는 화면 폭 안에서 사진과 글을 세로로 배치한다", () => {
  const css = fs.readFileSync(path.resolve("public/css/rail-layout.css"), "utf8");
  assert.match(source, /className="rail-team__photo"/);
  assert.match(css, /@media \(max-width: 40rem\) \{[^}]*\.rail-team__hero[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(css, /\.rail-team__photo\s*\{[^}]*width:\s*100%;[^}]*object-fit:\s*cover/);
});
