import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const envKeys = [
  "STORAGE_PROVIDER",
  "CLOUDFLARE_R2_ENDPOINT",
  "CLOUDFLARE_R2_ACCESS_KEY_ID",
  "CLOUDFLARE_R2_SECRET_ACCESS_KEY",
  "R2_PUBLIC_BUCKET",
  "R2_PRIVATE_BUCKET",
  "R2_PUBLIC_BASE_URL",
];

function compileTypeScript(filePath, requireOverrides = {}) {
  const source = fs.readFileSync(filePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: filePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const loadedModule = new Module(filePath);
  loadedModule.filename = filePath;
  loadedModule.paths = Module._nodeModulePaths(path.dirname(filePath));
  const originalRequire = loadedModule.require.bind(loadedModule);
  loadedModule.require = (request) => request in requireOverrides
    ? requireOverrides[request]
    : originalRequire(request);
  loadedModule._compile(code, filePath);
  return loadedModule.exports;
}

function loadStorage() {
  const calls = [];
  const supabaseCalls = [];
  class Command {
    constructor(input) {
      this.input = input;
    }
  }
  class PutObjectCommand extends Command {}
  class DeleteObjectsCommand extends Command {}
  class GetObjectCommand extends Command {}
  class S3Client {
    async send(command) {
      calls.push(command);
      if (command instanceof GetObjectCommand) {
        return {
          Body: { transformToByteArray: async () => Uint8Array.from([7, 8]) },
          ContentType: "image/png",
        };
      }
      return {};
    }
  }
  const supabase = {
    storage: {
      from(bucket) {
        return {
          getPublicUrl(filePath) {
            supabaseCalls.push(["getPublicUrl", bucket, filePath]);
            return { data: { publicUrl: `https://supabase.example/${bucket}/${filePath}` } };
          },
          async upload(filePath, body, options) {
            supabaseCalls.push(["upload", bucket, filePath, body, options]);
            return { data: { path: filePath }, error: null };
          },
          async remove(filePaths) {
            supabaseCalls.push(["remove", bucket, filePaths]);
            return { data: filePaths, error: null };
          },
          async download(filePath) {
            supabaseCalls.push(["download", bucket, filePath]);
            return { data: new Blob([Uint8Array.from([3, 4])], { type: "image/jpeg" }), error: null };
          },
        };
      },
    },
  };
  const pathsPath = path.resolve("lib/storage/paths.ts");
  const pathsModule = compileTypeScript(pathsPath);
  const serverPath = path.resolve("lib/storage/server.ts");
  const storage = compileTypeScript(serverPath, {
    "server-only": {},
    "@/lib/storage/paths": pathsModule,
    "@/lib/supabase/admin": { getSupabaseAdmin: () => supabase },
    "@aws-sdk/client-s3": { S3Client, PutObjectCommand, DeleteObjectsCommand, GetObjectCommand },
  });
  return { ...storage, ...pathsModule, calls, supabaseCalls, commands: { PutObjectCommand, DeleteObjectsCommand, GetObjectCommand } };
}

async function withEnv(values, action) {
  const previous = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);
  try {
    return await action();
  } finally {
    for (const key of envKeys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

const r2Env = {
  STORAGE_PROVIDER: "r2",
  CLOUDFLARE_R2_ENDPOINT: "https://account.r2.cloudflarestorage.com",
  CLOUDFLARE_R2_ACCESS_KEY_ID: "test-access-key",
  CLOUDFLARE_R2_SECRET_ACCESS_KEY: "test-secret-key",
  R2_PUBLIC_BUCKET: "nsrp-public",
  R2_PRIVATE_BUCKET: "nsrp-private",
  R2_PUBLIC_BASE_URL: "https://assets.nsrp.co.kr/",
};

test("classifies only approved public prefixes and private inquiry paths", () => {
  const { classifyStoragePath } = loadStorage();
  assert.equal(classifyStoragePath("inquiry/a.png"), "private");
  assert.equal(classifyStoragePath("hero-slides/a.png"), "public");
  assert.equal(classifyStoragePath("title-links/a.png"), "public");
  assert.throws(() => classifyStoragePath("unknown/a.png"), /unsupported storage path/);
  assert.throws(() => classifyStoragePath(""), /unsupported storage path/);
  assert.throws(() => classifyStoragePath("/hero-slides/a.png"), /unsupported storage path/);
  assert.throws(() => classifyStoragePath("hero-slides/../a.png"), /unsupported storage path/);
});

test("builds an encoded R2 public URL without exposing private paths", async () => {
  await withEnv(r2Env, () => {
    const { publicObjectUrl } = loadStorage();
    assert.equal(
      publicObjectUrl("hero-slides/한 글#.png"),
      "https://assets.nsrp.co.kr/hero-slides/%ED%95%9C%20%EA%B8%80%23.png",
    );
    assert.throws(() => publicObjectUrl("inquiry/a.png"), /private storage path/);
  });
});

test("keeps Supabase public URL behavior for rollback", async () => {
  await withEnv({ STORAGE_PROVIDER: "supabase" }, () => {
    const { publicObjectUrl, supabaseCalls } = loadStorage();
    assert.equal(
      publicObjectUrl("hero-slides/a.png"),
      "https://supabase.example/nsrp-bucket/hero-slides/a.png",
    );
    assert.deepEqual(supabaseCalls, [["getPublicUrl", "nsrp-bucket", "hero-slides/a.png"]]);
    assert.throws(() => publicObjectUrl("inquiry/a.png"), /private storage path/);
  });
});

test("routes R2 writes, grouped deletes, and private reads to the classified bucket", async () => {
  await withEnv(r2Env, async () => {
    const storage = loadStorage();
    await storage.uploadStorageObject("hero-slides/a.png", Uint8Array.from([1]), {
      contentType: "image/png",
      cacheControl: "public, max-age=31536000, immutable",
    });
    await storage.deleteStorageObjects(["hero-slides/a.png", "inquiry/b.png"]);
    const downloaded = await storage.downloadStorageObject("inquiry/b.png");

    assert.deepEqual(storage.calls[0].input, {
      Bucket: "nsrp-public",
      Key: "hero-slides/a.png",
      Body: Uint8Array.from([1]),
      ContentType: "image/png",
      CacheControl: "public, max-age=31536000, immutable",
    });
    assert.deepEqual(
      storage.calls.slice(1, 3).map((command) => command.input),
      [
        { Bucket: "nsrp-public", Delete: { Objects: [{ Key: "hero-slides/a.png" }] } },
        { Bucket: "nsrp-private", Delete: { Objects: [{ Key: "inquiry/b.png" }] } },
      ],
    );
    assert.deepEqual(storage.calls[3].input, { Bucket: "nsrp-private", Key: "inquiry/b.png" });
    assert.deepEqual(downloaded, { bytes: Uint8Array.from([7, 8]), contentType: "image/png" });
  });
});

test("keeps Supabase upload, delete, and download behavior for rollback", async () => {
  await withEnv({ STORAGE_PROVIDER: "supabase" }, async () => {
    const storage = loadStorage();
    await storage.uploadStorageObject("inquiry/a.jpg", Uint8Array.from([1, 2]), {
      contentType: "image/jpeg",
      cacheControl: "private, no-store",
    });
    await storage.deleteStorageObjects(["inquiry/a.jpg"]);
    const downloaded = await storage.downloadStorageObject("inquiry/a.jpg");

    assert.equal(storage.supabaseCalls[0][0], "upload");
    assert.equal(storage.supabaseCalls[0][1], "nsrp-bucket");
    assert.equal(storage.supabaseCalls[0][2], "inquiry/a.jpg");
    assert.deepEqual(storage.supabaseCalls[0][4], {
      contentType: "image/jpeg",
      cacheControl: "0",
      upsert: false,
    });
    assert.deepEqual(storage.supabaseCalls[1], ["remove", "nsrp-bucket", ["inquiry/a.jpg"]]);
    assert.deepEqual(storage.supabaseCalls[2], ["download", "nsrp-bucket", "inquiry/a.jpg"]);
    assert.deepEqual(downloaded, { bytes: Uint8Array.from([3, 4]), contentType: "image/jpeg" });
  });
});

test("normalizes HTTP cache directives for the Supabase seconds-only option", async () => {
  await withEnv({ STORAGE_PROVIDER: "supabase" }, async () => {
    const storage = loadStorage();
    await storage.uploadStorageObject("title-links/icon.png", Uint8Array.from([1]), {
      contentType: "image/png",
      cacheControl: "public, max-age=31536000, immutable",
    });
    assert.equal(storage.supabaseCalls[0][4].cacheControl, "31536000");
  });
});
