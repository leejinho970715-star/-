import { loadI18n } from "../../../test-support/i18n-loader.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import swc from "next/dist/build/swc/index.js";

const componentPath = path.resolve(
  "components/public/dot/dot-detail-content.tsx"
);
const source = fs.readFileSync(componentPath, "utf8");
const { code } = swc.transformSync(source, {
  filename: componentPath,
  jsc: {
    parser: { syntax: "typescript", tsx: true },
    transform: { react: { runtime: "automatic" } },
  },
  module: { type: "commonjs" },
});
const componentModule = new Module(componentPath);
componentModule.filename = componentPath;
componentModule.paths = Module._nodeModulePaths(path.dirname(componentPath));
const originalRequire = componentModule.require.bind(componentModule);
componentModule.require = (request) => request === "@/lib/i18n/client" ? loadI18n() : originalRequire(request);
componentModule._compile(code, componentPath);

const { DotDetailContent, getRowFillWidths } = componentModule.exports;

test("an operator without a logo renders its name without a broken placeholder image", () => {
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, {
    data: { manageList: [{ trainManageId: 1, title: "검수운영사", year: "2026", filePath: null, position: "top", isPinned: true }], detailList: [] },
  }));
  assert.match(html, /검수운영사/);
  assert.doesNotMatch(html, /<img/);
  assert.ok(html.includes('<span class="rail-dot-operators__years">(2026)</span>'));
});

function renderOperatorFilters(count) {
  const manageList = Array.from({ length: count }, (_, index) => ({
    trainManageId: index + 1,
    title: `Operator ${index + 1}`,
    year: 2020 + index,
    filePath: "/images/placeholder.png",
    position: "top",
    isPinned: index === 0,
  }));

  return renderToStaticMarkup(
    React.createElement(DotDetailContent, {
      data: { manageList, detailList: [] },
    })
  );
}

test("operator filters expose which button is selected", () => {
  const html = renderOperatorFilters(3);

  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.equal((html.match(/aria-pressed="false"/g) ?? []).length, 2);
  assert.ok(html.includes('<img src="/images/placeholder.png" alt=""/>'));
  assert.ok(html.includes('<span class="rail-dot-operators__name">Operator 1</span>'));
});

test("operator filters remain in the same wrapping grid for one, two, and many items", () => {
  for (const count of [1, 2, 5]) {
    const html = renderOperatorFilters(count);
    assert.match(html, /<ul class="rail-dot-operators"/);
    assert.equal((html.match(/<button /g) ?? []).length, count);
  }

  const css = fs.readFileSync(path.resolve("public/css/rail-layout.css"), "utf8");
  assert.match(css, /\.rail-dot-operators\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fill/);
  assert.match(css, /\.rail-dot-operators button\s*\{[^}]*width:\s*100%/);
});

test("remark shares the train table instead of an outer fixed-width cell", () => {
  const row = (trainRowNo) => ({
    trainRowNo,
    trainRowType: null,
    trainRowControl: null,
    trainRowYear: null,
    trainRowCountry: null,
    trainRowCompany: null,
    etc: null,
    filePath: null,
  });
  const html = renderToStaticMarkup(
    React.createElement(DotDetailContent, {
      data: {
        manageList: [{
          trainManageId: 1,
          title: "Operator",
          year: null,
          hyperLink: null,
          filePath: "/images/placeholder.png",
          position: "top",
          isPinned: true,
        }],
        detailList: [{
          trainManageId: 1,
          title: "Operator",
          year: null,
          sectionTitle: "Section",
          sectionWidthAlign: false,
          sectionRemarkEnabled: true,
          sectionRemark: "remark",
          compositions: [{
            compositionNo: "1001",
            displayType: "full",
            compositionImagePath: null,
            rowList: [row("1"), row("2")],
          }],
        }],
      },
    })
  );

  const table = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/)?.[1];
  assert.match(table, /<td colSpan="3"[^>]*>Section<\/td>/);
  assert.match(table, />비고<\/td>/);
  assert.match(table, /<td rowSpan="8"[^>]*>remark<\/td>/);
  assert.doesNotMatch(html, /vertical-align:top"><div[^>]*><table/);
});

