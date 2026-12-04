import messages from "./ja.json";
import content from "./content-ja.json";

export type Locale = "ko" | "ja";
const japanese = new Map<string, string>(Object.entries({ ...messages, ...content }));

export function translate(locale: Locale, text: string, values: Record<string, string | number> = {}) {
  const translated = locale === "ja" ? japanese.get(text) ?? text : text;
  return translated.replace(/\{(\w+)\}/g, (token, key: string) => Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : token);
}

export function localizePath(path: string, locale: Locale) {
  // Only public page links get a language prefix; storage, API and external URLs stay intact.
  if (!/^\/(?:ja(?:[/?#]|$)|dot(?:[/?#]|$)|notice(?:[/?#]|$)|guide(?:[/?#]|$)|inquiry(?:[/?#]|$)|introduce(?:[/?#]|$)|[?#]|$)/.test(path)) return path;
  const original = path.replace(/^\/ja(?=[/?#]|$)/, "") || "/";
  const pathname = `/${original.replace(/^\/+/, "")}`;
  return locale === "ja" ? `/ja${pathname === "/" ? "" : pathname}` : pathname;
}

export function translateContent(locale: Locale, text: string | null | undefined) {
  const source = text ?? "";
  if (locale === "ko") return { text: source, isOriginal: false };
  const translated = source.split("\n").map((line) => translate(locale, line)).join("\n");
  const result = japanese.get(source) ?? translated;
  return { text: result, isOriginal: /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(result) };
}
