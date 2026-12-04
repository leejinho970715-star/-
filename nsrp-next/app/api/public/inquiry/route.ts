import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { deriveInquiryTitle } from "@/lib/inquiry-auth.mjs";
import { deleteStorageObjects, uploadStorageObject } from "@/lib/storage/server";

export const dynamic = "force-dynamic";

interface AttachmentPayload {
  file_name: string;
  file_path: string;
  file_ext: string | undefined;
  original_file_name: string;
  use_yn: string;
  reg_dt: string;
}

const isAttachPrimaryKeyConflict = (error: { code?: string; details?: string | null } | null) =>
  error?.code === "23505" && (error.details ?? "").includes("attach_id");

async function getNextAttachId(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("attach")
    .select("attach_id")
    .order("attach_id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.attach_id ? Number(data.attach_id) + 1 : 1;
}

async function insertAttachment(supabase: SupabaseClient, payload: AttachmentPayload) {
  const result = await supabase
    .from("attach")
    .insert(payload)
    .select("attach_id")
    .single();

  if (!isAttachPrimaryKeyConflict(result.error)) {
    return result;
  }

  let lastResult = result;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const nextAttachId = await getNextAttachId(supabase);
    const retryResult = await supabase
      .from("attach")
      .insert({
        attach_id: nextAttachId,
        ...payload,
      })
      .select("attach_id")
      .single();

    lastResult = retryResult;

    if (!isAttachPrimaryKeyConflict(retryResult.error)) {
      return retryResult;
    }
  }

  return lastResult;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const authorName = String(formData.get("name") || "").trim();
    const password = String(formData.get("password") || "");
    const content = String(formData.get("content") || "").trim();
    const files = formData.getAll("files") as File[];

    if (!authorName || !password || !content) {
      return NextResponse.json(
        { code: 400, message: "익명 닉네임, 비밀번호, 의뢰 내용은 필수입니다." },
        { status: 400 }
      );
    }
    if (authorName.length > 50 || password.length < 4 || password.length > 100) {
      return NextResponse.json(
        { code: 400, message: "닉네임은 50자 이하, 비밀번호는 4~100자로 입력해주세요." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const passwordHash = await bcrypt.hash(password, 12);

    // Handle file uploads
    const attachIds: number[] = [];
    const uploadedPaths: string[] = [];
    const errors: string[] = [];

    if (files && files.length > 0) {
      for (const file of files) {
        if (file.size === 0) {
          continue;
        }

        try {
          const fileExt = file.name.split(".").pop();
          const fileName = `inquiry/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

          await uploadStorageObject(fileName, new Uint8Array(await file.arrayBuffer()), {
            contentType: file.type || "application/octet-stream",
            cacheControl: "private, no-store",
          });

          // Save to attach table
          const { data: attachData, error: attachError } = await insertAttachment(supabase, {
            file_name: file.name,
            file_path: fileName,
            file_ext: fileExt,
            original_file_name: file.name,
            use_yn: "Y",
            reg_dt: new Date().toISOString(),
          });

          if (attachError) {
            console.error("Attach save error:", attachError);
            await deleteStorageObjects([fileName]);
            errors.push(`파일 정보 저장 실패 (${file.name}): ${attachError.message}`);
            continue;
          }

          attachIds.push(attachData.attach_id);
          uploadedPaths.push(fileName);
        } catch (fileError) {
          console.error("Error processing file:", fileError);
          errors.push(`파일 처리 중 오류 (${file.name}): ${fileError}`);
        }
      }
    }

    // Create inquiry board
    const { data: board, error: boardError } = await supabase.from("board").insert({
      attach_id: attachIds.length > 0 ? attachIds.join(",") : null,
      title: deriveInquiryTitle(content),
      content,
      board_type: "INQUIRY",
      email: null,
      reg_id: authorName,
      reg_dt: new Date().toISOString(),
    }).select("board_id").single();

    if (boardError) {
      console.error("Board insert error:", boardError);
      if (uploadedPaths.length > 0) {
        await deleteStorageObjects(uploadedPaths);
        await supabase.from("attach").delete().in("attach_id", attachIds);
      }
      throw boardError;
    }

    const { error: accessError } = await supabase.from("inquiry_access").insert({
      board_id: board.board_id,
      author_name: authorName,
      password_hash: passwordHash,
      status: "pending",
      is_legacy: false,
    });

    if (accessError) {
      console.error("Inquiry access save error:", accessError);
      await supabase.from("board").delete().eq("board_id", board.board_id);
      if (uploadedPaths.length > 0) {
        await deleteStorageObjects(uploadedPaths);
        await supabase.from("attach").delete().in("attach_id", attachIds);
      }
      throw accessError;
    }

    return NextResponse.json({
      code: 200,
      message: "제작의뢰 신청이 완료되었습니다.",
      boardId: board.board_id,
      attachCount: attachIds.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Error submitting inquiry:", error);
    return NextResponse.json(
      { code: 500, message: "제작의뢰 신청에 실패하였습니다." },
      { status: 500 }
    );
  }
}
