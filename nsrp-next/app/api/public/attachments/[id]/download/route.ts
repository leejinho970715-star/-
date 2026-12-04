import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedInquiryIds } from "@/lib/inquiry-session";
import { downloadStorageObject } from "@/lib/storage/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const INLINE_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
]);

function encodeContentDispositionFileName(fileName: string) {
  const fallbackName = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  const encodedName = encodeURIComponent(fileName).replace(/['()]/g, escape);

  return `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const attachId = Number(id);

    if (!Number.isFinite(attachId)) {
      return NextResponse.json({ error: "Invalid attachment id" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: candidateBoards, error: boardError } = await supabase
      .from("board")
      .select("board_id, board_type, attach_id")
      .like("attach_id", `%${attachId}%`);

    if (boardError) throw boardError;

    const owners = (candidateBoards || []).filter((board) =>
      String(board.attach_id || "")
        .split(",")
        .map((value) => Number(value.trim()))
        .includes(attachId)
    );

    if (owners.length === 0) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }

    const isPublicAttachment = owners.some((board) => {
      const boardType = String(board.board_type || "").toLowerCase();
      return boardType === "notice" || boardType === "guide";
    });
    const authorizedInquiryIds = new Set(getAuthorizedInquiryIds(request));
    const canAccessPrivateAttachment = owners.some(
      (board) => String(board.board_type || "").toLowerCase() === "inquiry"
        && authorizedInquiryIds.has(Number(board.board_id))
    );

    if (!isPublicAttachment && !canAccessPrivateAttachment) {
      return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
    }

    const { data: attachment, error: attachmentError } = await supabase
      .from("attach")
      .select("file_name, file_path")
      .eq("attach_id", attachId)
      .single();

    if (attachmentError || !attachment?.file_path) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }

    const file = await downloadStorageObject(attachment.file_path);

    const fileName = attachment.file_name || attachment.file_path.split("/").pop() || "download";
    const canRenderInline = request.nextUrl.searchParams.get("inline") === "1"
      && !!file.contentType
      && INLINE_IMAGE_TYPES.has(file.contentType);
    const disposition = canRenderInline
      ? "inline"
      : encodeContentDispositionFileName(fileName);
    const headers = new Headers({
      "Content-Disposition": disposition,
      "Content-Type": file.contentType || "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    const responseBytes = new Uint8Array(file.bytes.byteLength);
    responseBytes.set(file.bytes);
    return new NextResponse(responseBytes.buffer, { headers });
  } catch (error) {
    console.error("Error downloading attachment:", error);
    return NextResponse.json(
      { error: "Failed to download attachment" },
      { status: 500 }
    );
  }
}
