import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { I18n } from '../i18n/i18n';
import { TranslatePipe } from '../i18n/translate.pipe';
import { Catalog } from './catalog';

/**
 * The catalog as a disclosure navigation: one button per category that shows
 * or hides its calculator links. The category of the current page starts
 * expanded; later navigations expand their category without collapsing others.
 */
@Component({
  selector: 'app-catalog-nav',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <nav [attr.aria-labelledby]="headingId()">
      <h2
        [id]="headingId()"
        class="mb-2 text-sm font-semibold tracking-wide text-text-muted uppercase"
      >
        {{ 'catalog.label' | t }}
      </h2>
      @if (categories.length > 0) {
        <ul class="space-y-1">
          @for (category of categories; track category.id) {
            @let expanded = isExpanded(category.id);
            <li>
              <button
                type="button"
                class="flex min-h-6 w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left font-medium text-text hover:bg-surface-raised"
                [attr.aria-expanded]="expanded"
                [attr.aria-controls]="listId(category.id)"
                (click)="toggle(category.id)"
              >
                {{ category.labelKey | t }}
                <svg
                  aria-hidden="true"
                  focusable="false"
                  class="size-4 shrink-0 transition-transform motion-reduce:transition-none"
                  [class.rotate-90]="expanded"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M6 3l5 5-5 5" />
                </svg>
              </button>
              <ul [id]="listId(category.id)" [hidden]="!expanded" class="mt-1 space-y-1 pl-2">
                @for (calculator of category.calculators; track calculator.id) {
                  <li>
                    <a
                      class="block min-h-6 rounded-md border-l-4 border-transparent px-2 py-1.5 text-text hover:bg-surface-raised"
                      [routerLink]="['/', lang(), ...calculator.path.split('/')]"
                      routerLinkActive="border-accent! font-bold"
                      [routerLinkActiveOptions]="exactMatch"
                      ariaCurrentWhenActive="page"
                      >{{ calculator.labelKey | t }}</a
                    >
                  </li>
                }
              </ul>
            </li>
          }
        </ul>
      } @else {
        <p class="px-2 text-text-muted">{{ 'catalog.empty' | t }}</p>
      }
    </nav>
  `,
})
export class CatalogNav {
  /** Unique per instance on the page; prefixes the element ids. */
  readonly placement = input.required<string>();

  readonly #router = inject(Router);
  readonly #catalog = inject(Catalog);
  protected readonly lang = inject(I18n).lang;
  protected readonly categories = this.#catalog.categories;
  protected readonly exactMatch = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  } as const;

  /** Ids of the expanded categories. Seeded from the URL, which is the same on server and browser. */
  readonly #expanded = signal<ReadonlySet<string>>(this.#categoryIdsOf(this.#router.url));

  protected readonly headingId = computed(() => `${this.placement()}-catalog-heading`);

  constructor() {
    this.#router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => {
        const added = this.#categoryIdsOf(this.#router.url);
        if ([...added].some((id) => !this.#expanded().has(id))) {
          this.#expanded.update((expanded) => new Set([...expanded, ...added]));
        }
      });
  }

  protected isExpanded(categoryId: string): boolean {
    return this.#expanded().has(categoryId);
  }

  protected toggle(categoryId: string): void {
    this.#expanded.update((expanded) => {
      const next = new Set(expanded);
      if (!next.delete(categoryId)) {
        next.add(categoryId);
      }
      return next;
    });
  }

  protected listId(categoryId: string): string {
    return `${this.placement()}-catalog-${categoryId}`;
  }

  /** The id of the category of the calculator at `url`, as a set (empty when none). */
  #categoryIdsOf(url: string): ReadonlySet<string> {
    const segments = this.#router.parseUrl(url).root.children['primary']?.segments ?? [];
    const path = segments
      .slice(1)
      .map((segment) => segment.path)
      .join('/');
    const category = this.#catalog.findCategoryByPath(path);
    return new Set(category ? [category.id] : []);
  }
}
