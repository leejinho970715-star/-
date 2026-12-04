import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const notice = fs.readFileSync(path.resolve("app/(public)/notice/page.tsx"), "utf8");

test("notice list uses the same layout blocks as the inquiry find list", () => {
  assert.match(notice, /import styles from "\.\.\/inquiry\/inquiry\.module\.css";/);
  for (const block of ["inquiryPage", "headingRow", "listTools", "tableScroll", "inquiryList", "pagination", "listFooter"]) {
    assert.match(notice, new RegExp(`styles\\.${block}\\b`), `missing styles.${block}`);
  }
  assert.match(notice, /<Search aria-hidden="true" size=\{17\} \/> \{t\("검색"\)\}/);
  assert.match(notice, /\{t\("이전"\)\}</);
  assert.match(notice, /\{t\("다음"\)\}</);
  assert.doesNotMatch(notice, /className="num"/);
  assert.doesNotMatch(notice, /className="greylist"/);
});

test("shared list keeps compact rows and a readable dark-mode search box", () => {
  const moduleCss = fs.readFileSync(path.resolve("app/(public)/inquiry/inquiry.module.css"), "utf8");
  const darkCss = fs.readFileSync(path.resolve("public/css/darkmode.css"), "utf8");

  // Global `.page span { padding-bottom: 50px }` must not stretch title spans inside the list.
  assert.match(moduleCss, /\.inquiryPage \.inquiryList span\s*\{\s*padding-bottom:\s*0;\s*\}/);
  assert.match(darkCss, /body\[data-darkmode='on'\] input\[type='search'\],\s*\n?\s*body\[data-darkmode='on'\] textarea,/);
});
