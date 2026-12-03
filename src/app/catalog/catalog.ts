import { inject, InjectionToken, Service } from '@angular/core';
import type { CatalogCategory } from './catalog.model';
import { CATALOG_ENTRIES } from './content/entries';

/** The catalog data. Tests replace it to render a populated catalog. */
export const CATALOG = new InjectionToken<readonly CatalogCategory[]>('CATALOG', {
  factory: () => CATALOG_ENTRIES,
});

/** Read access to the calculator catalog. */
@Service()
export class Catalog {
  /** Categories that contain at least one calculator, in catalog order. */
  readonly categories: readonly CatalogCategory[] = inject(CATALOG).filter(
    (category) => category.calculators.length > 0,
  );

  /** The category of the calculator at `path` (relative to the language prefix), if any. */
  findCategoryByPath(path: string): CatalogCategory | undefined {
    return this.categories.find((category) =>
      category.calculators.some((calculator) => calculator.path === path),
    );
  }
}
