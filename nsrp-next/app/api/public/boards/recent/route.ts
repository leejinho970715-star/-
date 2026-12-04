import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { NOTICE_ORDER } from "@/lib/notice-order";
import { PUBLIC_CDN_CACHE_HEADERS } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const requestedType = searchParams.get("type") || "NOTICE";
    if (requestedType.toUpperCase() !== "NOTICE") {
      return NextResponse.json({ error: "Unsupported board type" }, { status: 400 });
    }
    const limit = parseInt(searchParams.get("limit") || "5");

    const supabase = getSupabaseAdmin();

    let query = supabase
      .from("board")
      .select("board_id, title, content, reg_dt, is_pinned, pin_order")
      .ilike("board_type", "notice");

    for (const order of NOTICE_ORDER) {
      query = query.order(order.column, {
        ascending: order.ascending,
        nullsFirst: order.nullsFirst,
      });
    }

    const { data, error } = await query.limit(limit);

    if (error) {
      throw error;
    }

    const boards = (data || []).map((item) => ({
      boardId: item.board_id,
      title: item.title,
      content: item.content,
      regDt: item.reg_dt,
      isPinned: item.is_pinned,
    }));

    return NextResponse.json({ boards }, { headers: PUBLIC_CDN_CACHE_HEADERS });
  } catch (error) {
    console.error("Error fetching recent boards:", error);
    return NextResponse.json(
      { error: "Failed to fetch recent boards" },
      { status: 500 }
    );
  }
}
