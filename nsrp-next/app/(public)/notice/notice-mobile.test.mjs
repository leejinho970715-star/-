import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const css = fs.readFileSync(path.resolve("public/css/style.css"), "utf8");

test("notice search controls stay inside the mobile viewport", () => {
  assert.match(
    css,
    /@media screen and \(max-width:\s*768px\)\s*\{\s*\.notice-page form \.right\s*\{[^}]*float:\s*none;[^}]*display:\s*flex;/
  );
  assert.match(css, /\.notice-page form \.right input\[type="text"\]\s*\{[^}]*min-width:\s*0;/);
});

test("board pages shrink below 1500px desktop widths instead of clipping", () => {
  const fixes = fs.readFileSync(path.resolve("public/css/fixes.css"), "utf8");

  assert.match(
    fixes,
    /@media screen and \(min-width:\s*769px\)\s*\{\s*#wrap > section\.page\s*\{[^}]*width:\s*min\(1500px,\s*100%\);[^}]*box-sizing:\s*border-box;/
  );
});