test("remarks attach to the last vehicle without a width-alignment filler", () => {
  const car = { trainRowNo: "1001", filePath: "/car.png" };
  const data = {
    manageList: [{ trainManageId: 1, title: "Operator", filePath: null, position: "top", isPinned: true }],
    detailList: [{ trainManageId: 1, title: "Operator", sectionTitle: "Title", sectionWidthAlign: true,
      sectionRemarkEnabled: true, sectionRemark: "remark", compositions: [
        { compositionNo: "long", displayType: "full", compositionImagePath: "/number.png", rowList: [car, car] },
        { compositionNo: "short", displayType: "full", compositionImagePath: "/number.png", rowList: [car] },
      ],
    }],
  };
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
  assert.doesNotMatch(html, /<td style="width:208px;min-width:208px;max-width:208px;height:57px;background-color:#00c6ff/);
  assert.equal((html.match(/<tr class="rail-train-sky">/g) ?? []).length, 2);
  assert.doesNotMatch(html, /data-train-backdrop="true" style="[^"]*background-color:/);
  assert.match(html, /border:1pt solid #000/);
  assert.doesNotMatch(html, /box-shadow:inset/);
  // With cars, the 편성사진 is pinned to the cell edges so no background strip shows above or below it.
  assert.match(html, /src="\/number.png"[^>]*position:absolute;inset:0;width:100%;height:100%;object-fit:fill/);
});

test("Japanese detail renders translated train labels and operator names", () => {
  const { LocaleProvider } = loadI18n();
  const data = {
    manageList: [{ trainManageId: 1, title: "코레일", year: "2020", filePath: null, position: "top", isPinned: true }],
    detailList: [{ trainManageId: 1, title: "코레일", year: "2020", sectionTitle: null, sectionWidthAlign: false, sectionRemarkEnabled: false, sectionRemark: null,
      compositions: [{ compositionNo: "1", compositionImagePath: null, displayType: "full", rowList: [{ trainRowNo: "1001", trainRowType: "기차", trainRowControl: "VVVF", trainRowYear: "2020", trainRowCountry: "한국", trainRowCompany: "코레일", etc: "테스트", filePath: null }] }] }],
  };
  const html = renderToStaticMarkup(React.createElement(LocaleProvider, { locale: "ja" }, React.createElement(DotDetailContent, { data })));
  assert.match(html, /車両番号/);
  assert.match(html, /製造メーカー/);
  assert.match(html, /KORAIL/);
  assert.match(html, /韓国/);
  assert.doesNotMatch(html, /차량번호/);
});

for (const displayType of ["full", "image_with_number", "image_only"]) {
  test(`${displayType} renders its expected user-facing fields and section remark`, () => {
    const full = displayType === "full";
    const row = {
      trainRowNo: displayType === "image_only" ? null : "1001",
      trainRowType: full ? "MC" : null, trainRowControl: full ? "VVVF" : null,
      trainRowYear: full ? "2020" : null, trainRowCountry: full ? "한국" : null,
      trainRowCompany: full ? "현대로템" : null, etc: full ? "차량 비고 내용" : null,
      filePath: "/car.png",
    };
    const data = {
      manageList: [{ trainManageId: 1, title: "철도청", year: null, filePath: null, position: "top", isPinned: true }],
      detailList: [{ trainManageId: 1, title: "철도청", sectionTitle: "시험 차량", sectionWidthAlign: false,
        sectionRemarkEnabled: true, sectionRemark: "편성 비고 내용",
        compositions: [{ compositionNo: "1", displayType, compositionImagePath: full ? "/number.png" : null, rowList: [row] }],
      }],
    };
    const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
    assert.match(html, /src="\/car.png"/);
    assert.match(html, /편성 비고 내용/);
    assert.equal(html.includes("1001"), displayType !== "image_only");
    for (const value of ["차량번호", "차량종류", "제어방식", "제작년도", "제작국가", "제작사", "VVVF", "현대로템", "차량 비고 내용", "/number.png"]) {
      assert.equal(html.includes(value), full, value);
    }
  });
}

for (const displayType of ["full", "image_with_number", "image_only"]) {
  test(`${displayType} keeps mixed layers, dividers, spacer and per-composition alignment/remark`, () => {
    const car = (number, layerIndex = 0) => ({
      trainRowNo: number, trainRowType: displayType === "full" ? "MC" : null,
      trainRowControl: null, trainRowYear: null, trainRowCountry: null,
      trainRowCompany: null, etc: null, filePath: `/${number}.png`, layerIndex,
    });
    const composition = {
      compositionNo: "1", compositionImagePath: null, displayType,
      entryKind: "composition", layerCount: 2, dotAlign: "center", remark: "first layer remark",
      rowList: [car("first"), { ...car("divider"), itemKind: "divider", filePath: null }, car("first-tail"), car("second", 1)],
    };
    const data = {
      manageList: [{ trainManageId: 1, title: "Auto operator", year: "2020", filePath: null, position: "top", isPinned: true }],
      detailList: [{ trainManageId: 1, title: "Auto operator", year: "2020", sectionTitle: "Auto operator  Manual title",
        sectionWidthAlign: false, sectionRemarkEnabled: false, sectionRemark: null,
        compositions: [composition, { ...composition, entryKind: "spacer", rowList: [] }, { ...composition, layerCount: 1, dotAlign: "left", remark: "normal remark", rowList: [car("normal")] }],
      }],
    };
    const { LocaleProvider } = loadI18n();
    const html = renderToStaticMarkup(React.createElement(LocaleProvider, { locale: "ja" }, React.createElement(DotDetailContent, { data })));
    assert.equal((html.match(/data-composition-spacer="true"/g) ?? []).length, 1);
    assert.equal((html.match(/data-composition-layer=/g) ?? []).length, 3);
    assert.equal((html.match(/data-train-divider="true"/g) ?? []).length, 1);
    assert.match(html, /data-train-divider="true"[^>]*style="width:1px;/);
    // 261122 #8: only the section's first row (both of its layers) carries the title.
    assert.equal((html.match(/Auto operator  Manual title/g) ?? []).length, 2);
    assert.match(html, /justify-content:safe center/);
    assert.match(html, /justify-content:flex-start/);
    assert.match(html, /height:18px/);
    assert.doesNotMatch(html, /src="\/divider.png"/);
    assert.doesNotMatch(html, /src="\/images\/placeholder.png"[^>]*alt="divider"/);
    assert.doesNotMatch(html, /width:12px;height:12px/);
    assert.ok(html.indexOf("first layer remark") < html.indexOf('src="/second.png"'));
    assert.ok(html.indexOf("normal remark") > html.indexOf('src="/second.png"'));
    assert.equal((html.match(/first layer remark/g) ?? []).length, 1);
    assert.match(html, new RegExp(`data-train-divider="true" rowSpan="${displayType === "full" ? 8 : displayType === "image_with_number" ? 2 : 1}"`), html);
  });
}

test("extended layout keeps section width alignment across compositions and individual layers", () => {
  const car = (number, layerIndex = 0) => ({ trainRowNo: number, filePath: `/${number}.png`, layerIndex });
  const data = {
    manageList: [{ trainManageId: 1, title: "Operator", year: null, filePath: null, position: "top", isPinned: true }],
    detailList: [{ trainManageId: 1, title: "Operator", sectionTitle: "Manual title", sectionWidthAlign: true,
      sectionRemarkEnabled: false, sectionRemark: null, compositions: [
        { compositionNo: "long", displayType: "image_with_number", compositionImagePath: null, rowList: [car("1"), car("2")] },
        { compositionNo: "spacer", entryKind: "spacer", displayType: "full", compositionImagePath: null, rowList: [] },
        { compositionNo: "layers", displayType: "image_with_number", compositionImagePath: null, layerCount: 2, rowList: [car("3"), car("4", 1)] },
      ],
    }],
  };
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
  // The title sits in the first row's train table and spans both 208px columns (two cars); later rows have none.
  assert.equal((html.match(/<td colSpan="2" style="[^"]*">Manual title/g) ?? []).length, 1);
  // Rows are measured in the browser, so the server render carries no fill yet; each row of layers is one measured unit.
  assert.doesNotMatch(html, /<td style="width:\d+px;min-width:\d+px;max-width:\d+px;height:57px;background-color:#00c6ff/);
  assert.equal((html.match(/data-composition-row="true"/g) ?? []).length, 2);
});

test("261130 #2: right fill tops each row up to the widest row, not each layer to the widest layer", () => {
  // A two-layer row (300 + 120 = 420 wide) next to a 400-wide row: only the 20px shortfall is filled.
  assert.deepEqual(getRowFillWidths([420, 400], [true, true]), [0, 20]);
  // A row with a remark column is never padded, but its width still sets the target.
  assert.deepEqual(getRowFillWidths([500, 400], [false, true]), [0, 100]);
  assert.deepEqual(getRowFillWidths([400.4, 400], [true, true]), [0, 0.4]);
});

test("261130 #2: without a 차호사진 the 차량제원 labels size the column to their text", () => {
  const data = {
    manageList: [{ trainManageId: 1, title: "Operator", year: null, filePath: null, position: "top", isPinned: true }],
    detailList: [{ trainManageId: 1, title: "Operator", sectionTitle: "Title", sectionWidthAlign: false,
      sectionRemarkEnabled: false, sectionRemark: null, compositions: [
        { compositionNo: "a", displayType: "full", compositionImagePath: null, rowList: [{ trainRowNo: "1", filePath: "/1.png" }] },
      ] }],
  };
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
  const label = html.match(/<td style="([^"]*)">차량번호<\/td>/)?.[1] ?? "";
  assert.match(label, /white-space:nowrap/);
  assert.doesNotMatch(label, /width:84px/);
});

test("stacked rows and side-by-side layers share one border and line up without a remark", () => {
  const car = (number, layerIndex = 0) => ({ trainRowNo: number, filePath: `/${number}.png`, layerIndex });
  const data = {
    manageList: [{ trainManageId: 1, title: "Operator", year: null, filePath: null, position: "top", isPinned: true }],
    detailList: [{ trainManageId: 1, title: "Operator", sectionTitle: "Title", sectionWidthAlign: false,
      sectionRemarkEnabled: false, sectionRemark: null, compositions: [
        { compositionNo: "a", displayType: "full", compositionImagePath: null, layerCount: 2, remark: "편성 비고", rowList: [car("1"), car("2", 1)] },
        { compositionNo: "b", displayType: "full", compositionImagePath: null, rowList: [car("3")] },
      ],
    }],
  };
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
  assert.match(html, /data-composition-layer="1" style="flex-shrink:0;margin-left:-1px"/);
  // The second row has no title: it draws its own top line and overlaps the row above by 1px.
  assert.equal((html.match(/margin-top:-1px;border-top:1px solid #000/g) ?? []).length, 1);
  assert.doesNotMatch(html, /overflow-x:auto/);
  // Both first-row layers render the title inside the train table, and the track is painted the same way with or without a remark.
  assert.doesNotMatch(html, /border-bottom:3px solid/);
  assert.equal((html.match(/>Title<\/td>/g) ?? []).length, 2);
  // Three vehicle "비고" label rows plus a single remark heading on the first layer only.
  assert.equal((html.match(/>비고<\/td>/g) ?? []).length, 4);
});

test("261122: composition photo has no track, width filler shows no info cells, sections stack without a gap", () => {
  const car = (number) => ({ trainRowNo: number, trainRowType: "TC", filePath: `/${number}.png`, layerIndex: 0 });
  const section = (sectionTitle, rows) => ({ trainManageId: 1, title: "Operator", sectionTitle, sectionWidthAlign: true,
    sectionRemarkEnabled: false, sectionRemark: null, compositions: [
      { compositionNo: `${sectionTitle}-a`, displayType: "full", compositionImagePath: "/number.png", rowList: rows.map(car) },
      { compositionNo: `${sectionTitle}-b`, displayType: "full", compositionImagePath: "/number.png", rowList: [car("solo")] },
    ] });
  const data = {
    manageList: [{ trainManageId: 1, title: "Operator", year: null, filePath: null, position: "top", isPinned: true }],
    detailList: [section("First", ["1", "2"]), section("Second", ["3", "4"])],
  };
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
  // 차호사진 cell draws no track; with cars the photo itself fills the track height, so no padding.
  const compositionCells = html.match(/<td style="width:84px[^"]*border-top:none[^"]*">/g) ?? html.match(/<td style="width:[0-9]+px;min-width:[0-9]+px;max-width:[0-9]+px;border-top:none;border-left:1px solid #000[^"]*">/g) ?? [];
  assert.ok(compositionCells.length > 0);
  for (const cell of compositionCells) {
    assert.match(cell, /border-bottom:none/);
    assert.match(cell, /padding-bottom:0/);
    assert.doesNotMatch(cell, /linear-gradient/);
  }
  // The second section attaches to the first with a 1px overlap instead of a 50px gap.
  assert.match(html, /<div style="margin-top:-1px"><div>/);
  assert.doesNotMatch(html, /margin-bottom:50px"><table/);
});

test("261122 #2: each layer shows its own composition photo, never the first layer's", () => {
  const car = (number, layerIndex) => ({ trainRowNo: number, trainRowType: "TC", filePath: `/${number}.png`, layerIndex });
  const composition = (layerImagePaths) => ({ compositionNo: "1", displayType: "full", compositionImagePath: "/first-layer.png", layerCount: 3,
    layerImagePaths, rowList: [car("a", 0), car("b", 1), car("c", 2)] });
  const render = (layerImagePaths) => renderToStaticMarkup(React.createElement(DotDetailContent, { data: {
    manageList: [{ trainManageId: 1, title: "Operator", year: null, filePath: null, position: "top", isPinned: true }],
    detailList: [{ trainManageId: 1, title: "Operator", sectionTitle: "Title", sectionWidthAlign: false,
      sectionRemarkEnabled: false, sectionRemark: null, compositions: [composition(layerImagePaths)] }],
  } }));
  const html = render({ 1: "/second-layer.png" });
  assert.equal((html.match(/src="\/first-layer.png"/g) ?? []).length, 1);
  assert.equal((html.match(/src="\/second-layer.png"/g) ?? []).length, 1);
  // Layer 3 has no photo of its own, so it shows none.
  assert.equal((render({}).match(/src="\/first-layer.png"/g) ?? []).length, 1);
});

test("261130 #7: 제작국가 shows the flag image before the country name", () => {
  const row = (countryFlagPath) => ({ trainRowNo: "2006", trainRowType: "TC", trainRowControl: "VVVF", trainRowYear: "2017", trainRowCountry: "대한민국", countryFlagPath, trainRowCompany: "다원시스", etc: null, filePath: null });
  const data = {
    manageList: [{ trainManageId: 1, title: "op", year: null, filePath: null, position: "top", isPinned: false }],
    detailList: [{ trainManageId: 1, title: "op", year: null, sectionTitle: null, sectionWidthAlign: false, sectionRemarkEnabled: false, sectionRemark: null,
      compositions: [{ compositionNo: "1", compositionImagePath: null, displayType: "full", rowList: [row("https://cdn/kr.png"), row(null)] }] }],
  };
  const html = renderToStaticMarkup(React.createElement(DotDetailContent, { data }));
  assert.match(html, /<img src="https:\/\/cdn\/kr.png" alt="" aria-hidden="true"[^>]*>대한민국/);
  assert.equal(html.match(/<img src="https:\/\/cdn\/kr.png"/g).length, 1, "only the row with a flag shows one");
});
