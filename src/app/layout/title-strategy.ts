import { effect, inject, Service, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, type RouterStateSnapshot } from '@angular/router';
import { I18n } from '../i18n/i18n';
import type { TranslationKey } from '../i18n/keys';

export const APP_NAME = 'Calculon';

/**
 * Sets the document title to `<page title> - Calculon`, where the page title
 * is the route's `title` translation key in the current language. A page
 * titled like the app itself (the home page) gets just `Calculon`. The title
 * is re-applied when the language changes.
 */
@Service()
export class TranslatedTitleStrategy extends TitleStrategy {
  readonly #title = inject(Title);
  readonly #i18n = inject(I18n);
  readonly #key = signal<TranslationKey | undefined>(undefined);

  constructor() {
    super();
    effect(() => this.#apply());
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.#key.set(this.buildTitle(snapshot) as TranslationKey | undefined);
    // Immediately as well, so the title is right as soon as navigation ends.
    this.#apply();
  }

  #apply(): void {
    const key = this.#key();
    const page = key === undefined ? APP_NAME : this.#i18n.translate(key);
    this.#title.setTitle(page === APP_NAME ? APP_NAME : `${page} - ${APP_NAME}`);
  }
}
