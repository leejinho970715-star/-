import { pageMetadata } from "@/lib/i18n/metadata";

export const metadata = pageMetadata("ko", "안내 규정", "/guide");

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
