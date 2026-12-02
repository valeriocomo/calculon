import { inject, Pipe, type PipeTransform } from '@angular/core';
import { I18n } from './i18n';
import type { TranslationKey, TranslationParams } from './keys';
import type { Lang } from './languages';

/**
 * Translates a dictionary key in the template: `{{ 'notFound.title' | t }}`,
 * `{{ 'calculators.count' | t: { count: n } }}`.
 *
 * Impure, because a pure pipe is memoized on its arguments and would ignore a
 * language change. It caches the last result, so a check costs only a few
 * comparisons unless the key, the parameters or the language changed.
 */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  readonly #i18n = inject(I18n);
  #last?: { key: TranslationKey; params?: TranslationParams; lang: Lang; text: string };

  transform(key: TranslationKey, params?: TranslationParams): string {
    const lang = this.#i18n.lang();
    const last = this.#last;
    if (last && last.key === key && last.params === params && last.lang === lang) {
      return last.text;
    }
    const text = this.#i18n.translate(key, params);
    this.#last = { key, params, lang, text };
    return text;
  }
}
