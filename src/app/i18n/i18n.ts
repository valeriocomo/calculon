import {
  computed,
  InjectionToken,
  isDevMode,
  Service,
  signal,
  type Signal,
  inject,
} from '@angular/core';
import { en } from './dictionaries/en';
import type {
  Dictionary,
  PluralText,
  Translation,
  TranslationKey,
  TranslationParams,
} from './keys';
import { DEFAULT_LANG, type Lang } from './languages';

/** Loads the dictionary of each non-default language on demand. */
export const DICTIONARY_LOADERS = new InjectionToken<
  Readonly<Record<Exclude<Lang, typeof DEFAULT_LANG>, () => Promise<Dictionary>>>
>('DICTIONARY_LOADERS', {
  factory: () => ({
    it: () => import('./dictionaries/it').then((m) => m.it),
  }),
});

/** Current page language and translation of dictionary keys. */
@Service()
export class I18n {
  readonly #loaders = inject(DICTIONARY_LOADERS);
  readonly #lang = signal<Lang>(DEFAULT_LANG);
  readonly #dictionaries = signal<Partial<Record<Lang, Dictionary>>>({ [DEFAULT_LANG]: en });
  readonly #pending = new Map<Lang, Promise<Dictionary>>();

  /** Language of the current page. */
  readonly lang = this.#lang.asReadonly();

  /** Loads the dictionary of `lang` if needed, then makes it the current language. */
  async use(lang: Lang): Promise<void> {
    if (lang !== DEFAULT_LANG && !this.#dictionaries()[lang]) {
      const dictionary = await this.#load(lang);
      this.#dictionaries.update((loaded) => ({ ...loaded, [lang]: dictionary }));
    }
    this.#lang.set(lang);
  }

  /**
   * Text of `key` in the current language, with `{name}` placeholders replaced
   * by `params` as plain text. Plural texts are chosen by `params.count`.
   */
  translate(key: TranslationKey, params?: TranslationParams): string {
    const lang = this.#lang();
    const dictionaries = this.#dictionaries();
    const translation = lookup(dictionaries[lang], key) ?? lookup(dictionaries[DEFAULT_LANG], key);
    if (translation === undefined) {
      if (isDevMode()) {
        console.warn(`[i18n] Missing translation for "${key}" (${lang})`);
      }
      return key;
    }
    const text =
      typeof translation === 'string' ? translation : selectPlural(translation, lang, params);
    return interpolate(text, params);
  }

  /** Signal of the translated text that follows language changes. */
  translations(key: TranslationKey, params?: TranslationParams): Signal<string> {
    return computed(() => this.translate(key, params));
  }

  #load(lang: Exclude<Lang, typeof DEFAULT_LANG>): Promise<Dictionary> {
    const cached = this.#pending.get(lang);
    if (cached) {
      return cached;
    }
    const pending = this.#loaders[lang]();
    // Forget a failed load so that a later navigation can retry it.
    pending.catch(() => this.#pending.delete(lang));
    this.#pending.set(lang, pending);
    return pending;
  }
}

function lookup(dictionary: Dictionary | undefined, key: string): Translation | undefined {
  let node: unknown = dictionary;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null || !Object.hasOwn(node, part)) {
      return undefined;
    }
    node = (node as Record<string, unknown>)[part];
  }
  return isTranslation(node) ? node : undefined;
}

function isTranslation(node: unknown): node is Translation {
  return (
    typeof node === 'string' ||
    (typeof node === 'object' &&
      node !== null &&
      typeof (node as Partial<PluralText>).one === 'string' &&
      typeof (node as Partial<PluralText>).other === 'string')
  );
}

function selectPlural(text: PluralText, lang: Lang, params?: TranslationParams): string {
  const count = Number(params?.['count']);
  if (!Number.isFinite(count)) {
    return text.other;
  }
  const category = new Intl.PluralRules(lang).select(count);
  return category === 'one' ? text.one : text.other;
}

function interpolate(text: string, params?: TranslationParams): string {
  if (!params) {
    return text;
  }
  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder,
  );
}
