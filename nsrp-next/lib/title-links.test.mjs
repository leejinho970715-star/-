import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const modulePath = path.resolve("lib/title-links.ts");
const source = fs.readFileSync(modulePath, "utf8");
const { code } = swc.transformSync(source, {
  filename: modulePath,
  jsc: { parser: { syntax: "typescript" } },
  module: { type: "commonjs" },
});
const titleLinksModule = new Module(modulePath);
titleLinksModule.filename = modulePath;
titleLinksModule.paths = Module._nodeModulePaths(path.dirname(modulePath));
titleLinksModule._compile(code, modulePath);

const { normalizeTitleLinks } = titleLinksModule.exports;

test("public title links preserve custom links, icons, and saved order", () => {
  const links = normalizeTitleLinks(JSON.stringify({
    links: [
      {
        key: "support",
        label: "후원",
        href: "https://example.com/support",
        iconUrl: "https://cdn.example.com/support.png",
        iconAttachId: 21,
        enabled: true,
      },
      { key: "twitter", label: "트위터", href: "/twitter", enabled: false },
    ],
  }));

  assert.deepEqual(links.map((link) => link.key), ["support", "twitter"]);
  assert.equal(links[0].iconUrl, "https://cdn.example.com/support.png");
  assert.equal(links[0].iconAttachId, 21);
  assert.equal(links[1].enabled, false);
});
