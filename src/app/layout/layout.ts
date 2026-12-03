import { Component, viewChild, type ElementRef } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CatalogNav } from '../catalog/catalog-nav';
import { LanguageSwitcher } from '../i18n/language-switcher';
import { TranslatePipe } from '../i18n/translate.pipe';
import { ThemeToggle } from '../theme/theme-toggle';
import { Drawer } from './drawer';
import { focusContentAfterNavigation } from './navigation-focus';
import { Wordmark } from './wordmark';

/** Public repository of the project, linked from the footer. */
export const SOURCE_REPOSITORY_URL = 'https://github.com/valeriocomo/calculon';

/**
 * The shell every localized page renders inside: skip link, header, catalog
 * (sidebar from `lg`, drawer below), `main` with the page, and footer.
 */
@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    CatalogNav,
    Drawer,
    LanguageSwitcher,
    ThemeToggle,
    TranslatePipe,
    Wordmark,
  ],
  template: `
    <a
      href="#main"
      class="sr-only rounded-md bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      (click)="skipToContent($event)"
      >{{ 'shell.skipLink' | t }}</a
    >
    <div class="flex min-h-dvh flex-col">
      <header class="border-b border-border">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <app-drawer />
          <app-wordmark />
          <div class="ml-auto flex flex-wrap items-center gap-x-6 gap-y-2">
            <app-language-switcher />
            <app-theme-toggle class="hidden lg:block" name="theme-header" />
          </div>
        </div>
      </header>
      <div class="flex flex-1">
        <aside
          class="hidden w-64 shrink-0 border-r border-border p-4 lg:sticky lg:top-0 lg:block lg:max-h-dvh lg:overflow-y-auto"
        >
          <app-catalog-nav placement="sidebar" />
        </aside>
        <main #main id="main" tabindex="-1" class="min-w-0 flex-1 px-4 py-8 lg:px-8">
          <router-outlet />
        </main>
      </div>
      <footer class="border-t border-border px-4 py-4 text-sm text-text-muted">
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p>{{ 'footer.copyright' | t }}</p>
          <p>
            <a class="text-accent underline hover:text-accent-hover" [href]="sourceUrl">{{
              'footer.source' | t
            }}</a>
          </p>
        </div>
      </footer>
    </div>
  `,
})
export class Layout {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  protected readonly sourceUrl = SOURCE_REPOSITORY_URL;

  constructor() {
    focusContentAfterNavigation(() => this.main().nativeElement);
  }

  /** Moves focus to `main`: following `#main` alone doesn't reliably move focus (and `<base>` breaks it). */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    const main = this.main().nativeElement;
    main.focus();
    main.scrollIntoView();
  }
}
