import { loadI18n } from "../../../test-support/i18n-loader.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import swc from "next/dist/build/swc/index.js";

const componentPath = path.resolve("components/public/home/dot-banner.tsx");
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

const { DotBanner } = componentModule.exports;

const sectorKeys = ["bridge", "ground", "underground1", "underground2"];
const sectors = sectorKeys.map((sectorKey, index) => ({
  sectorKey,
  sectorName: sectorKey,
  sortOrder: index + 1,
  direction: index % 2 === 0 ? "left" : "right",
  runOrder: "seq",
  speed: 100,
  intervalSec: 5,
  backgroundUrl: `/images/${sectorKey}.png`,
  items: [
    {
      itemId: index + 1,
      imageUrl: `/images/train-${sectorKey}.png`,
      sortOrder: 1,
    },
  ],
}));

const html = renderToStaticMarkup(React.createElement(DotBanner, { sectors }));

test("each sector renders its 1600 by 200 background from the left without scaling", () => {
  const tracks = html.match(/<div class="bg-train__track"[^>]*>/g) ?? [];

  assert.equal(tracks.length, 4);
  for (const track of tracks) {
    assert.match(track, /background-size:1600px 200px/);
    assert.match(track, /background-position:left top/);
    assert.match(track, /background-repeat:repeat-x/);
    assert.match(track, /height:200px/);
  }
});

test("only the train band of the background is drawn in front so trains pass behind poles", () => {
  const tracks = html.split('<div class="bg-train__track"').slice(1);

  assert.equal(tracks.length, 4);
  for (const track of tracks) {
    const trainIndex = track.indexOf("bg-train__train");
    const foreground = track.match(/<div aria-hidden="true" class="bg-train__foreground"[^>]*>/)?.[0] ?? "";

    assert.ok(trainIndex >= 0, "train must render");
    assert.ok(foreground, "foreground band must render");
    assert.ok(track.indexOf("bg-train__foreground") > trainIndex, "foreground must stack after the train");
    assert.match(foreground, /background-size:1600px 200px/);
    assert.match(foreground, /background-position:left -132px/);
    assert.match(foreground, /background-repeat:repeat-x/);
    assert.match(foreground, /height:57px/);
    assert.match(foreground, /bottom:11px/);
  }
});

test("train keeps source height and wheel alignment on every viewport", () => {
  const trains = html.match(/<img class="bg-train__train"[^>]*>/g) ?? [];

  assert.equal(trains.length, 4);
  for (const train of trains) {
    assert.match(train, /width:auto/);
    assert.match(train, /height:57px/);
    // Sprite rows 0..56 span background rows 132..188: pantograph meets the wire (row 131), wheels meet the rail (row 189).
    assert.match(train, /bottom:11px/);
  }
});

test("long trains start and finish fully outside the viewport", () => {
  const css = fs.readFileSync(path.resolve("public/css/style.css"), "utf8");
  const leftToRight = css.match(/@keyframes train_move_2\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  const rightToLeft = css.match(/@keyframes train_move\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

  assert.match(leftToRight, /left:\s*0/);
  assert.match(leftToRight, /translateX\(-100%\)/);
  assert.match(leftToRight, /left:\s*100%/);
  assert.match(rightToLeft, /left:\s*100%/);
  assert.match(rightToLeft, /left:\s*0/);
  assert.match(rightToLeft, /translateX\(-100%\)/);
  assert.doesNotMatch(leftToRight, /left:\s*-100%/);
  assert.doesNotMatch(rightToLeft, /right:\s*-100%/);
});

test("bundled sky and tunnel tracks put the train wheels at the rail in the same scene", () => {
  const fallbackHtml = renderToStaticMarkup(React.createElement(DotBanner, {
    sectors: [
      { ...sectors[0], backgroundUrl: "/images/bg.png" },
      { ...sectors[2], backgroundUrl: "/images/bg_2.png" },
    ],
  }));
  const tracks = fallbackHtml.match(/<div class="bg-train__track"[^>]*>/g) ?? [];

  assert.match(tracks[0], /data-scene="sky"/);
  assert.match(tracks[1], /data-scene="tunnel"/);
  const scenes = fallbackHtml.split('<div class="bg-train__track"').slice(1);
  assert.match(scenes[0], /class="bg-train__rail" style="height:30px"/);
  assert.match(scenes[0], /class="bg-train__train"[^>]*bottom:18px/);
  assert.match(scenes[1], /class="bg-train__rail" style="height:70px"/);
  assert.match(scenes[1], /class="bg-train__train"[^>]*bottom:58px/);
  assert.doesNotMatch(fallbackHtml, /bg-train__foreground/);
});

test("an unused bundled bridge does not draw a rail across the sky", () => {
  const rendered = renderToStaticMarkup(React.createElement(DotBanner, {
    sectors: [
      { ...sectors[0], backgroundUrl: "/images/bg.png", items: [{ ...sectors[0].items[0], imageUrl: null }] },
      { ...sectors[1], backgroundUrl: "/images/bg.png" },
    ],
  }));

  assert.equal((rendered.match(/data-scene="sky"/g) ?? []).length, 1);
  assert.ok(rendered.includes("/images/train-ground.png"));
});
