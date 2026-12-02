import { Component, inject, RESPONSE_INIT } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../i18n/i18n';
import { LanguageSwitcher } from '../../i18n/language-switcher';
import { TranslatePipe } from '../../i18n/translate.pipe';

/** Shown, with HTTP status 404, for any URL under a language that matches no page. */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, LanguageSwitcher, TranslatePipe],
  template: `
    <app-language-switcher />
    <main>
      <h1>{{ 'notFound.title' | t }}</h1>
      <p>{{ 'notFound.message' | t }}</p>
      <p>
        <a [routerLink]="['/', lang()]">{{ 'notFound.homeLink' | t }}</a>
      </p>
    </main>
  `,
})
export class NotFoundPage {
  protected readonly lang = inject(I18n).lang;

  constructor() {
    // Null in the browser; set on the server so the response has status 404.
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 404;
    }
  }
}
