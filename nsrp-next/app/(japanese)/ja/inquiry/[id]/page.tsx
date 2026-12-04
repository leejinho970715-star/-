import { pageMetadata } from "@/lib/i18n/metadata";

export { default } from "@/app/(public)/inquiry/[id]/page";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata("ja", "제작의뢰", `/inquiry/${encodeURIComponent(id)}`);
}
