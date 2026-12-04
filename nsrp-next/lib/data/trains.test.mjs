import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";
import swc from "next/dist/build/swc/index.js";

function loadDetail(rows, compositionAttachId = null, tableOverrides = {}) {
  const filename = path.resolve("lib/data/trains.ts");
  const { code } = swc.transformSync(fs.readFileSync(filename, "utf8"), {
    filename, jsc: { parser: { syntax: "typescript" } }, module: { type: "commonjs" },
  });
  const tables = {
    train_manage: [{ train_manage_id: 1, train_line_id: 7, title: "철도청" }],
    train_composition: [{ train_composition_id: 1, train_manage_id: 1, composition_no: "1", composition_attach_id: compositionAttachId }],
    train_row: rows.map((row, i) => ({ train_row_id: i + 1, train_composition_id: 1, attach_id: 1, ...row })),
    attach: [{ attach_id: 1, file_path: "train-rows-image/car.png" }, { attach_id: 2, file_path: "composition-image/number.png" }],
    ...tableOverrides,
  };
  const overrides = {
    // fetchTrainLineDetail reads everything through get_train_line_detail (docs/sql/get_train_line_detail.sql).
    "@/lib/supabase/admin": { getSupabaseAdmin: () => ({ rpc: async (name, args) => {
      assert.deepEqual([name, args], ["get_train_line_detail", { p_train_line_id: 7 }]);
      return { data: {
        manages: tables.train_manage, compositions: tables.train_composition, rows: tables.train_row,
        layer_images: tables.train_composition_layer_image ?? [], attaches: tables.attach,
      }, error: null };
    } }) },
    "@/lib/storage/server": { publicObjectUrl: (file) => `https://assets.example/${file}` },
  };
  const loaded = new Module(filename);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = (name) => name in overrides ? overrides[name] : originalRequire(name);
  loaded._compile(code, filename);
  return loaded.exports.fetchTrainLineDetail(7);
}

for (const [name, rows, expected, photo] of [
  ["all details", [{ train_row_no: "1001", train_row_type: "MC", train_row_control: "VVVF", train_row_year: "2020", train_row_country: "한국", train_row_company: "현대로템", etc: "비고" }], "full", 2],
  ["image and number", [{ train_row_no: "1001" }], "image_with_number", null],
  ["image alone", [{ train_row_no: null }], "image_only", null],
  ["country counts as detail", [{ train_row_country: "한국" }], "full", 2],
  ["mixed numbered and unnumbered cars keep compact number layout", [{ train_row_no: "1001" }, { train_row_no: null }], "image_with_number", null],
  ["missing image does not manufacture detail fields", [{ train_row_no: null, attach_id: null }], "image_only", null],
]) {
  test(name, async () => {
    const data = await loadDetail(rows, photo);
    const composition = data.detailList[0].compositions[0];
    assert.equal(composition.displayType, expected);
    assert.equal(composition.rowList.length, rows.length);
    assert.equal(composition.compositionImagePath, photo ? "https://assets.example/composition-image/number.png" : null);
  });
}

test("sorts operators by group/year and compositions/vehicles by explicit order, preserving spacers", async () => {
  const data = await loadDetail([], null, {
    train_manage: [
      { train_manage_id: 2, title: "bottom", position: "bottom", year: "1990" },
      { train_manage_id: 1, title: "top later", position: "top", year: "2020" },
      { train_manage_id: 3, title: "top earlier", year: "2000" },
    ],
    train_composition: [
      { train_composition_id: 1, train_manage_id: 1, composition_no: "later", sort_order: 20 },
      { train_composition_id: 2, train_manage_id: 1, composition_no: "blank", entry_kind: "spacer", sort_order: 10 },
      { train_composition_id: 3, train_manage_id: 1, composition_no: "first", sort_order: 0, dot_align: "center", layer_count: 2, remark: "own remark" },
    ],
    train_row: [
      { train_row_id: 4, train_composition_id: 1, train_row_no: "last" },
      { train_row_id: 3, train_composition_id: 3, train_row_no: "second", sort_order: 2, layer_index: 1 },
      { train_row_id: 2, train_composition_id: 3, train_row_no: "divider ignored", item_kind: "divider", train_row_type: "not detail", sort_order: 1 },
      { train_row_id: 1, train_composition_id: 3, train_row_no: "first", sort_order: 0 },
    ],
  });
  assert.deepEqual(data.manageList.map((manage) => manage.trainManageId), [3, 1, 2]);
  const compositions = data.detailList[0].compositions;
  assert.deepEqual(compositions.map((composition) => composition.compositionNo), ["first", "blank", "later"]);
  assert.equal(compositions[1].entryKind, "spacer");
  assert.equal(compositions[1].rowList.length, 0);
  assert.equal(compositions[0].dotAlign, "center");
  assert.equal(compositions[0].layerCount, 2);
  assert.equal(compositions[0].remark, "own remark");
  assert.equal(compositions[0].displayType, "image_with_number");
  assert.deepEqual(compositions[0].rowList.map((row) => [row.trainRowNo, row.layerIndex]), [["first", 0], ["divider ignored", 0], ["second", 1]]);
});

test("keeps repeated titles in saved sequence instead of regrouping across another title", async () => {
  const data = await loadDetail([], null, {
    train_composition: [1, 2, 3].map((id) => ({ train_composition_id: id, train_manage_id: 1, section_title: id === 2 ? "B" : "A", sort_order: id })),
    train_row: [1, 2, 3].map((id) => ({ train_row_id: id, train_composition_id: id, train_row_no: String(id) })),
  });
  assert.deepEqual(data.detailList.map((detail) => detail.sectionTitle), ["A", "B", "A"]);
});

test("maps layer 1+ composition photos to their own layer", async () => {
  const data = await loadDetail([{ train_row_no: "1001" }], 2, {
    train_composition: [{ train_composition_id: 1, train_manage_id: 1, composition_no: "1", composition_attach_id: 2, layer_count: 3 }],
    train_composition_layer_image: [{ train_composition_id: 1, layer_index: 2, attach_id: 3 }],
    attach: [
      { attach_id: 1, file_path: "train-rows-image/car.png" },
      { attach_id: 2, file_path: "composition-image/number.png" },
      { attach_id: 3, file_path: "composition-image/layer2.png" },
    ],
  });
  const composition = data.detailList[0].compositions[0];
  assert.equal(composition.compositionImagePath, "https://assets.example/composition-image/number.png");
  assert.deepEqual(composition.layerImagePaths, { 2: "https://assets.example/composition-image/layer2.png" });
});
