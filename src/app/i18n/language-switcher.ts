import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { injectCurrentUrl, urlInLanguage } from './current-url';
import { I18n } from './i18n';
import { LanguagePreference } from './language-preference';
import { SUPPORTED_LANGS, type Lang } from './languages';
import { TranslatePipe } from './translate.pipe';

/** Each language named in itself: never translated. */
const LANGUAGE_NAMES: Readonly<Record<Lang, string>> = { en: 'English', it: 'Italiano' };

/** Links to the current page in every supported language. */
@Component({
  selector: 'app-language-switcher',
  imports: [RouterLink, TranslatePipe],
  template: `
    <nav [attr.aria-label]="'languageSwitcher.label' | t">
      <ul>
        @for (link of links(); track link.lang) {
          <li>
            <a
              [routerLink]="link.target"
              [attr.lang]="link.lang"
              [attr.hreflang]="link.lang"
              [attr.aria-current]="link.current ? 'true' : null"
              (click)="preference.save(link.lang)"
              >{{ link.name }}</a
            >
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: inline-block;
      min-width: 24px;
      min-height: 24px;
      padding: 0.25rem 0.5rem;
    }
    a[aria-current='true'] {
      font-weight: bold;
    }
  `,
})
export class LanguageSwitcher {
  readonly #router = inject(Router);
  readonly #lang = inject(I18n).lang;
  readonly #url = injectCurrentUrl();
  protected readonly preference = inject(LanguagePreference);

  protected readonly links = computed(() =>
    SUPPORTED_LANGS.map((lang) => ({
      lang,
      name: LANGUAGE_NAMES[lang],
      current: lang === this.#lang(),
      target: urlInLanguage(this.#router, this.#url(), lang),
    })),
  );
}
