import { pageMetadata } from "@/lib/i18n/metadata";

export const metadata = pageMetadata("ko", "작성한 글 찾기", "/inquiry/find");

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
