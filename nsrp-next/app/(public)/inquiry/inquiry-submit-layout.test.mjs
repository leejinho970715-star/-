import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const page = fs.readFileSync(path.resolve("app/(public)/inquiry/page.tsx"), "utf8");
const css = fs.readFileSync(path.resolve("app/(public)/inquiry/inquiry.module.css"), "utf8");

test("inquiry submit action stays centered, close to the form, and slightly larger", () => {
  assert.match(page, /className=\{styles\.submitActions\}/);
  assert.match(css, /\.submitActions\s*\{[^}]*display:\s*flex;[^}]*justify-content:\s*center;[^}]*margin:\s*30px 0 80px;/);
  assert.match(css, /\.submitActions button\s*\{[^}]*width:\s*220px;[^}]*height:\s*54px;/);
});
