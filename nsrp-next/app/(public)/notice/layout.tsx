import { pageMetadata } from "@/lib/i18n/metadata";

export const metadata = pageMetadata("ko", "공지사항", "/notice");

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
