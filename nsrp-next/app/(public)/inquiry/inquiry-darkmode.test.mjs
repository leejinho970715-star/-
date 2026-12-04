import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const css = fs.readFileSync(path.resolve("app/(public)/inquiry/inquiry.module.css"), "utf8");

test("inquiry dark mode preserves readable status colors", () => {
  for (const [className, color] of [
    ["statusPending", "#fff"],
    ["statusRepair", "#6ea8ff"],
    ["statusRejected", "#ff7b7b"],
    ["statusOnHold", "#ffb15c"],
  ]) {
    assert.match(css, new RegExp(`inquiryList td\\.${className}[^{]*\\{[^}]*color:\\s*${color}`, "i"));
    assert.match(css, new RegExp(`detailMeta \\.${className}[^}]*color:\\s*${color}`, "i"));
  }
});

test("inquiry dark mode gives metadata and attachment rows dark surfaces", () => {
  assert.match(css, /:global\(body\[data-darkmode='on'\]\) \.detailMeta\s*\{[^}]*color:\s*#d/i);
  assert.match(css, /:global\(body\[data-darkmode='on'\]\) \.attachments li\s*\{[^}]*background:\s*#3/i);
  assert.match(css, /:global\(body\[data-darkmode='on'\]\) \.comments time\s*\{[^}]*color:\s*#c/i);
});
