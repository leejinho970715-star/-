import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import { QueryClient } from "@tanstack/react-query";
import swc from "next/dist/build/swc/index.js";

test("clearing inquiry authorization removes every cached private detail", async () => {
  const filePath = path.resolve("lib/inquiry-query-cache.ts");
  const source = fs.readFileSync(filePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: filePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const loaded = new Module(filePath);
  loaded.filename = filePath;
  loaded.paths = Module._nodeModulePaths(path.dirname(filePath));
  loaded._compile(code, filePath);
  const queryClient = new QueryClient();
  queryClient.setQueryData(["public-inquiry", "7"], { content: "private" });
  queryClient.setQueryData(["public-notice", "1"], { title: "public" });

  await loaded.exports.clearInquiryQueryCache(queryClient);

  assert.equal(queryClient.getQueryData(["public-inquiry", "7"]), undefined);
  assert.deepEqual(queryClient.getQueryData(["public-notice", "1"]), { title: "public" });
});
