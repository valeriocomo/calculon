/** Languages the UI is available in, in display order. */
export const SUPPORTED_LANGS = ['en', 'it'] as const;

export type Lang = (typeof SUPPORTED_LANGS)[number];

/** Default language, also the fallback for missing translations. */
export const DEFAULT_LANG = 'en' satisfies Lang;

/** True only for a supported language code in lower case (`en`, `it`). */
export function isSupportedLang(value: unknown): value is Lang {
  return typeof value === 'string' && (SUPPORTED_LANGS as readonly string[]).includes(value);
}
