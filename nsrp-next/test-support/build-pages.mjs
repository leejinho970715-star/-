import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const project = fileURLToPath(new URL("../", import.meta.url));
const basePath = process.env.NEXT_PUBLIC_NSRP_BASE_PATH ?? "/-";
if (!/^\/(?:[\w-]+\/?)*$/.test(basePath) || basePath.endsWith("/") && basePath !== "/") {
  throw new Error("Invalid Pages base path");
}
const prefix = basePath === "/" ? "" : basePath;
const upstream = "https://nsrp.co.kr";
const stage = await mkdtemp(path.join(tmpdir(), "nsrp-pages-"));
const output = path.join(project, "pages-out");

async function publicJson(route) {
  const response = await fetch(`${upstream}/api/public/${route}`, { signal: AbortSignal.timeout(20000), redirect: "error" });
  if (!response.ok) throw new Error(`Public API ${route}: ${response.status}`);
  return response.json();
}

async function stageSources() {
  for (const entry of ["app", "components", "hooks", "lib", "public", "test-support", "types", "package.json", "postcss.config.mjs", "tsconfig.json"]) {
    await cp(path.join(project, entry), path.join(stage, entry), {
      recursive: true,
      filter: (source) => {
        const relative = path.relative(project, source).split(path.sep).join("/");
        return !relative.startsWith("app/api") && !/\/inquiry\/(?:find|\[id\])(?:\/|$)/.test(relative) && !relative.endsWith(".test.mjs");
      },
    });
  }
  await symlink(path.join(project, "node_modules"), path.join(stage, "node_modules"), "junction");
  const config = {
    output: "export",
    basePath: prefix,
    trailingSlash: true,
    images: { unoptimized: true },
    experimental: { cpus: 2 },
  };
  await writeFile(path.join(stage, "next.config.mjs"), `export default ${JSON.stringify(config)};\n`);
}

async function adaptFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await adaptFiles(file);
    } else if (entry.name.endsWith(".tsx")) {
      const original = await readFile(file, "utf8");
      const result = original
        .replace(/^export const revalidate = \d+;\r?\n/gm, "")
        .replace(/(src=(?:\{[^\n]*?\s\?\s|\{)?["'`])\/images\//g, `$1${prefix}/images/`);
      if (result !== original) await writeFile(file, result);
    }
  }
}

async function preparePublicData() {
  const [notices, recent, links] = await Promise.all([
    publicJson("boards?pageNo=1"),
    publicJson("boards/recent?type=NOTICE&limit=5"),
    publicJson("title-links"),
  ]);
  const remaining = await Promise.all(Array.from({ length: Math.max(0, notices.pagination.totalPageCount - 1) }, (_, index) =>
    publicJson(`boards?pageNo=${index + 2}`)));
  const list = [...notices.list, ...remaining.flatMap((page) => page.list)];
  const ids = [...new Set([...list.map((notice) => notice.board_id), ...recent.boards.map((notice) => notice.boardId)])];
  if (ids.length === 0 || ids.some((id) => !Number.isSafeInteger(id))) {
    throw new Error("Public notices returned no usable ids");
  }
  const dir = path.join(stage, "public", "preview-data");
  await mkdir(dir);
  const writeJson = (name, data) => writeFile(path.join(dir, `${name}.json`), JSON.stringify(data));
  const intro = require("../lib/intro-content.json");
  const guide = require("./public-guide.json");
  await Promise.all([
    writeJson("notices", { list }), writeJson("recent-notices", recent), writeJson("title-links", links),
    writeJson("guide", guide), writeJson("info", intro),
    ...ids.map(async (id) => {
      const notice = await publicJson(`boards/${id}`);
      for (const attachment of notice.attachments ?? []) {
        for (const key of ["downloadUrl", "download_url"]) {
          if (attachment[key]?.startsWith("/")) attachment[key] = `${upstream}${attachment[key]}`;
        }
      }
      await writeJson(`notice-${id}`, notice);
    }),
  ]);
  return { notice: ids, guide: [guide.guide.board_id] };
}

async function prepareDynamicPages(routes) {
  const ko = path.join(stage, "app", "(public)");
  const ja = path.join(stage, "app", "(japanese)", "ja");
  for (const [route, ids] of Object.entries(routes)) {
    const koFile = path.join(ko, route, "[id]", "page.tsx");
    const jaFile = path.join(ja, route, "[id]", "page.tsx");
    let source = await readFile(koFile, "utf8");
    if (source.startsWith('"use client"')) {
      await writeFile(path.join(path.dirname(koFile), "client-page.tsx"), source);
      source = 'import ClientPage from "./client-page";\nexport default function Page({ params }: { params: Promise<{ id: string }> }) { return <ClientPage params={params} />; }\n';
    }
    const params = JSON.stringify(ids.map((id) => ({ id: String(id) })));
    await writeFile(koFile, `${source}\nexport function generateStaticParams() { return ${params}; }\n`);
    const jaSource = (await readFile(jaFile, "utf8")).replace(
      /export \{ default \} from ("[^"]+");/,
      'import KoreanPage from $1;\nexport default function Page({ params }: { params: Promise<{ id: string }> }) { return <KoreanPage params={params} />; }',
    );
    await writeFile(jaFile, `${jaSource}\nexport function generateStaticParams() { return ${params}; }\n`);
    console.log(`Pages export: ${ids.length} ${route} detail routes per language`);
  }
}

try {
  await stageSources();
  const routes = await preparePublicData();
  await adaptFiles(path.join(stage, "app"));
  await adaptFiles(path.join(stage, "components"));
  await prepareDynamicPages(routes);
  execFileSync(process.execPath, [require.resolve("next/dist/bin/next"), "build", "--webpack"], {
    cwd: stage,
    env: { ...process.env, NEXT_PUBLIC_NSRP_PAGES: "1", NEXT_PUBLIC_NSRP_BASE_PATH: prefix, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: "inherit",
  });
  await writeFile(path.join(stage, "out", ".nojekyll"), "");
  await rm(output, { recursive: true, force: true });
  await cp(path.join(stage, "out"), output, { recursive: true });
} finally {
  await rm(stage, { recursive: true, force: true });
}
