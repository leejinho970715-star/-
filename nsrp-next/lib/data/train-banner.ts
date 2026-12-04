import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { publicObjectUrl } from "@/lib/storage/server";
import type { PublicTrainBannerSector, TrainBannerSectorKey } from "@/types/train-banner";

const DEFAULT_SECTORS: Array<Omit<PublicTrainBannerSector, "items">> = [
  {
    sectorKey: "bridge",
    sectorName: "최상단(교각)",
    sortOrder: 1,
    direction: "left",
    runOrder: "seq",
    speed: 100,
    intervalSec: 5,
    backgroundUrl: "/images/bg.png",
  },
  {
    sectorKey: "ground",
    sectorName: "상단(지상)",
    sortOrder: 2,
    direction: "right",
    runOrder: "seq",
    speed: 100,
    intervalSec: 5,
    backgroundUrl: "/images/bg.png",
  },
  {
    sectorKey: "underground1",
    sectorName: "하단(지하1)",
    sortOrder: 3,
    direction: "left",
    runOrder: "seq",
    speed: 100,
    intervalSec: 5,
    backgroundUrl: "/images/bg_2.png",
  },
  {
    sectorKey: "underground2",
    sectorName: "최하단(지하2)",
    sortOrder: 4,
    direction: "right",
    runOrder: "seq",
    speed: 100,
    intervalSec: 5,
    backgroundUrl: "/images/bg_2.png",
  },
];

const DEFAULT_BACKGROUND_BY_SECTOR: Record<TrainBannerSectorKey, string> = {
  bridge: "/images/bg.png",
  ground: "/images/bg.png",
  underground1: "/images/bg_2.png",
  underground2: "/images/bg_2.png",
};

function defaultSectors(): PublicTrainBannerSector[] {
  return DEFAULT_SECTORS.map((sector) => ({ ...sector, items: [] }));
}

function publicUrl(filePath: string | null | undefined) {
  if (!filePath) return null;
  try {
    return publicObjectUrl(filePath);
  } catch (err) {
    console.warn(`[storage] Ignored invalid train banner path ${filePath}:`, err);
    return null;
  }
}

export async function fetchTrainBanner(): Promise<PublicTrainBannerSector[]> {
  const supabase = getSupabaseAdmin();

  const [
    { data: sectors, error: sectorError },
    { data: items, error: itemError },
  ] = await Promise.all([
    supabase
      .from("train_banner_sector")
      .select("sector_key, sector_name, sort_order, direction, run_order, speed, interval_sec, bg_attach_id")
      .order("sort_order", { ascending: true }),
    supabase
      .from("train_banner_item")
      .select("item_id, sector_key, attach_id, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  if (sectorError || itemError) {
    const error = sectorError ?? itemError;
    if (error && "code" in error && error.code !== "PGRST205") {
      console.error("Train banner fetch error:", error);
    }
    return defaultSectors();
  }

  const sectorRows = sectors ?? [];
  if (sectorRows.length === 0) return defaultSectors();

  const attachIds = [
    ...sectorRows.map((sector) => sector.bg_attach_id as number | null),
    ...(items ?? []).map((item) => item.attach_id as number | null),
  ].filter((id): id is number => id !== null);

  const attachMap: Record<number, string | null> = {};

  if (attachIds.length > 0) {
    const { data: attachRows } = await supabase
      .from("attach")
      .select("attach_id, file_path")
      .in("attach_id", [...new Set(attachIds)]);

    for (const row of attachRows ?? []) {
      attachMap[row.attach_id] = publicUrl(row.file_path);
    }
  }

  const itemRows = (items ?? []).map((item) => ({
    itemId: item.item_id,
    sectorKey: item.sector_key as TrainBannerSectorKey,
    imageUrl: item.attach_id ? (attachMap[item.attach_id] ?? null) : null,
    sortOrder: Number(item.sort_order ?? 0),
  }));

  return sectorRows.map((sector) => {
    const sectorKey = sector.sector_key as TrainBannerSectorKey;
    return {
      sectorKey,
      sectorName: sector.sector_name,
      sortOrder: Number(sector.sort_order ?? 0),
      direction: sector.direction === "right" || sector.direction === "random" ? sector.direction : "left",
      runOrder: sector.run_order === "random" ? "random" : "seq",
      speed: Number(sector.speed ?? 100),
      intervalSec: Number(sector.interval_sec ?? 5),
      backgroundUrl: sector.bg_attach_id
        ? (attachMap[sector.bg_attach_id] ?? DEFAULT_BACKGROUND_BY_SECTOR[sectorKey])
        : DEFAULT_BACKGROUND_BY_SECTOR[sectorKey],
      items: itemRows
        .filter((item) => item.sectorKey === sectorKey)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    };
  });
}
