import type { Lang } from '../../i18n/languages';

/** Result of parsing a number typed by the user. */
export type ParsedNumber =
  | {
      readonly ok: true;
      readonly value: number;
      /** Digits after the decimal separator. */
      readonly decimals: number;
      /** The number as typed, with `.` as decimal separator and no grouping: `250000.50`. */
      readonly canonical: string;
    }
  | { readonly ok: false };

/** Decimal and grouping separators of each language. */
const SEPARATORS: Readonly<Record<Lang, { decimal: string; group: string }>> = {
  en: { decimal: '.', group: ',' },
  it: { decimal: ',', group: '.' },
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Optional `-`, an integer part either without grouping or grouped by three
 * from the right, then an optional decimal part.
 */
const PATTERNS: Readonly<Record<Lang, RegExp>> = Object.fromEntries(
  Object.entries(SEPARATORS).map(([lang, { decimal, group }]) => [
    lang,
    new RegExp(`^(-?)(\\d+|\\d{1,3}(?:${escape(group)}\\d{3})+)(?:${escape(decimal)}(\\d+))?$`),
  ]),
) as Record<Lang, RegExp>;

/**
 * Reads a number written in the format of `lang`: `250,000.5` in English,
 * `250.000,5` in Italian. Surrounding spaces are ignored; grouping is optional
 * but must be in groups of three. Anything else, empty text included, fails.
 * Decimal places are counted from the text, not from the float value.
 */
export function parseLocaleNumber(text: string, lang: Lang): ParsedNumber {
  const match = PATTERNS[lang].exec(text.trim());
  if (!match) {
    return { ok: false };
  }
  const [, sign, integer, fraction = ''] = match;
  const digits = integer.replaceAll(SEPARATORS[lang].group, '');
  const canonical = `${sign}${digits}${fraction ? `.${fraction}` : ''}`;
  return { ok: true, value: Number(canonical), decimals: fraction.length, canonical };
}

/** `value` as an amount in EUR with 2 decimals: `€554.60`, `554,60 €` (non-breaking space). */
export function formatEur(value: number, lang: Lang): string {
  return eurFormat(lang).format(value);
}

/**
 * `value` in the format of `lang`, with grouping and exactly `decimals`
 * decimal places (no rounding beyond them when they match the value).
 */
export function formatDecimal(value: number, lang: Lang, decimals = 0): string {
  return new Intl.NumberFormat(lang, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

const eurFormats = new Map<Lang, Intl.NumberFormat>();

function eurFormat(lang: Lang): Intl.NumberFormat {
  let format = eurFormats.get(lang);
  if (!format) {
    format = new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' });
    eurFormats.set(lang, format);
  }
  return format;
}
