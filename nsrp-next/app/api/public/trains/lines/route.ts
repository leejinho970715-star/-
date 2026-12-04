import { NextResponse } from "next/server";
import { fetchTrainLines } from "@/lib/data/trains";

export const revalidate = 300; // 5분 ISR

export async function GET() {
  try {
    const data = await fetchTrainLines();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching train lines:", error);
    return NextResponse.json({ error: "Failed to fetch train lines" }, { status: 500 });
  }
}
