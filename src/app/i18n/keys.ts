import type { Dictionary, en } from './dictionaries/en';

/** A text with one form per plural category (Intl.PluralRules). */
export interface PluralText {
  readonly one: string;
  readonly other: string;
}

/** A dictionary leaf: plain text or plural forms. */
export type Translation = string | PluralText;

/**
 * Same keys as `T`, with every string leaf widened to `string` and every
 * plural leaf to `PluralText`, so other languages can hold their own texts.
 */
export type DictionaryShape<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends PluralText
      ? PluralText
      : DictionaryShape<T[K]>;
};

type LeafPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Translation
    ? `${Prefix}${K}`
    : LeafPaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Dotted path of every text in the dictionaries, e.g. `notFound.title`. */
export type TranslationKey = LeafPaths<typeof en>;

/** Named values inserted into `{name}` placeholders. `count` selects plurals. */
export type TranslationParams = Readonly<Record<string, string | number>>;

export type { Dictionary };
