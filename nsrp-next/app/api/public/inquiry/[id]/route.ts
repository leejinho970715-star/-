import { NextRequest, NextResponse } from "next/server";
import { isInquiryStatus } from "@/lib/inquiry";
import { canAccessInquiry } from "@/lib/inquiry-session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const boardId = Number((await params).id);
    if (!Number.isSafeInteger(boardId) || !canAccessInquiry(request, boardId)) {
      return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const { data: board, error: boardError } = await supabase
      .from("board")
      .select("board_id, attach_id, title, content, reg_dt")
      .eq("board_id", boardId)
      .ilike("board_type", "inquiry")
      .maybeSingle();

    if (boardError) throw boardError;
    if (!board) return NextResponse.json({ error: "글을 찾을 수 없습니다." }, { status: 404 });

    const { data: access, error: accessError } = await supabase
      .from("inquiry_access")
      .select("author_name, status")
      .eq("board_id", boardId)
      .single();
    if (accessError) throw accessError;

    const attachIds = String(board.attach_id || "")
      .split(",")
      .map((id) => Number(id.trim()))
      .filter(Number.isSafeInteger);
    let attachments: Array<Record<string, unknown>> = [];

    if (attachIds.length > 0) {
      const { data: attachRows, error: attachError } = await supabase
        .from("attach")
        .select("attach_id, file_name, file_path")
        .in("attach_id", attachIds);
      if (attachError) throw attachError;

      const attachmentById = new Map((attachRows || []).map((row) => [row.attach_id, row]));
      attachments = attachIds.flatMap((attachId) => {
        const attachment = attachmentById.get(attachId);
        if (!attachment) return [];
        const downloadUrl = `/api/public/attachments/${attachment.attach_id}/download`;
        return [{
          attachId: attachment.attach_id,
          attach_id: attachment.attach_id,
          fileName: attachment.file_name,
          file_name: attachment.file_name,
          publicUrl: `${downloadUrl}?inline=1`,
          public_url: `${downloadUrl}?inline=1`,
          downloadUrl,
          download_url: downloadUrl,
        }];
      });
    }

    const { data: comments, error: commentsError } = await supabase
      .from("inquiry_comment")
      .select("comment_id, nickname, content, is_admin, created_at, updated_at")
      .eq("board_id", boardId)
      .order("created_at", { ascending: true })
      .order("comment_id", { ascending: true });
    if (commentsError) throw commentsError;

    return NextResponse.json({
      boardId: board.board_id,
      title: board.title || "제작의뢰",
      content: board.content || "",
      authorName: access.author_name,
      status: isInquiryStatus(access.status) ? access.status : "pending",
      regDt: board.reg_dt,
      attachments,
      comments: (comments || []).map((comment) => ({
        commentId: comment.comment_id,
        nickname: comment.nickname,
        content: comment.content,
        isAdmin: comment.is_admin,
        createdAt: comment.created_at,
        updatedAt: comment.updated_at,
      })),
    });
  } catch (error) {
    console.error("Inquiry detail error:", error);
    return NextResponse.json(
      { error: "제작의뢰를 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}
