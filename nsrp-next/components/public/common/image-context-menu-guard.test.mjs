import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

class TestElement {
  constructor(tagName) {
    this.tagName = tagName;
  }

  closest(selector) {
    return selector === "img" && this.tagName === "img" ? this : null;
  }
}

globalThis.Element = TestElement;

const componentPath = path.resolve("components/public/common/image-context-menu-guard.tsx");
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
componentModule._compile(code, componentPath);

const { preventImageContextMenu } = componentModule.exports;

test("context menu is prevented for image targets", () => {
  let prevented = false;
  preventImageContextMenu({
    target: new TestElement("img"),
    preventDefault() {
      prevented = true;
    },
  });

  assert.equal(prevented, true);
});

test("context menu remains available for links, inputs, and text containers", () => {
  for (const tagName of ["a", "input", "textarea", "p"]) {
    let prevented = false;
    preventImageContextMenu({
      target: new TestElement(tagName),
      preventDefault() {
        prevented = true;
      },
    });
    assert.equal(prevented, false, tagName);
  }
});
