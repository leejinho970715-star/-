import { SiteRoot, japaneseMetadata } from "@/components/public/layout/site-root";

export const metadata = japaneseMetadata;

export default function JapaneseLayout({ children }: { children: React.ReactNode }) {
  return <SiteRoot locale="ja">{children}</SiteRoot>;
}
