import { pageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata("ko", "안내 규정", `/guide/${encodeURIComponent(id)}`);
}

export default function DetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
