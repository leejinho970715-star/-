import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { NOTICE_ORDER } from "@/lib/notice-order";
import { PUBLIC_CDN_CACHE_HEADERS } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pageNo = parseInt(searchParams.get("pageNo") || "1");
    const pageSize = 10;
    const searchKind = searchParams.get("searchKind") || "title";
    const search = searchParams.get("search") || "";

    const supabase = getSupabaseAdmin();

    // Build query
    let query = supabase
      .from("board")
      .select("board_id, title, reg_id, reg_dt, views, is_pinned, pin_order", { count: "exact" })
      .eq("board_type", "notice");

    // Add search filter
    if (search && searchKind === "title") {
      query = query.ilike("title", `%${search}%`);
    }

    // Get total count
    const { count: totalRecordCount } = await supabase
      .from("board")
      .select("*", { count: "exact", head: true })
      .eq("board_type", "notice");  // 소문자로 수정

    // Get paginated data
    const from = (pageNo - 1) * pageSize;
    const to = from + pageSize - 1;

    for (const order of NOTICE_ORDER) {
      query = query.order(order.column, {
        ascending: order.ascending,
        nullsFirst: order.nullsFirst,
      });
    }

    const { data, error } = await query.range(from, to);

    if (error) {
      throw error;
    }

    const totalPageCount = Math.ceil((totalRecordCount || 0) / pageSize);
    const pageGroupSize = 10;
    const currentGroup = Math.ceil(pageNo / pageGroupSize);
    const pageStartNo = (currentGroup - 1) * pageGroupSize + 1;
    const pageEndNo = Math.min(currentGroup * pageGroupSize, totalPageCount);

    const list = (data || []).map((item) => ({
      board_id: item.board_id,
      title: item.title,
      board_type: "notice",
      reg_id: item.reg_id,
      reg_dt: item.reg_dt,
      views: item.views,
      is_pinned: item.is_pinned,
      pin_order: item.pin_order,
    }));

    return NextResponse.json({
      list,
      pagination: {
        pageNo,
        totalRecordCount: totalRecordCount || 0,
        totalPageCount,
        pageStartNo,
        pageEndNo,
        pageSize,
      },
    }, { headers: PUBLIC_CDN_CACHE_HEADERS });
  } catch (error) {
    console.error("Error fetching boards:", error);
    return NextResponse.json(
      { error: "Failed to fetch boards" },
      { status: 500 }
    );
  }
}
