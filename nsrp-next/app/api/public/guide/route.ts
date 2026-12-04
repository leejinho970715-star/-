import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { PUBLIC_CDN_CACHE_HEADERS } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (id !== null && (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0)) {
      return NextResponse.json({ error: "Invalid guide ID" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    let query = supabase.from("board").select("*").ilike("board_type", "guide");
    if (id) query = query.eq("board_id", id);

    const { data, error } = await query
      .order("reg_dt", { ascending: false })
      .order("board_id", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      guide: data ? {
        board_id: data.board_id,
        title: data.title,
        content: data.content,
        updated_on: data.guide_updated_on ?? null,
      } : null,
    }, { headers: PUBLIC_CDN_CACHE_HEADERS });
  } catch (error) {
    console.error("Error fetching guide:", error);
    return NextResponse.json({ error: "Failed to fetch guide" }, { status: 500 });
  }
}
