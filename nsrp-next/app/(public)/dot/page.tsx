import { fetchTrainLines } from "@/lib/data/trains";
import { PagePreparing } from "@/components/public/common/page-preparing";
import { DotCarousel } from "./DotCarousel";

export const revalidate = 60;

export default async function DotPage() {
  const { groups } = await fetchTrainLines();
  const hasLines = groups.some((group) => group.lines.length > 0);

  if (!hasLines) {
    return <PagePreparing />;
  }

  return <DotCarousel groups={groups} />;
}
