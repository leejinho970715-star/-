import { GuideContent } from "@/components/public/guide/guide-content";

export default async function GuideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GuideContent id={id} />;
}
