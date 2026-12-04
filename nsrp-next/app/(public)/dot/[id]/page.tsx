import { fetchTrainLineDetail, fetchTrainLineIds, fetchTrainLineName } from "@/lib/data/trains";
import { DotDetailContent } from "@/components/public/dot/dot-detail-content";
import { LocalizedContent } from "@/lib/i18n/client";
import { PagePreparing } from "@/components/public/common/page-preparing";

export const revalidate = 60;

export async function generateStaticParams() {
  const ids = await fetchTrainLineIds();
  return ids.map((id) => ({ id: String(id) }));
}

export default async function DotDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trainLineId = parseInt(id, 10);

  if (isNaN(trainLineId) || trainLineId <= 0) {
    return (
      <div style={{ padding: "100px", textAlign: "center" }}>
        <p><LocalizedContent text="잘못된 접근입니다." /></p>
      </div>
    );
  }

  const [data, lineName] = await Promise.all([
    fetchTrainLineDetail(trainLineId),
    fetchTrainLineName(trainLineId),
  ]);

  const hasCompositions = data?.detailList.some(
    (detail) => detail.compositions.length > 0
  );

  if (!data || data.manageList.length === 0 || !hasCompositions) {
    return lineName ? (
      <section className="rail-dot-detail rail-dot-detail--empty">
        <h1><LocalizedContent text={lineName} /></h1>
        <p><LocalizedContent text="아직 등록된 차량 편성 정보가 없습니다." /></p>
      </section>
    ) : <PagePreparing />;
  }

  return <DotDetailContent data={data} lineName={lineName} />;
}
