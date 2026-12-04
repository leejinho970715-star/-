import { pageMetadata } from "@/lib/i18n/metadata";

export { default } from "@/app/(public)/dot/page";
export const revalidate = 60;

export const metadata = pageMetadata("ja", "철도도트", "/dot");
