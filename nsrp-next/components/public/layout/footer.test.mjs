import { loadI18n } from "../../../test-support/i18n-loader.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import swc from "next/dist/build/swc/index.js";

function compileModule(filePath) {
  const source = fs.readFileSync(filePath, "utf8");
  const { code } = swc.transformSync(source, {
    filename: filePath,
    jsc: {
      parser: { syntax: "typescript", tsx: filePath.endsWith(".tsx") },
      transform: { react: { runtime: "automatic" } },
    },
    module: { type: "commonjs" },
  });
  const compiledModule = new Module(filePath);
  compiledModule.filename = filePath;
  compiledModule.paths = Module._nodeModulePaths(path.dirname(filePath));
  return { code, compiledModule };
}

const titleLinksPath = path.resolve("lib/title-links.ts");
const titleLinksBuild = compileModule(titleLinksPath);
titleLinksBuild.compiledModule._compile(titleLinksBuild.code, titleLinksPath);

const brandPath = path.resolve("components/public/layout/brand-logo.tsx");
const brandBuild = compileModule(brandPath);
const brandRequire = brandBuild.compiledModule.require.bind(brandBuild.compiledModule);
brandBuild.compiledModule.require = (request) => request.endsWith(".module.css")
  ? { logo: "brand-logo", header: "brand-header", brand: "brand", wordmark: "wordmark" }
  : brandRequire(request);
brandBuild.compiledModule._compile(brandBuild.code, brandPath);

const footerPath = path.resolve("components/public/layout/footer.tsx");
const footerBuild = compileModule(footerPath);
const originalRequire = footerBuild.compiledModule.require.bind(
  footerBuild.compiledModule
);
footerBuild.compiledModule.require = (request) => {
  if (request === "./brand-logo") return brandBuild.compiledModule.exports;
  if (request.endsWith(".module.css")) return { logo: "brand-logo" };
  if (request === "@/lib/i18n/client") return loadI18n();
  if (request === "@/lib/title-links") {
    return titleLinksBuild.compiledModule.exports;
  }
  return originalRequire(request);
};
footerBuild.compiledModule._compile(footerBuild.code, footerPath);

const { Footer, TitleLinkIcons, scrollFooterIntoView } = footerBuild.compiledModule.exports;

const headerPath = path.resolve("components/public/layout/header.tsx");
const headerBuild = compileModule(headerPath);
const headerRequire = headerBuild.compiledModule.require.bind(headerBuild.compiledModule);
headerBuild.compiledModule.require = (request) => {
  if (request === "@/lib/i18n/client") return loadI18n();
  if (request === "./brand-logo") return brandBuild.compiledModule.exports;
  if (request.endsWith(".module.css")) return { logo: "brand-logo", header: "brand-header" };
  if (request === "./language-switch") return { LanguageSwitch: () => null };
  if (request === "next/link") return function LinkMock({ children, ...props }) { return React.createElement("a", props, children); };
  return headerRequire(request);
};
headerBuild.compiledModule._compile(headerBuild.code, headerPath);

test("header and footer display the unspaced brand name and preserve its symbol", () => {
  for (const Component of [headerBuild.compiledModule.exports.Header, Footer]) {
    const html = renderToStaticMarkup(React.createElement(Component));
    assert.match(html, /aria-label="신서울공작창"/);
    assert.match(html, /<strong>신서울공작창<\/strong>/);
    assert.match(html, /NEW SEOUL RAILWAY PLANT/);
    assert.match(html, /src="\/images\/logo_small\.png"[^>]*alt=""/);
    assert.doesNotMatch(html, /신서울 공작창/);
  }
});

test("bottom control renders as a button instead of a hash link", () => {
  const html = renderToStaticMarkup(React.createElement(Footer));
  const underbar = html.slice(html.indexOf('class="underbar"'));

  assert.match(underbar, /<button[^>]*type="button"[^>]*>/);
  assert.doesNotMatch(underbar, /<a href="#">/);
});

test("bottom control scrolls the footer element to the viewport end", () => {
  assert.equal(typeof scrollFooterIntoView, "function");

  let receivedOptions;
  const footer = {
    scrollIntoView(options) {
      receivedOptions = options;
    },
  };

  scrollFooterIntoView(footer);

  assert.deepEqual(receivedOptions, { behavior: "smooth", block: "end" });
});

test("footer copyright uses the current year and requested wording", () => {
  const html = renderToStaticMarkup(React.createElement(Footer));
  const currentYear = new Date().getFullYear();

  assert.match(
    html,
    new RegExp(`Copyright ⓒ ${currentYear} 김진운 All rights reserved\\.`)
  );
});

test("footer renders custom links in saved order with uploaded icons", () => {
  assert.equal(typeof TitleLinkIcons, "function");

  const links = [
    {
      key: "support",
      label: "후원",
      href: "https://example.com/support",
      iconUrl: "/images/support.png",
      iconAttachId: 7,
      x: 0,
      y: 0,
      enabled: true,
    },
    {
      key: "blog",
      label: "블로그",
      href: "/blog",
      iconUrl: null,
      iconAttachId: null,
      x: 0,
      y: 0,
      enabled: true,
    },
  ];
  const html = renderToStaticMarkup(
    React.createElement(TitleLinkIcons, { links })
  );

  assert.ok(html.indexOf("후원") < html.indexOf("블로그"));
  assert.match(html, /href="https:\/\/example\.com\/support"/);
  assert.match(html, /src="\/images\/support\.png"/);
  assert.match(html, /href="\/blog"/);
});

test("footer icons use a compact graphic inside a full-size touch target", () => {
  const css = fs.readFileSync(path.resolve("public/css/rail-layout.css"), "utf8");
  assert.match(css, /\.title-link-icons a \{[^}]*width: 2\.75rem;[^}]*height: 2\.75rem;/);
  assert.match(css, /\.title-link-icons a > p \{ width: 1\.125rem; height: 1\.125rem; \}/);
  assert.match(css, /@media \(max-width: 25rem\) \{\s*#wrap > footer \{ grid-template-columns: minmax\(0, 1fr\); \}/);
});
