import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import swc from "next/dist/build/swc/index.js";

const cache = new Map();
export function loadI18n(name = "client") {
  if (cache.has(name)) return cache.get(name);
  const filename = path.resolve(`lib/i18n/${name}.${name === "client" ? "tsx" : "ts"}`);
  const { code } = swc.transformSync(fs.readFileSync(filename, "utf8"), {
    filename,
    jsc: { parser: { syntax: "typescript", tsx: name === "client" }, transform: { react: { runtime: "automatic" } } },
    module: { type: "commonjs" },
  });
  const compiled = new Module(filename);
  compiled.filename = filename;
  compiled.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = compiled.require.bind(compiled);
  compiled.require = (request) => request === "./shared" ? loadI18n("shared") : original(request);
  compiled._compile(code, filename);
  cache.set(name, compiled.exports);
  return compiled.exports;
}
