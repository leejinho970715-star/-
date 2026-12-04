import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const routePath = path.resolve("app/api/public/info/route.ts");
const source = fs.readFileSync(routePath, "utf8");
const { code } = swc.transformSync(source, {
  filename: routePath,
  jsc: { parser: { syntax: "typescript" } },
  module: { type: "commonjs" },
});

let rows = [
  { code_id: "SITE_INTRO", code_value: "site", attach_id: 1, photo: { file_path: "intro/site.png" } },
  { code_id: "STAFF_INTRO", code_value: "staff", attach_id: 2, photo: { file_path: "intro/staff.png" } },
  { code_id: "CONTRIBUTORS", code_value: "helper one\nhelper two", attach_id: null, photo: null },
];
const supabase = {
  from() {
    return {
      select() {
        return { in: async () => ({ data: rows, error: null }) };
      },
    };
  },
};

const routeModule = new Module(routePath);
routeModule.filename = routePath;
routeModule.paths = Module._nodeModulePaths(path.dirname(routePath));
const originalRequire = routeModule.require.bind(routeModule);
routeModule.require = (request) => {
  if (request === "@/lib/supabase/admin") return { getSupabaseAdmin: () => supabase };
  if (request === "@/lib/http-cache") return { PUBLIC_CDN_CACHE_HEADERS: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } };
  if (request === "@/lib/storage/server") {
    return { publicObjectUrl: (filePath) => `https://assets.example/${filePath}` };
  }
  return originalRequire(request);
};
routeModule._compile(code, routePath);

test("GET returns public URLs for saved introduction images", async () => {
  const response = await routeModule.exports.GET();
  const body = await response.json();

  assert.equal(body.siteIntroPhotoPath, "https://assets.example/intro/site.png");
  assert.equal(body.staffIntroPhotoPath, "https://assets.example/intro/staff.png");
  assert.equal(body.contributors, "helper one\nhelper two");
});

test("GET returns null when introduction images are not attached", async () => {
  const previousRows = rows;
  rows = rows.map((row) => ({ ...row, attach_id: null, photo: null }));

  try {
    const response = await routeModule.exports.GET();
    const body = await response.json();

    assert.equal(body.siteIntroPhotoPath, null);
    assert.equal(body.staffIntroPhotoPath, null);
  } finally {
    rows = previousRows;
  }
});

test("GET reflects a replaced introduction image path", async () => {
  const previousRows = rows;

  try {
    rows = rows.map((row) => row.code_id === "STAFF_INTRO"
      ? { ...row, attach_id: 3, photo: { file_path: "intro/staff-replaced.png" } }
      : row);

    const response = await routeModule.exports.GET();
    const body = await response.json();

    assert.equal(
      body.staffIntroPhotoPath,
      "https://assets.example/intro/staff-replaced.png",
    );
  } finally {
    rows = previousRows;
  }
});
