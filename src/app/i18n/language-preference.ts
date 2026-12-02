import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, Service } from '@angular/core';
import type { Lang } from './languages';
import { LANG_COOKIE } from './negotiation';

const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60;

/** Remembers the user's explicit language choice in the `lang` cookie (browser only). */
@Service()
export class LanguagePreference {
  readonly #document = inject(DOCUMENT);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  save(lang: Lang): void {
    if (!this.#isBrowser) {
      return;
    }
    const secure = this.#document.location.protocol === 'https:' ? '; Secure' : '';
    this.#document.cookie = `${LANG_COOKIE}=${lang}; Path=/; Max-Age=${ONE_YEAR_IN_SECONDS}; SameSite=Lax${secure}`;
  }
}
