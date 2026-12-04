import { pageMetadata } from "@/lib/i18n/metadata";

export { default } from "@/app/(public)/guide/[id]/page";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata("ja", "안내 규정", `/guide/${encodeURIComponent(id)}`);
}
