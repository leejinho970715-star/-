import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const routePath = path.resolve("app/api/public/inquiry/route.ts");

function loadRoute({ failAttachment = false } = {}) {
  const uploads = [];
  const deletes = [];
  const attachmentRows = [];
  const source = fs.readFileSync(routePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: routePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const supabase = {
    from(table) {
      if (table === "attach") {
        return {
          insert(value) {
            attachmentRows.push(value);
            return {
              select: () => ({
                single: async () => failAttachment
                  ? { data: null, error: { message: "attach failed", code: "XX" } }
                  : { data: { attach_id: 11 }, error: null },
              }),
            };
          },
          delete: () => ({ in: async () => ({ error: null }) }),
        };
      }
      if (table === "board") {
        return {
          insert: () => ({ select: () => ({ single: async () => ({ data: { board_id: 7 }, error: null }) }) }),
          delete: () => ({ eq: async () => ({ error: null }) }),
        };
      }
      if (table === "inquiry_access") {
        return { insert: async () => ({ error: null }) };
      }
      throw new Error(`unexpected table: ${table}`);
    },
    storage: {
      from: () => ({
        upload: async (filePath) => ({ data: { path: filePath }, error: null }),
        remove: async () => ({ error: null }),
      }),
    },
  };
  const compiled = new Module(routePath);
  compiled.filename = routePath;
  compiled.paths = Module._nodeModulePaths(path.dirname(routePath));
  const originalRequire = compiled.require.bind(compiled);
  compiled.require = (request) => {
    if (request === "@/lib/supabase/admin") return { getSupabaseAdmin: () => supabase };
    if (request === "@/lib/inquiry-auth.mjs") return { deriveInquiryTitle: () => "title" };
    if (request === "bcryptjs") return { hash: async () => "hash" };
    if (request === "@/lib/storage/server") {
      return {
        uploadStorageObject: async (...args) => uploads.push(args),
        deleteStorageObjects: async (paths) => deletes.push(paths),
      };
    }
    return originalRequire(request);
  };
  compiled._compile(code, routePath);
  return { POST: compiled.exports.POST, uploads, deletes, attachmentRows };
}

function inquiryRequest() {
  const formData = new FormData();
  formData.set("name", "tester");
  formData.set("password", "safe-password");
  formData.set("content", "repair request");
  formData.append("files", new File([Uint8Array.from([1])], "photo.png", { type: "image/png" }));
  return new Request("http://localhost/api/public/inquiry", { method: "POST", body: formData });
}

test("inquiry uploads use the private storage contract", async () => {
  const harness = loadRoute();
  const response = await harness.POST(inquiryRequest());

  assert.equal(response.status, 200);
  assert.equal(harness.uploads.length, 1);
  assert.match(harness.uploads[0][0], /^inquiry\//);
  assert.deepEqual(harness.uploads[0][2], {
    contentType: "image/png",
    cacheControl: "private, no-store",
  });
  assert.equal(harness.attachmentRows[0].file_path, harness.uploads[0][0]);
});

test("inquiry upload removes the private object when attachment metadata fails", async (t) => {
  t.mock.method(console, "error", () => {});
  const harness = loadRoute({ failAttachment: true });
  const response = await harness.POST(inquiryRequest());

  assert.equal(response.status, 200);
  assert.deepEqual(harness.deletes, [[harness.uploads[0][0]]]);
});
