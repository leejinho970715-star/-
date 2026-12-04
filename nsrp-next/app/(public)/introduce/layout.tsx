import { pageMetadata } from "@/lib/i18n/metadata";

export const metadata = pageMetadata("ko", "홈소개", "/introduce");

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
