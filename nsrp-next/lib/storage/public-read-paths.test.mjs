import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const publicReadPaths = [
  "lib/data/trains.ts",
  "lib/data/train-banner.ts",
  "lib/data/hero-slides.ts",
  "app/api/public/boards/[id]/route.ts",
  "app/api/public/hero-slides/route.ts",
  "app/api/public/info/route.ts",
];

function compile(filePath, overrides = {}) {
  const source = fs.readFileSync(filePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: filePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const loaded = new Module(filePath);
  loaded.filename = filePath;
  loaded.paths = Module._nodeModulePaths(path.dirname(filePath));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = (request) => request in overrides ? overrides[request] : originalRequire(request);
  loaded._compile(code, filePath);
  return loaded.exports;
}

test("public media reads use the provider-selected URL contract", () => {
  for (const relativePath of publicReadPaths) {
    const source = fs.readFileSync(relativePath, "utf8");
    assert.match(source, /publicObjectUrl/, `${relativePath} must use publicObjectUrl`);
    assert.doesNotMatch(source, /\.getPublicUrl\(/, `${relativePath} bypasses the storage contract`);
  }
});
test("the public URL contract refuses inquiry paths", () => {
  const pathsPath = path.resolve("lib/storage/paths.ts");
  const pathsModule = compile(pathsPath);
  const serverPath = path.resolve("lib/storage/server.ts");
  const server = compile(serverPath, {
    "server-only": {},
    "@/lib/storage/paths": pathsModule,
    "@/lib/supabase/admin": { getSupabaseAdmin: () => ({}) },
    "@aws-sdk/client-s3": {
      S3Client: class {},
      PutObjectCommand: class {},
      DeleteObjectsCommand: class {},
      GetObjectCommand: class {},
    },
  });
  assert.throws(() => server.publicObjectUrl("inquiry/private.png"), /private storage path/);
});

test("trains data loader safely ignores invalid or unsupported storage paths", () => {
  const trainsSource = fs.readFileSync("lib/data/trains.ts", "utf8");
  assert.match(
    trainsSource,
    /try\s*\{\s*map\[row\.attach_id\]\s*=\s*publicObjectUrl\(row\.file_path\);?\s*\}\s*catch/,
    "buildUrlMap must catch invalid storage path errors",
  );
});
