import { loadI18n } from "../../../test-support/i18n-loader.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import swc from "next/dist/build/swc/index.js";

const componentPath = path.resolve("app/(public)/dot/DotCarousel.tsx");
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

const { DotCarousel } = componentModule.exports;

test("public train line logo exposes its saved scale to responsive CSS", () => {
  const groups = [{
    type: "기차",
    country: "한국",
    lines: [{
      trainLineId: 1,
      trainLineName: "기관차",
      logoPath: "/logo.png",
      logoScale: 150,
    }],
  }];

  const html = renderToStaticMarkup(React.createElement(DotCarousel, { groups }));

  assert.match(html, /--logo-scale:1\.5/);
  assert.match(html, /transform:scale\(var\(--logo-scale\)\)/);
  assert.match(html, /transform-origin:center/);
  assert.doesNotMatch(html, /train-categories/);
});

test("the six train categories each use their own illustration when they have no saved logo", () => {
  const categories = [
    ["기관차", "locomotive"],
    ["고속철도", "high-speed"],
    ["디젤 · 전기동차", "multiple-unit"],
    ["객차", "passenger-coach"],
    ["화물열차", "freight-train"],
    ["보선차량", "maintenance-train"],
  ];
  const groups = [{ type: "기차", country: "한국", lines: categories.map(([trainLineName], index) => ({
    trainLineId: index + 1, trainLineName, logoPath: null, logoScale: 100,
  })) }];
  const html = renderToStaticMarkup(React.createElement(DotCarousel, { groups }));
  for (const [, file] of categories) assert.ok(html.includes(`/images/train-categories/${file}.webp`));
});

test("Japanese train links and text stay in Japanese routes", () => {
  const { LocaleProvider } = loadI18n();
  const groups = [{ type: "기차", country: "한국", lines: [{ trainLineId: 1, trainLineName: "기관차", logoPath: null, logoScale: 100 }] }];
  const html = renderToStaticMarkup(React.createElement(LocaleProvider, { locale: "ja" }, React.createElement(DotCarousel, { groups })));
  assert.match(html, /href="\/ja\/dot\/1"/);
  assert.match(html, /機関車/);
  assert.match(html, /前の国へ/);
  assert.doesNotMatch(html, /이전 국가/);
});
