export type StorageVisibility = "public" | "private";

const PUBLIC_PREFIXES = new Set([
  "composition-image",
  "hero-slides",
  "intro-photos",
  "train-banner",
  "train-line-logos",
  "train-manage-logos",
  "train-rows-image",
  "title-links",
]);

export function classifyStoragePath(filePath: string): StorageVisibility {
  const segments = filePath.split("/");
  if (
    !filePath
    || filePath.startsWith("/")
    || segments.length < 2
    || segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new Error(`unsupported storage path: ${filePath}`);
  }

  if (segments[0] === "inquiry") return "private";
  if (PUBLIC_PREFIXES.has(segments[0])) return "public";
  throw new Error(`unsupported storage path: ${filePath}`);
}
