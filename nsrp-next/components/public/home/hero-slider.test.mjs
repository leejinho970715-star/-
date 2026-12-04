import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import swc from "next/dist/build/swc/index.js";
import { loadI18n } from "../../../test-support/i18n-loader.mjs";

const filename = path.resolve("components/public/home/hero-slider.tsx");
const { code } = swc.transformSync(fs.readFileSync(filename, "utf8"), {
  filename,
  jsc: { parser: { syntax: "typescript", tsx: true }, transform: { react: { runtime: "automatic" } } },
  module: { type: "commonjs" },
});
const compiled = new Module(filename);
compiled.filename = filename;
compiled.paths = Module._nodeModulePaths(path.dirname(filename));
const originalRequire = compiled.require.bind(compiled);
let swiperProps;
compiled.require = (request) => {
  if (request === "@/lib/i18n/client") return loadI18n();
  // Swiper requires a browser; keep slide markup and inspect its input contract.
  if (request === "swiper/react") return {
    Swiper: (props) => { swiperProps = props; return React.createElement("div", null, props.children); },
    SwiperSlide: ({ children }) => React.createElement("div", null, children),
  };
  if (request === "swiper/modules") return {};
  if (request.includes("css")) return {};
  return originalRequire(request);
};
compiled._compile(code, filename);
const { HeroSlider } = compiled.exports;
const render = (slides) => renderToStaticMarkup(React.createElement(HeroSlider, { slides }));

test("each registered image gets a keyboard accessible dot below the photo", () => {
  const html = render([{ id: 1, imageUrl: "/one.png" }, { id: 2, imageUrl: null }, { id: 3, imageUrl: "/three.png" }]);
  const buttons = html.split("</main>")[1].match(/<button[^>]*><\/button>/g) ?? [];
  assert.equal(buttons.length, 2);
  assert.match(buttons[0], /aria-label="슬라이드 1"/);
  assert.match(buttons[0], /aria-current="true"/);
  assert.match(buttons[1], /aria-label="슬라이드 2"/);
  assert.doesNotMatch(buttons[1], /aria-current/);
  assert.doesNotMatch(html, /class="mouse"/);
  assert.equal(swiperProps.autoplay.delay, 3000);
  assert.equal(swiperProps.loop, true);
  assert.ok(swiperProps.navigation.prevEl);
  assert.equal(typeof swiperProps.onSlideChange, "function");
});

test("missing slides render nothing and a single image cannot autoplay or loop", () => {
  assert.equal(render([]), "");
  assert.equal(render([{ id: 1, imageUrl: null }]), "");
  const html = render([{ id: 1, imageUrl: "/one.png" }]);
  assert.equal((html.split("</main>")[1].match(/<button[^>]*><\/button>/g) ?? []).length, 1);
  assert.equal(swiperProps.autoplay, false);
  assert.equal(swiperProps.loop, false);
});
