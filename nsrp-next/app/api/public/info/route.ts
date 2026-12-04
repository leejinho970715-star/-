import { NextResponse } from "next/server";
import { publicObjectUrl } from "@/lib/storage/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { PUBLIC_CDN_CACHE_HEADERS } from "@/lib/http-cache";

const INFO_CODES = {
  SITE_INTRO: "SITE_INTRO",
  STAFF_INTRO: "STAFF_INTRO",
  CONTRIBUTORS: "CONTRIBUTORS",
};

interface CodeWithPhoto {
  code_id: string;
  code_value: string | null;
  attach_id: number | null;
  photo: { file_path: string } | null;
}

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("code")
      .select(`
        code_id,
        code_value,
        attach_id,
        photo:attach!code_attach_id_fkey(file_path)
      `)
      .in("code_id", [INFO_CODES.SITE_INTRO, INFO_CODES.STAFF_INTRO, INFO_CODES.CONTRIBUTORS]);

    if (error) {
      console.error("Info fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const typedData = data as unknown as CodeWithPhoto[];
    const siteData = typedData?.find((c) => c.code_id === INFO_CODES.SITE_INTRO);
    const staffData = typedData?.find((c) => c.code_id === INFO_CODES.STAFF_INTRO);
    const contributorsData = typedData?.find((c) => c.code_id === INFO_CODES.CONTRIBUTORS);
    const publicPhotoUrl = (filePath: string | undefined) => {
      if (!filePath) return null;
      try {
        return publicObjectUrl(filePath);
      } catch (err) {
        console.warn(`[storage] Ignored invalid info photo path ${filePath}:`, err);
        return null;
      }
    };

    const result = {
      siteIntro: siteData?.code_value || "",
      siteIntroPhotoPath: publicPhotoUrl(siteData?.photo?.file_path),
      staffIntro: staffData?.code_value || "",
      staffIntroPhotoPath: publicPhotoUrl(staffData?.photo?.file_path),
      contributors: contributorsData?.code_value || "",
    };

    return NextResponse.json(result, { headers: PUBLIC_CDN_CACHE_HEADERS });
  } catch (error) {
    console.error("Info route error:", error);
    return NextResponse.json({ error: "서버 오류가 발생했습니다" }, { status: 500 });
  }
}
