import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { publicObjectUrl } from "@/lib/storage/server";

export interface HeroSlideData {
  id: number;
  imageUrl: string | null;
}

const SLIDE_SPEED_CODE_ID = "HERO_SLIDE_SPEED";
export const DEFAULT_HERO_SLIDE_SPEED = 3000;

function normalizeSlideSpeed(value: unknown) {
  const speed = Number(value);
  return Number.isInteger(speed) && speed > 0 ? speed : DEFAULT_HERO_SLIDE_SPEED;
}

export async function fetchHeroSlides(): Promise<HeroSlideData[]> {
  const supabase = getSupabaseAdmin();

  const { data: slides, error } = await supabase
    .from("hero_slide")
    .select("id, attach_id, display_order")
    .order("display_order", { ascending: true });

  if (error) throw error;

  const slideRows = slides ?? [];
  if (slideRows.length === 0) return [];

  const attachIds = slideRows
    .map((s) => s.attach_id)
    .filter((v): v is number => v !== null);

  const attachMap: Record<number, string> = {};

  if (attachIds.length > 0) {
    const { data: attachRows } = await supabase
      .from("attach")
      .select("attach_id, file_path")
      .in("attach_id", attachIds);

    for (const row of attachRows ?? []) {
      if (row.file_path) {
        try {
          attachMap[row.attach_id] = publicObjectUrl(row.file_path);
        } catch (err) {
          console.warn(`[storage] Ignored invalid hero slide path for attach_id ${row.attach_id}:`, err);
        }
      }
    }
  }

  return slideRows.map((slide) => ({
    id: slide.id,
    imageUrl: slide.attach_id ? (attachMap[slide.attach_id] ?? null) : null,
  }));
}

export async function fetchHeroSlideSpeed(): Promise<number> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("code")
    .select("code_value")
    .eq("code_id", SLIDE_SPEED_CODE_ID)
    .maybeSingle();

  if (error) {
    console.error("Hero slide speed fetch error:", error);
    return DEFAULT_HERO_SLIDE_SPEED;
  }

  return normalizeSlideSpeed(data?.code_value);
}
