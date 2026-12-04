export const isPagesPreview = process.env.NEXT_PUBLIC_NSRP_PAGES === "1";
export const pagesBasePath = process.env.NEXT_PUBLIC_NSRP_BASE_PATH || "";
export const publicSiteOrigin = "https://nsrp.co.kr";

export function siteAsset(path) {
  return `${pagesBasePath}${path}`;
}

export function publicResource(apiPath, staticFile) {
  return isPagesPreview ? siteAsset(`/preview-data/${staticFile}.json`) : apiPath;
}
