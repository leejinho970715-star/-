import { NextResponse } from "next/server";
import { publicObjectUrl } from "@/lib/storage/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { DEFAULT_HERO_SLIDE_SPEED } from "@/lib/data/hero-slides";

export const dynamic = "force-dynamic";

const SLIDE_SPEED_CODE_ID = "HERO_SLIDE_SPEED";

function normalizeSlideSpeed(value: unknown) {
  const speed = Number(value);
  return Number.isInteger(speed) && speed > 0 ? speed : DEFAULT_HERO_SLIDE_SPEED;
}

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const [
      { data: slides, error },
      { data: speedData, error: speedError },
    ] = await Promise.all([
      supabase
        .from("hero_slide")
        .select("id, attach_id, display_order")
        .order("display_order", { ascending: true }),
      supabase
        .from("code")
        .select("code_value")
        .eq("code_id", SLIDE_SPEED_CODE_ID)
        .maybeSingle(),
    ]);

    if (error) throw error;
    if (speedError) throw speedError;

    const slideRows = slides ?? [];
    const slideSpeed = normalizeSlideSpeed(speedData?.code_value);

    if (slideRows.length === 0) {
      return NextResponse.json({ data: [], slide_speed: slideSpeed });
    }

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

    const data = slideRows.map((slide) => ({
      id: slide.id,
      image_url: slide.attach_id ? (attachMap[slide.attach_id] ?? null) : null,
    }));

    return NextResponse.json({ data, slide_speed: slideSpeed });
  } catch (error) {
    console.error("Error fetching hero slides:", error);
    return NextResponse.json({ error: "Failed to fetch hero slides" }, { status: 500 });
  }
}
