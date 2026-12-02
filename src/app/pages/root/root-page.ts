import { Component } from '@angular/core';
import { LanguageSwitcher } from '../../i18n/language-switcher';
import { TranslatePipe } from '../../i18n/translate.pipe';

/** Minimal page at each language root, until the layout shell provides the home page. */
@Component({
  selector: 'app-root-page',
  imports: [LanguageSwitcher, TranslatePipe],
  template: `
    <app-language-switcher />
    <main>
      <h1>{{ 'root.title' | t }}</h1>
      <p>{{ 'root.intro' | t }}</p>
    </main>
  `,
})
export class RootPage {}
