export type TitleLinkKey = string;

export interface TitleLinkSetting {
  key: TitleLinkKey;
  label: string;
  href: string;
  iconUrl: string | null;
  iconAttachId: number | null;
  x: number;
  y: number;
  enabled: boolean;
}

export const TITLE_LINK_SETTINGS_CODE_ID = "TITLE_LINK_SETTINGS";

export const DEFAULT_TITLE_LINKS: TitleLinkSetting[] = [
  {
    key: "twitter",
    label: "트위터",
    href: "#",
    iconUrl: null,
    iconAttachId: null,
    x: 240,
    y: 100,
    enabled: true,
  },
  {
    key: "blog",
    label: "블로그",
    href: "https://blog.naver.com/gray8501",
    iconUrl: null,
    iconAttachId: null,
    x: 175,
    y: 100,
    enabled: true,
  },
  {
    key: "instagram",
    label: "인스타",
    href: "#",
    iconUrl: null,
    iconAttachId: null,
    x: 110,
    y: 100,
    enabled: true,
  },
];

const MAX_HREF_LENGTH = 500;
const MAX_ICON_URL_LENGTH = 1000;
const MAX_KEY_LENGTH = 100;
const MAX_LABEL_LENGTH = 50;
const MAX_COORDINATE = 4000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeCoordinate(value: unknown, fallback: number) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return fallback;
  return Math.min(MAX_COORDINATE, Math.max(0, Math.round(numericValue)));
}

function normalizeHref(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, MAX_HREF_LENGTH);
}

function normalizeText(value: unknown, fallback: string, maxLength: number) {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().slice(0, maxLength);
  return normalized || fallback;
}

function normalizeIconUrl(value: unknown) {
  if (typeof value !== "string") return null;
  return value.trim().slice(0, MAX_ICON_URL_LENGTH) || null;
}

function normalizeIconAttachId(value: unknown) {
  const numericValue = Number(value);
  if (!Number.isInteger(numericValue) || numericValue <= 0) return null;
  return numericValue;
}

function normalizeEnabled(value: unknown, fallback: boolean) {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

function parseStoredValue(value: unknown) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export function normalizeTitleLinks(value: unknown): TitleLinkSetting[] {
  const parsedValue = parseStoredValue(value);
  const hasStoredLinks = Array.isArray(parsedValue)
    || (isRecord(parsedValue) && Array.isArray(parsedValue.links));

  if (!hasStoredLinks) {
    return DEFAULT_TITLE_LINKS.map((link) => ({ ...link }));
  }

  const rawLinks = Array.isArray(parsedValue)
    ? parsedValue
    : (parsedValue as { links: unknown[] }).links;
  const usedKeys = new Set<string>();

  return rawLinks.flatMap((rawLink, index) => {
    if (!isRecord(rawLink)) return [];

    const requestedKey = normalizeText(rawLink.key, `custom-${index + 1}`, MAX_KEY_LENGTH);
    let key = requestedKey;
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${requestedKey}-${suffix}`;
      suffix += 1;
    }
    usedKeys.add(key);

    const defaultLink = DEFAULT_TITLE_LINKS.find((link) => link.key === requestedKey);
    const fallback: TitleLinkSetting = defaultLink ?? {
      key,
      label: "링크",
      href: "",
      iconUrl: null,
      iconAttachId: null,
      x: 0,
      y: 0,
      enabled: true,
    };

    return [{
      key,
      label: normalizeText(rawLink.label, fallback.label, MAX_LABEL_LENGTH),
      href: normalizeHref(rawLink.href, fallback.href),
      iconUrl: normalizeIconUrl(rawLink.iconUrl),
      iconAttachId: normalizeIconAttachId(rawLink.iconAttachId),
      x: normalizeCoordinate(rawLink.x, fallback.x),
      y: normalizeCoordinate(rawLink.y, fallback.y),
      enabled: normalizeEnabled(rawLink.enabled, fallback.enabled),
    }];
  });
}
