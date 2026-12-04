import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  normalizeTitleLinks,
  TITLE_LINK_SETTINGS_CODE_ID,
} from "@/lib/title-links";
import { PUBLIC_CDN_CACHE_HEADERS } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("code")
      .select("code_value")
      .eq("code_id", TITLE_LINK_SETTINGS_CODE_ID)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json(
      { links: normalizeTitleLinks(data?.code_value) },
      { headers: PUBLIC_CDN_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Public title links fetch error:", error);
    return NextResponse.json({ links: normalizeTitleLinks(null) });
  }
}
