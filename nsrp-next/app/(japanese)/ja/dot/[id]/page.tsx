import { pageMetadata } from "@/lib/i18n/metadata";

export { default } from "@/app/(public)/dot/[id]/page";
export const revalidate = 60;
export { generateStaticParams } from "@/app/(public)/dot/[id]/page";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata("ja", "철도도트", `/dot/${encodeURIComponent(id)}`);
}
