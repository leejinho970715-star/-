import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { publicObjectUrl } from "@/lib/storage/server";
import type { LineGroup, DotDetailData } from "@/types/railway";
import { isPagesPreview, publicSiteOrigin } from "../pages-preview.js";
import catalog from "../../test-support/public-train-catalog.json";

async function readPreviewCatalog<T>(path = ""): Promise<T | undefined> {
  if (isPagesPreview) {
    if (!path) return catalog as T;
    const response = await fetch(`${publicSiteOrigin}/api/public/trains/lines${path}`, {
      cache: "force-cache",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Public train details returned ${response.status} for ${path}`);
    return response.json() as Promise<T>;
  }
  const endpoint = process.env.NSRP_PREVIEW_CATALOG_URL;
  if (process.env.NODE_ENV !== "development" || !endpoint) return undefined;

  const response = await fetch(`${endpoint}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Preview catalog request returned ${response.status}`);
  return response.json() as Promise<T>;
}

export async function fetchTrainLineIds(): Promise<number[]> {
  const preview = await readPreviewCatalog<{ groups: LineGroup[] }>();
  if (preview) return preview.groups.flatMap((group) => group.lines.map((line) => line.trainLineId));

  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from("train_line").select("train_line_id");
  return (data ?? []).map((r) => r.train_line_id);
}

export async function fetchTrainLineName(trainLineId: number): Promise<string | null> {
  const preview = await readPreviewCatalog<{ groups: LineGroup[] }>();
  if (preview) {
    return preview.groups.flatMap((group) => group.lines)
      .find((line) => line.trainLineId === trainLineId)?.trainLineName ?? null;
  }

  const { data, error } = await getSupabaseAdmin()
    .from("train_line")
    .select("train_line_name")
    .eq("train_line_id", trainLineId)
    .maybeSingle();
  if (error) throw error;
  return data?.train_line_name ?? null;
}

const DEFAULT_TYPE_ORDER = [
  { type_name: "기차", sort_order: 1, country: "한국" },
  { type_name: "지하철", sort_order: 2, country: "한국" },
  { type_name: "광역급행철도", sort_order: 3, country: "한국" },
  { type_name: "시외철도", sort_order: 4, country: "한국" },
  { type_name: "경전철", sort_order: 5, country: "한국" },
  { type_name: "국가철도공단", sort_order: 6, country: "한국" },
  { type_name: "기타", sort_order: 7, country: "한국" },
];

type CompositionDataRow = {
  train_composition_id: number;
  train_manage_id: number;
  composition_no: string | null;
  section_title: string | null;
  section_width_align: boolean | null;
  section_remark_enabled: boolean | null;
  section_remark: string | null;
  composition_attach_id: number | null;
  no_bg_color: string | null;
  no_text_color: string | null;
  type_bg_color: string | null;
  type_text_color: string | null;
  control_bg_color: string | null;
  control_text_color: string | null;
  year_bg_color: string | null;
  year_text_color: string | null;
  reg_dt: string | null;
  sort_order?: number;
  entry_kind?: "composition" | "spacer";
  dot_align?: "left" | "center";
  layer_count?: number;
  remark?: string | null;
};

type ManageDataRow = {
  train_manage_id: number;
  attach_id: number | null;
  title: string | null;
  year: string | null;
  hyper_link: string | null;
  position: string | null;
  is_pinned: boolean | null;
};

type TrainRowDataRow = {
  train_row_id: number;
  train_composition_id: number | null;
  attach_id: number | null;
  item_kind: string | null;
  layer_index: number | null;
  train_row_no: string | null;
  train_row_type: string | null;
  train_row_control: string | null;
  train_row_year: string | null;
  train_row_country: string | null;
  country_attach_id?: number | null; // absent until the 261130 #7 migration runs
  train_row_company: string | null;
  etc: string | null;
  no_bg_color: string | null;
  no_text_color: string | null;
  type_bg_color: string | null;
  type_text_color: string | null;
  control_bg_color: string | null;
  control_text_color: string | null;
  year_bg_color: string | null;
  year_text_color: string | null;
  reg_dt: string | null;
  sort_order: number | null;
};

type TrainLineDetailRpc = {
  manages: ManageDataRow[];
  compositions: CompositionDataRow[];
  rows: TrainRowDataRow[];
  layer_images?: { train_composition_id: number; layer_index: number; attach_id: number }[];
  attaches: { attach_id: number; file_path: string }[];
};

function buildUrlMap(
  attachRows: { attach_id: number; file_path: string }[]
): Record<number, string> {
  const map: Record<number, string> = {};
  for (const row of attachRows) {
    if (row.file_path) {
      try {
        map[row.attach_id] = publicObjectUrl(row.file_path);
      } catch (err) {
        console.warn(`[storage] Ignored invalid public object path for attach_id ${row.attach_id}:`, err);
      }
    }
  }
  return map;
}

function normalizeManagePosition(value: unknown): "top" | "bottom" {
  return value === "bottom" ? "bottom" : "top";
}

function normalizeBoolean(value: unknown): boolean {
  return value === true;
}

// ─── /dot 페이지 ───────────────────────────────────────────────────────────────
export async function fetchTrainLines(): Promise<{ groups: LineGroup[] }> {
  const preview = await readPreviewCatalog<{ groups: LineGroup[] }>();
  if (preview) return preview;

  const supabase = getSupabaseAdmin();

  const [typeResult, lineResult] = await Promise.all([
    supabase
      .from("train_line_type_config")
      .select("type_name, sort_order, country, is_main_pinned")
      .order("is_main_pinned", { ascending: false })
      .order("country", { ascending: true })
      .order("sort_order", { ascending: true }),
    supabase
      .from("train_line")
      .select("train_line_id, train_line_name, train_line_type, attach_id, logo_scale")
      .order("sort_order"),
  ]);

  if (lineResult.error) throw lineResult.error;

  const typeOrder =
    typeResult.error || !typeResult.data?.length
      ? DEFAULT_TYPE_ORDER
      : typeResult.data;

  const lines = lineResult.data ?? [];

  // attach 일괄 조회
  const attachIds = [
    ...new Set(lines.map((r) => r.attach_id).filter((id): id is number => id !== null)),
  ];

  let urlMap: Record<number, string> = {};
  if (attachIds.length > 0) {
    const { data: attachRows } = await supabase
      .from("attach")
      .select("attach_id, file_path")
      .in("attach_id", attachIds);
    urlMap = buildUrlMap(attachRows ?? []);
  }

  const groups: LineGroup[] = typeOrder.map(({ type_name, country }) => ({
    type: type_name,
    country,
    lines: lines
      .filter((line) => line.train_line_type === type_name)
      .map((line) => ({
        trainLineId: line.train_line_id,
        trainLineName: line.train_line_name ?? "",
        logoPath: line.attach_id ? (urlMap[line.attach_id] ?? null) : null,
        logoScale: typeof line.logo_scale === "number" ? line.logo_scale : 100,
      })),
  }));

  return { groups };
}

// ─── /dot/[id] 페이지 ──────────────────────────────────────────────────────────
export async function fetchTrainLineDetail(trainLineId: number): Promise<DotDetailData> {
  const preview = await readPreviewCatalog<DotDetailData>(`/${trainLineId}/detail`);
  if (preview) return preview;

  const supabase = getSupabaseAdmin();

  // ①~④ 운영사 → 편성 → 차량 → 첨부를 DB 함수 1회 호출로 조회 (docs/sql/get_train_line_detail.sql)
  const { data, error } = await supabase.rpc("get_train_line_detail", {
    p_train_line_id: trainLineId,
  });
  if (error) throw error;
  const detail = data as TrainLineDetailRpc | null;

  const manages = (detail?.manages ?? []).sort((a, b) =>
    Number(normalizeManagePosition(a.position) === "bottom") - Number(normalizeManagePosition(b.position) === "bottom") ||
    String(a.year ?? "").localeCompare(String(b.year ?? ""), "ko", { numeric: true })
  );

  if (manages.length === 0) {
    return { manageList: [], detailList: [] };
  }

  const compositions = detail?.compositions ?? [];
  compositions.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
    (a.reg_dt ?? "").localeCompare(b.reg_dt ?? "") || a.train_composition_id - b.train_composition_id);

  const rowData = detail?.rows ?? [];
  rowData.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
    String(a.reg_dt ?? "").localeCompare(String(b.reg_dt ?? "")) || a.train_row_id - b.train_row_id);

  const urlMap = buildUrlMap(detail?.attaches ?? []);
  const layerImagePathsByComp = new Map<number, Record<number, string>>();
  for (const image of detail?.layer_images ?? []) {
    const url = urlMap[image.attach_id];
    if (!url) continue;
    const paths = layerImagePathsByComp.get(image.train_composition_id) ?? {};
    paths[image.layer_index] = url;
    layerImagePathsByComp.set(image.train_composition_id, paths);
  }

  // ⑤ 메모리에서 조립

  // 운영사 목록
  const manageList = manages.map((m) => ({
    trainManageId: m.train_manage_id,
    title: m.title ?? "",
    year: m.year,
    hyperLink: m.hyper_link,
    filePath: m.attach_id ? (urlMap[m.attach_id] ?? null) : null,
    position: normalizeManagePosition(m.position),
    isPinned: normalizeBoolean(m.is_pinned),
  }));

  // 차량을 composition_id 별로 그룹화
  const rowsByComp = new Map<number, typeof rowData>();
  for (const row of rowData) {
    const cid = row.train_composition_id;
    if (cid === null) continue;
    if (!rowsByComp.has(cid)) rowsByComp.set(cid, []);
    rowsByComp.get(cid)!.push(row);
  }

  // 편성을 manage_id 별로 그룹화
  const compsByManage = new Map<number, typeof compositions>();
  for (const comp of compositions) {
    const mid = comp.train_manage_id;
    if (!compsByManage.has(mid)) compsByManage.set(mid, []);
    compsByManage.get(mid)!.push(comp);
  }

  function hasValue(v: string | null | undefined): boolean {
    return v !== null && v !== undefined && v.trim() !== "";
  }

  function detectDisplayType(
    rows: { trainRowNo: string; trainRowType: string | null; trainRowControl: string | null; trainRowYear: string | null; trainRowCountry: string | null; trainRowCompany: string | null; etc: string | null; filePath: string | null }[]
  ): "full" | "image_with_number" | "image_only" {
    if (rows.length === 0) return "full";

    const hasDetails = rows.some(
      (r) =>
        hasValue(r.trainRowType) ||
        hasValue(r.trainRowControl) ||
        hasValue(r.trainRowYear) ||
        hasValue(r.trainRowCountry) ||
        hasValue(r.trainRowCompany) ||
        hasValue(r.etc)
    );
    if (hasDetails) return "full";
    return rows.some((r) => hasValue(r.trainRowNo))
      ? "image_with_number"
      : "image_only";
  }

  const detailList = manages
    .flatMap((manage) => {
      const manageComps = compsByManage.get(manage.train_manage_id) ?? [];
      const sections = new Map<string, {
        sectionTitle: string | null;
        sectionWidthAlign: boolean;
        sectionRemarkEnabled: boolean;
        sectionRemark: string | null;
        comps: typeof manageComps;
      }>();

      for (const comp of manageComps) {
        const sectionTitle = comp.section_title || null;
        const lastSection = Array.from(sections.entries()).at(-1);
        const sectionKey = lastSection?.[1].sectionTitle === sectionTitle
          ? lastSection[0]
          : String(sections.size);
        if (!sections.has(sectionKey)) {
          sections.set(sectionKey, {
            sectionTitle,
            sectionWidthAlign: false,
            sectionRemarkEnabled: false,
            sectionRemark: null,
            comps: [],
          });
        }
        const section = sections.get(sectionKey)!;
        section.sectionWidthAlign = section.sectionWidthAlign || !!comp.section_width_align;
        section.sectionRemarkEnabled = section.sectionRemarkEnabled || !!comp.section_remark_enabled;
        if (!section.sectionRemark && comp.section_remark) {
          section.sectionRemark = comp.section_remark;
        }
        section.comps.push(comp);
      }

      return Array.from(sections.values()).map((section) => {
        const compositionItems = section.comps
          .map((comp) => {
            const rows = rowsByComp.get(comp.train_composition_id) ?? [];
            const rowList = rows.map((row) => ({
              itemKind: row.item_kind === "divider" ? "divider" as const : "vehicle" as const,
              layerIndex: row.layer_index ?? 0,
              trainRowNo: row.train_row_no ?? "",
              trainRowType: row.train_row_type,
              trainRowControl: row.train_row_control,
              trainRowYear: row.train_row_year,
              trainRowCountry: row.train_row_country,
              countryFlagPath: row.country_attach_id ? (urlMap[row.country_attach_id] ?? null) : null,
              trainRowCompany: row.train_row_company,
              etc: row.etc,
              filePath: row.attach_id ? (urlMap[row.attach_id] ?? null) : null,
              noBgColor: row.no_bg_color ?? null,
              noTextColor: row.no_text_color ?? null,
              typeBgColor: row.type_bg_color ?? null,
              typeTextColor: row.type_text_color ?? null,
              controlBgColor: row.control_bg_color ?? null,
              controlTextColor: row.control_text_color ?? null,
              yearBgColor: row.year_bg_color ?? null,
              yearTextColor: row.year_text_color ?? null,
            }));

            return {
              entryKind: comp.entry_kind === "spacer" ? "spacer" as const : "composition" as const,
              dotAlign: comp.dot_align === "center" ? "center" as const : "left" as const,
              layerCount: Math.max(1, comp.layer_count ?? 1),
              remark: comp.remark ?? null,
              compositionNo: comp.composition_no ?? "미분류",
              displayType: detectDisplayType(rowList.filter((row) => row.itemKind !== "divider")),
              compositionImagePath: comp.composition_attach_id
                ? (urlMap[comp.composition_attach_id] ?? null)
                : null,
              layerImagePaths: layerImagePathsByComp.get(comp.train_composition_id) ?? {},
              rowList,
            };
          })
          .filter((c) => c.entryKind === "spacer" || c.rowList.length > 0);

        return {
          trainManageId: manage.train_manage_id,
          title: manage.title,
          year: manage.year,
          sectionTitle: section.sectionTitle,
          sectionWidthAlign: section.sectionWidthAlign,
          sectionRemarkEnabled: section.sectionRemarkEnabled,
          sectionRemark: section.sectionRemark,
          compositions: compositionItems,
        };
      });
    })
    .filter((m) => m.compositions.length > 0);

  return {
    manageList,
    detailList,
  };
}
