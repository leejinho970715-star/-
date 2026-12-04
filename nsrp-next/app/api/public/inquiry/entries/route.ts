import { NextRequest, NextResponse } from "next/server";
import { isInquiryStatus } from "@/lib/inquiry";
import { getAuthorizedInquiryIds } from "@/lib/inquiry-session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const authorizedIds = getAuthorizedInquiryIds(request);
    if (authorizedIds.length === 0) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page")) || 1);
    const search = (request.nextUrl.searchParams.get("search") || "").trim();
    const limit = 10;
    const from = (page - 1) * limit;
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from("board")
      .select("board_id, title, reg_dt", { count: "exact" })
      .in("board_id", authorizedIds)
      .ilike("board_type", "inquiry");

    if (search) query = query.ilike("title", `%${search}%`);

    const { data: boards, error, count } = await query
      .order("reg_dt", { ascending: false })
      .range(from, from + limit - 1);
    if (error) throw error;

    const boardIds = (boards || []).map((board) => board.board_id);
    const { data: accessRows, error: accessError } = boardIds.length > 0
      ? await supabase
          .from("inquiry_access")
          .select("board_id, author_name, status")
          .in("board_id", boardIds)
      : { data: [], error: null };
    if (accessError) throw accessError;

    const accessByBoardId = new Map(
      (accessRows || []).map((row) => [Number(row.board_id), row])
    );
    const list = (boards || []).map((board) => {
      const access = accessByBoardId.get(Number(board.board_id));
      return {
        boardId: board.board_id,
        title: board.title || "제작의뢰",
        authorName: access?.author_name || "작성자",
        status: isInquiryStatus(access?.status) ? access.status : "pending",
        regDt: board.reg_dt,
      };
    });

    return NextResponse.json({
      list,
      pagination: {
        page,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / limit)),
      },
    });
  } catch (error) {
    console.error("Inquiry list error:", error);
    return NextResponse.json(
      { error: "제작의뢰 목록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}
