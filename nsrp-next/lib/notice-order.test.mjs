import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const modulePath = path.resolve("lib/notice-order.ts");
const source = fs.readFileSync(modulePath, "utf8");
const { code } = swc.transformSync(source, {
  filename: modulePath,
  jsc: { parser: { syntax: "typescript" } },
  module: { type: "commonjs" },
});
const noticeOrderModule = new Module(modulePath);
noticeOrderModule.filename = modulePath;
noticeOrderModule.paths = Module._nodeModulePaths(path.dirname(modulePath));
noticeOrderModule._compile(code, modulePath);

const { NOTICE_ORDER } = noticeOrderModule.exports;

test("public notice ordering matches pinned-first admin ordering", () => {
  assert.deepEqual(NOTICE_ORDER, [
    { column: "is_pinned", ascending: false },
    { column: "pin_order", ascending: true, nullsFirst: false },
    { column: "reg_dt", ascending: false },
  ]);
});
