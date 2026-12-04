import { NextRequest, NextResponse } from "next/server";
import { fetchTrainLineDetail } from "@/lib/data/trains";

export const revalidate = 300; // 5분 ISR

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const trainLineId = parseInt(id, 10);

    if (isNaN(trainLineId) || trainLineId <= 0) {
      return NextResponse.json({ error: "Invalid train line ID" }, { status: 400 });
    }

    const data = await fetchTrainLineDetail(trainLineId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching train line detail:", error);
    return NextResponse.json({ error: "Failed to fetch train line detail" }, { status: 500 });
  }
}
