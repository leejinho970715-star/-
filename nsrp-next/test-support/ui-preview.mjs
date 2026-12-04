import { createServer } from "node:http";
import catalog from "./public-train-catalog.json" with { type: "json" };
import publicGuide from "./public-guide.json" with { type: "json" };
import intro from "../lib/intro-content.json" with { type: "json" };

// Loopback-only fixture service for reviewing the public UI.
const appUrl = `http://127.0.0.1:${process.env.NSRP_PREVIEW_PORT || 3000}`;
const dataPort = Number(process.env.NSRP_PREVIEW_DATA_PORT || 3101);
const catalogIds = new Set(catalog.groups.flatMap((group) => group.lines.map((line) => line.trainLineId)));
const publicCatalogUrl = "https://nsrp.co.kr/api/public/trains/lines";
const media = ["slides1.png", "slides2.png", "slides3.png", "train.gif"];
const introPhotoPath = new URL(intro.siteIntroPhotoPath).pathname.slice(1);
const { guide } = publicGuide;
const noticeTitles = ["철도도트 자료 이용 안내", "신서울공작창에 오신 것을 환영합니다", "철도도트 목록 업데이트 안내"];
const board = noticeTitles.map((title, index) => ({
  board_id: index + 1,
  title,
  board_type: "notice",
  content: "<p>디자인 미리보기용 예시 공지입니다.</p>",
  reg_id: "신서울공작창",
  reg_dt: `2026-11-${24 - index}T00:00:00Z`,
  is_pinned: index === 0,
  pin_order: index === 0 ? 1 : null,
  views: 0,
}));
board.push({
  board_id: guide.board_id,
  board_type: "guide",
  title: guide.title,
  content: guide.content,
  guide_updated_on: guide.updated_on,
});
const data = {
  board,
  hero_slide: [1, 2, 3].map((id) => ({ id, attach_id: id, display_order: id })),
  attach: media.map((file, index) => ({
    attach_id: index + 1,
    file_path: `${index < 3 ? "hero-slides" : "train-banner"}/${file}`,
  })),
  train_banner_sector: ["bridge", "ground", "underground1", "underground2"].map((sector_key, index) => ({
    sector_key, sector_name: sector_key, sort_order: index + 1, direction: index % 2 ? "right" : "left",
    run_order: "seq", speed: 100, interval_sec: 5, bg_attach_id: null,
  })),
  train_banner_item: [{ item_id: 1, sector_key: "ground", attach_id: 4, sort_order: 1 }],
  code: [
    { code_id: "HERO_SLIDE_SPEED", code_value: "6500" },
    { code_id: "SITE_INTRO", code_value: intro.siteIntro, photo: { file_path: introPhotoPath } },
    { code_id: "STAFF_INTRO", code_value: intro.staffIntro },
    { code_id: "CONTRIBUTORS", code_value: intro.contributors },
  ],
};

createServer(async (request, response) => {
  const url = new URL(request.url, appUrl);
  const key = url.pathname.split("/").pop();
  if (request.method === "GET" && url.pathname === "/preview/train-lines") {
    response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(catalog));
    return;
  }
  const detail = url.pathname.match(/^\/preview\/train-lines\/(\d+)\/detail$/);
  if (request.method === "GET" && detail) {
    const id = Number(detail[1]);
    if (!catalogIds.has(id)) {
      response.writeHead(404, { "Content-Type": "application/json" }).end('{"message":"Unknown train line"}');
      return;
    }
    try {
      const source = await fetch(`${publicCatalogUrl}/${id}/detail`, {
        signal: AbortSignal.timeout(12_000),
        redirect: "error",
      });
      if (!source.ok) throw new Error(`HTTP ${source.status}`);
      const details = await source.json();
      response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(details));
    } catch (error) {
      console.error(`Public train line ${id} detail:`, error.message);
      response.writeHead(502, { "Content-Type": "application/json" }).end('{"message":"Public train detail unavailable"}');
    }
    return;
  }
  if (url.pathname.startsWith("/storage/v1/object/public/") && media.includes(key)) {
    response.writeHead(302, { Location: `${appUrl}/images/${key}` }).end();
    return;
  }
  if (url.pathname === `/storage/v1/object/public/nsrp-bucket/${introPhotoPath}`) {
    response.writeHead(302, { Location: intro.siteIntroPhotoPath }).end();
    return;
  }
  if (!url.pathname.startsWith("/rest/v1/") || request.method === "POST" || request.method === "DELETE") {
    response.writeHead(403, { "Content-Type": "application/json" }).end('{"message":"Read-only UI preview"}');
    return;
  }
  const matching = (data[key] ?? []).filter((row) => [...url.searchParams].every(([column, filter]) => {
    if (filter.startsWith("eq.")) return String(row[column]) === filter.slice(3);
    if (filter.startsWith("ilike.")) return String(row[column]).toLowerCase().includes(filter.slice(6).replaceAll("%", "").toLowerCase());
    if (filter.startsWith("in.(")) return filter.slice(4, -1).split(",").includes(String(row[column]));
    return true;
  }));
  const offset = Number(url.searchParams.get("offset") ?? 0);
  const limit = Number(url.searchParams.get("limit") ?? matching.length);
  const rows = matching.slice(offset, offset + limit);
  const single = request.headers.accept?.includes("vnd.pgrst.object");
  response.writeHead(request.method === "PATCH" ? 204 : 200, {
    "Content-Type": "application/json",
    "Content-Range": rows.length ? `${offset}-${offset + rows.length - 1}/${matching.length}` : "*/0",
  }).end(request.method === "HEAD" || request.method === "PATCH" ? undefined : JSON.stringify(single ? (rows[0] ?? null) : rows));
}).listen(dataPort, "127.0.0.1", () => console.log(`UI fixture service on http://127.0.0.1:${dataPort}`));
