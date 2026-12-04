import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const page = fs.readFileSync(path.resolve("app/(public)/inquiry/page.tsx"), "utf8");
const css = fs.readFileSync(path.resolve("app/(public)/inquiry/inquiry.module.css"), "utf8");

test("inquiry submit action has consistent spacing and fills the available width on mobile", () => {
  assert.match(page, /className=\{styles\.submitActions\}/);
  assert.match(css, /\.submitActions\s*\{[^}]*gap:\s*0\.75rem 1rem;[^}]*margin-top:\s*1\.75rem;/);
  assert.match(css, /\.submitActions button\s*\{[^}]*min-height:\s*3\.125rem;/);
  assert.match(css, /\.submitActions button\s*\{\s*width:\s*100%;\s*\}/);
});
