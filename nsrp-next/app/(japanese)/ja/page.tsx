import { pageMetadata } from "@/lib/i18n/metadata";

export { default } from "@/app/(public)/page";
export const revalidate = 300;

export const metadata = pageMetadata("ja", "신서울공작창", "/");
