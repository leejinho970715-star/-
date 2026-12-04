import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const routePath = path.resolve("app/api/public/boards/recent/route.ts");

function loadRoute(getSupabaseAdmin) {
  const source = fs.readFileSync(routePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: routePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const originalLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    if (request === "@/lib/supabase/admin") return { getSupabaseAdmin };
    if (request === "@/lib/notice-order") return { NOTICE_ORDER: [] };
    if (request === "@/lib/http-cache") return { PUBLIC_CDN_CACHE_HEADERS: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } };
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const compiled = new Module(routePath);
    compiled.filename = routePath;
    compiled.paths = Module._nodeModulePaths(path.dirname(routePath));
    compiled._compile(code, routePath);
    return compiled.exports.GET;
  } finally {
    Module._load = originalLoad;
  }
}

test("recent public boards reject inquiry types before database access", async () => {
  let databaseAccessed = false;
  const GET = loadRoute(() => {
    databaseAccessed = true;
    throw new Error("database must not be reached");
  });

  const response = await GET(
    { nextUrl: new URL("http://localhost/api/public/boards/recent?type=INQUIRY") }
  );

  assert.equal(response.status, 400);
  assert.equal(databaseAccessed, false);
});
