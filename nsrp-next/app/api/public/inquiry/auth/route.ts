import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  INQUIRY_ACCESS_COOKIE,
  INQUIRY_ACCESS_MAX_AGE_SECONDS,
  issueInquiryAccessToken,
} from "@/lib/inquiry-session";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const authorName = String(body.authorName || "").trim();
    const password = String(body.password || "");

    if (!authorName || !password) {
      return NextResponse.json(
        { error: "작성자명과 비밀번호를 입력해주세요." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("inquiry_access")
      .select("board_id, password_hash")
      .eq("author_name", authorName)
      .eq("is_legacy", false);

    if (error) throw error;

    const matches = await Promise.all(
      (data || []).map(async (entry) => ({
        boardId: Number(entry.board_id),
        matches: Boolean(entry.password_hash) && await bcrypt.compare(password, entry.password_hash),
      }))
    );
    const boardIds = matches.filter((entry) => entry.matches).map((entry) => entry.boardId);

    if (boardIds.length === 0) {
      return NextResponse.json(
        { error: "글을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const response = NextResponse.json({ success: true, count: boardIds.length });
    response.cookies.set(INQUIRY_ACCESS_COOKIE, issueInquiryAccessToken(boardIds), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: INQUIRY_ACCESS_MAX_AGE_SECONDS,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Inquiry auth error:", error);
    return NextResponse.json(
      { error: "글을 찾는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(INQUIRY_ACCESS_COOKIE, "", { maxAge: 0, path: "/" });
  return response;
}
