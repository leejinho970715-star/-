import { pageMetadata } from "@/lib/i18n/metadata";

export { default } from "@/app/(public)/notice/[id]/page";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata("ja", "공지사항", `/notice/${encodeURIComponent(id)}`);
}
