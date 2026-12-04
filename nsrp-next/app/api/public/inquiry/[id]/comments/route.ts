import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { canAccessInquiry } from "@/lib/inquiry-session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const boardId = Number((await params).id);
    if (!Number.isSafeInteger(boardId) || !canAccessInquiry(request, boardId)) {
      return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
    }

    const body = await request.json();
    const nickname = String(body.nickname || "").trim();
    const password = String(body.password || "");
    const content = String(body.content || "").trim();
    if (!nickname || !password || !content) {
      return NextResponse.json(
        { error: "익명 닉네임, 비밀번호, 댓글을 입력해주세요." },
        { status: 400 }
      );
    }
    if (nickname.length > 50 || password.length < 4 || password.length > 100 || content.length > 2_000) {
      return NextResponse.json({ error: "댓글 입력값을 확인해주세요." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("inquiry_comment").insert({
      board_id: boardId,
      nickname,
      password_hash: await bcrypt.hash(password, 12),
      content,
      is_admin: false,
    });
    if (error) throw error;

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Inquiry comment create error:", error);
    return NextResponse.json({ error: "댓글 등록에 실패했습니다." }, { status: 500 });
  }
}
