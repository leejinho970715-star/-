import { SiteRoot, koreanMetadata } from "@/components/public/layout/site-root";

export const metadata = koreanMetadata;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <SiteRoot locale="ko">{children}</SiteRoot>;
}
