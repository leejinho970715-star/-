import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { canAccessInquiry } from "@/lib/inquiry-session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function getEditableComment(boardId: number, commentId: number, password: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("inquiry_comment")
    .select("comment_id, password_hash, is_admin")
    .eq("comment_id", commentId)
    .eq("board_id", boardId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.is_admin || !data.password_hash) return null;
  return await bcrypt.compare(password, data.password_hash) ? data : null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const values = await params;
    const boardId = Number(values.id);
    const commentId = Number(values.commentId);
    if (!Number.isSafeInteger(boardId) || !canAccessInquiry(request, boardId)) {
      return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
    }

    const body = await request.json();
    const password = String(body.password || "");
    const content = String(body.content || "").trim();
    if (!content || content.length > 2_000) {
      return NextResponse.json({ error: "댓글 내용을 확인해주세요." }, { status: 400 });
    }

    const comment = await getEditableComment(boardId, commentId, password);
    if (!comment) {
      return NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 403 });
    }

    const { error } = await getSupabaseAdmin()
      .from("inquiry_comment")
      .update({ content, updated_at: new Date().toISOString() })
      .eq("comment_id", commentId)
      .eq("board_id", boardId);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Inquiry comment update error:", error);
    return NextResponse.json({ error: "댓글 수정에 실패했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const values = await params;
    const boardId = Number(values.id);
    const commentId = Number(values.commentId);
    if (!Number.isSafeInteger(boardId) || !canAccessInquiry(request, boardId)) {
      return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
    }

    const body = await request.json();
    const comment = await getEditableComment(boardId, commentId, String(body.password || ""));
    if (!comment) {
      return NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 403 });
    }

    const { error } = await getSupabaseAdmin()
      .from("inquiry_comment")
      .delete()
      .eq("comment_id", commentId)
      .eq("board_id", boardId);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Inquiry comment delete error:", error);
    return NextResponse.json({ error: "댓글 삭제에 실패했습니다." }, { status: 500 });
  }
}
