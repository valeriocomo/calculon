import { Component } from '@angular/core';
import { LanguageSwitcher } from '../../i18n/language-switcher';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { ThemeToggle } from '../../theme/theme-toggle';

/** Minimal page at each language root, until the layout shell provides the home page. */
@Component({
  selector: 'app-root-page',
  imports: [LanguageSwitcher, TranslatePipe, ThemeToggle],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4 p-4">
      <app-language-switcher />
      <app-theme-toggle />
    </div>
    <main>
      <h1>{{ 'root.title' | t }}</h1>
      <p>{{ 'root.intro' | t }}</p>
    </main>
  `,
})
export class RootPage {}
