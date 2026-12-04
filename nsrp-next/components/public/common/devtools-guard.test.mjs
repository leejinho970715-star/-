import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import swc from "next/dist/build/swc/index.js";

class TestElement {
  constructor(tagName, { editable = false } = {}) {
    this.tagName = tagName;
    this.editable = editable;
  }

  closest(selector) {
    const editableTags = ["input", "textarea", "select"];
    if (selector.includes("input") && (editableTags.includes(this.tagName) || this.editable)) return this;
    return null;
  }
}

globalThis.Element = TestElement;

const componentPath = path.resolve("components/public/common/devtools-guard.tsx");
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

const { isDevToolsShortcut, preventPageContextMenu } = componentModule.exports;

const key = (code, keyValue, modifiers = {}) => ({
  code,
  key: keyValue,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...modifiers,
});

test("developer tools and view-source shortcuts are recognized on Windows, Linux, and macOS", () => {
  const blocked = [
    key("F12", "F12"),
    key("KeyI", "I", { ctrlKey: true, shiftKey: true }),
    key("KeyJ", "J", { ctrlKey: true, shiftKey: true }),
    key("KeyC", "C", { ctrlKey: true, shiftKey: true }),
    key("KeyI", "ˆ", { metaKey: true, altKey: true }),
    key("KeyJ", "∆", { metaKey: true, altKey: true }),
    key("KeyC", "ç", { metaKey: true, altKey: true }),
    key("KeyU", "u", { ctrlKey: true }),
    key("KeyU", "u", { metaKey: true }),
    key("KeyU", "¨", { metaKey: true, altKey: true }),
  ];

  for (const event of blocked) {
    assert.equal(isDevToolsShortcut(event), true, JSON.stringify(event));
  }
});

test("ordinary editing and navigation shortcuts stay available", () => {
  const allowed = [
    key("KeyC", "c", { ctrlKey: true }),
    key("KeyC", "c", { metaKey: true }),
    key("KeyV", "v", { metaKey: true }),
    key("KeyI", "i"),
    key("KeyJ", "J", { shiftKey: true }),
    key("F5", "F5"),
    key("KeyR", "r", { metaKey: true, shiftKey: true }),
  ];

  for (const event of allowed) {
    assert.equal(isDevToolsShortcut(event), false, JSON.stringify(event));
  }
});

test("page context menu is blocked except inside editable fields", () => {
  const run = (target) => {
    let prevented = false;
    preventPageContextMenu({ target, preventDefault() { prevented = true; } });
    return prevented;
  };

  for (const tagName of ["img", "a", "p", "div"]) {
    assert.equal(run(new TestElement(tagName)), true, tagName);
  }
  for (const tagName of ["input", "textarea"]) {
    assert.equal(run(new TestElement(tagName)), false, tagName);
  }
  assert.equal(run(new TestElement("div", { editable: true })), false, "contenteditable");
});

test("public layout mounts the guard only for production builds", () => {
  const layout = fs.readFileSync(path.resolve("components/public/layout/public-shell.tsx"), "utf8");
  const guard = fs.readFileSync(componentPath, "utf8");

  assert.match(layout, /<DevToolsGuard \/>/);
  assert.match(guard, /process\.env\.NODE_ENV !== "production"/);
});
