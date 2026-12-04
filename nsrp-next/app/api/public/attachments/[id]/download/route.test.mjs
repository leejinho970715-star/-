import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import { NextRequest } from "next/server.js";
import swc from "next/dist/build/swc/index.js";

const routePath = path.resolve("app/api/public/attachments/[id]/download/route.ts");

function loadRoute({ boardRows, authorizedIds, blobType = "image/png" }) {
  const downloads = [];
  const source = fs.readFileSync(routePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: routePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const supabase = {
    from(table) {
      if (table === "board") {
        return {
          select: () => ({
            like: async () => ({ data: boardRows, error: null }),
          }),
        };
      }
      if (table === "attach") {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: { file_name: "private.png", file_path: "inquiry/private.png" },
                error: null,
              }),
            }),
          }),
        };
      }
      throw new Error(`unexpected table: ${table}`);
    },
    storage: {
      from: () => ({
        download: async () => ({
          data: Object.assign(Uint8Array.from([1, 2]), { type: blobType }),
          error: null,
        }),
      }),
    },
  };
  const compiled = new Module(routePath);
  compiled.filename = routePath;
  compiled.paths = Module._nodeModulePaths(path.dirname(routePath));
  const originalRequire = compiled.require.bind(compiled);
  compiled.require = (request) => {
    if (request === "@/lib/supabase/admin") {
      return { getSupabaseAdmin: () => supabase };
    }
    if (request === "@/lib/inquiry-session") {
      return { getAuthorizedInquiryIds: () => authorizedIds };
    }
    if (request === "@/lib/storage/server") {
      return {
        downloadStorageObject: async (filePath) => {
          downloads.push(filePath);
          return { bytes: new TextEncoder().encode("private"), contentType: blobType };
        },
      };
    }
    return originalRequire(request);
  };
  compiled._compile(code, routePath);
  return { GET: compiled.exports.GET, downloads };
}

const inquiryOwner = [{ board_id: 7, board_type: "INQUIRY", attach_id: "42" }];

test("anonymous users cannot download inquiry attachments", async () => {
  const { GET, downloads } = loadRoute({ boardRows: inquiryOwner, authorizedIds: [] });
  const response = await GET(
    new NextRequest("http://localhost/api/public/attachments/42/download"),
    { params: Promise.resolve({ id: "42" }) }
  );

  assert.equal(response.status, 403);
  assert.deepEqual(downloads, []);
});

test("authorized inquiry owners can download their attachments", async () => {
  const { GET, downloads } = loadRoute({ boardRows: inquiryOwner, authorizedIds: [7] });
  const response = await GET(
    new NextRequest("http://localhost/api/public/attachments/42/download"),
    { params: Promise.resolve({ id: "42" }) }
  );

  assert.equal(response.status, 200);
  assert.deepEqual(downloads, ["inquiry/private.png"]);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.doesNotMatch(await response.text(), /r2\.cloudflarestorage|assets\.nsrp/);
});

test("notice attachments remain publicly downloadable", async () => {
  const { GET } = loadRoute({
    boardRows: [{ board_id: 8, board_type: "NOTICE", attach_id: "42" }],
    authorizedIds: [],
  });
  const response = await GET(
    new NextRequest("http://localhost/api/public/attachments/42/download"),
    { params: Promise.resolve({ id: "42" }) }
  );

  assert.equal(response.status, 200);
});

test("active content cannot be rendered inline from the application origin", async () => {
  const { GET } = loadRoute({
    boardRows: [{ board_id: 8, board_type: "NOTICE", attach_id: "42" }],
    authorizedIds: [],
    blobType: "text/html",
  });
  const response = await GET(
    new NextRequest("http://localhost/api/public/attachments/42/download?inline=1"),
    { params: Promise.resolve({ id: "42" }) }
  );

  assert.match(response.headers.get("content-disposition") || "", /^attachment;/);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});
