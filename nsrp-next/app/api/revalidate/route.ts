import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { secret, paths } = body as { secret: string; paths: string[] };

    if (!secret || secret !== process.env.REVALIDATE_SECRET) {
      return NextResponse.json({ error: "Invalid secret" }, { status: 401 });
    }

    if (!Array.isArray(paths) || paths.length === 0) {
      return NextResponse.json({ error: "paths is required" }, { status: 400 });
    }

    for (const path of paths) {
      if (path === "/dot/[id]") {
        revalidatePath("/dot/[id]", "page");
      } else {
        revalidatePath(path);
      }
    }

    return NextResponse.json({ revalidated: true, paths });
  } catch {
    return NextResponse.json({ error: "Failed to revalidate" }, { status: 500 });
  }
}
