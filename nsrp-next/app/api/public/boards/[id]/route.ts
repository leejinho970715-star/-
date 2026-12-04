import { NextRequest, NextResponse } from "next/server";
import { publicObjectUrl } from "@/lib/storage/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const boardId = parseInt(id);

    const supabase = getSupabaseAdmin();

    // Get current views and increment
    const { data: currentBoard } = await supabase
      .from("board")
      .select("views, board_type")
      .eq("board_id", boardId)
      .ilike("board_type", "notice")
      .single();

    if (currentBoard) {
      await supabase
        .from("board")
        .update({ views: (currentBoard.views || 0) + 1 })
        .eq("board_id", boardId);
    }

    // Get board detail
    const { data: board, error: boardError } = await supabase
      .from("board")
      .select("*")
      .eq("board_id", boardId)
      .ilike("board_type", "notice")
      .single();

    if (boardError) {
      throw boardError;
    }

    // Get attachments if any
    const attachments = [];
    if (board.attach_id) {
      const attachIds = board.attach_id
        .split(",")
        .map((id: string) => parseInt(id.trim()))
        .filter((attachId: number) => Number.isFinite(attachId));

      const { data: attachData, error: attachError } = await supabase
        .from("attach")
        .select("attach_id, file_name, file_path")
        .in("attach_id", attachIds);

      if (!attachError && attachData) {
        for (const attach of attachData) {
          let publicUrl: string | null = null;
          try {
            publicUrl = publicObjectUrl(attach.file_path);
          } catch (err) {
            console.warn(`[storage] Ignored invalid attachment path for attach_id ${attach.attach_id}:`, err);
            publicUrl = null;
          }

          attachments.push({
            attachId: attach.attach_id,
            attach_id: attach.attach_id,
            fileName: attach.file_name,
            file_name: attach.file_name,
            publicUrl,
            public_url: publicUrl,
            downloadUrl: `/api/public/attachments/${attach.attach_id}/download`,
            download_url: `/api/public/attachments/${attach.attach_id}/download`,
          });
        }
      }
    }

    return NextResponse.json({
      boardId: board.board_id,
      board_id: board.board_id,
      title: board.title,
      content: board.content,
      regId: board.reg_id,
      reg_id: board.reg_id,
      regDt: board.reg_dt,
      reg_dt: board.reg_dt,
      views: board.views,
      is_pinned: board.is_pinned,
      pin_order: board.pin_order,
      attachments,
    });
  } catch (error) {
    console.error("Error fetching board detail:", error);
    return NextResponse.json(
      { error: "Failed to fetch board detail" },
      { status: 500 }
    );
  }
}
