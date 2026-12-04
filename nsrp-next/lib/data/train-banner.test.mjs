import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

const modulePath = path.resolve("lib/data/train-banner.ts");

function loadWithRows(rows) {
  const source = fs.readFileSync(modulePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: modulePath,
    jsc: { parser: { syntax: "typescript" } },
    module: { type: "commonjs" },
  });
  const query = (data) => {
    const builder = {
      select: () => builder,
      order: () => builder,
      in: () => builder,
      then: (resolve) => resolve({ data, error: null }),
    };
    return builder;
  };
  const overrides = {
    "@/lib/supabase/admin": { getSupabaseAdmin: () => ({ from: (table) => query(rows[table] ?? []) }) },
    "@/lib/storage/server": { publicObjectUrl: (filePath) => `https://assets.example/${filePath}` },
  };
  const loaded = new Module(modulePath);
  loaded.filename = modulePath;
  loaded.paths = Module._nodeModulePaths(path.dirname(modulePath));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = (request) => request in overrides ? overrides[request] : originalRequire(request);
  loaded._compile(code, modulePath);
  return loaded.exports;
}

test("sector direction keeps left, right and random exactly as stored", async () => {
  const sectorRow = (sector_key, sort_order, direction) => ({
    sector_key, sector_name: sector_key, sort_order, direction,
    run_order: "seq", speed: 100, interval_sec: 5, bg_attach_id: null,
  });
  const { fetchTrainBanner } = loadWithRows({
    train_banner_sector: [
      sectorRow("bridge", 1, "random"),
      sectorRow("ground", 2, "right"),
      sectorRow("underground1", 3, "left"),
      sectorRow("underground2", 4, "unexpected"),
    ],
  });

  const sectors = await fetchTrainBanner();

  assert.deepEqual(sectors.map((sector) => sector.direction), ["random", "right", "left", "left"]);
});
