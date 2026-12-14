import type { CatalogCategory } from '../catalog.model';

/**
 * The calculators shown in the catalog, by category. Each one also needs a lazy
 * child route in `./routes.ts` and its texts in `./texts.ts`.
 *
 * E2E builds replace this file with fixtures (see `angular.json`).
 */
export const CATALOG_ENTRIES: readonly CatalogCategory[] = [
  {
    id: 'finance',
    labelKey: 'catalogEntries.finance.label',
    calculators: [
      { id: 'mortgage', labelKey: 'catalogEntries.finance.mortgage', path: 'finance/mortgage' },
    ],
  },
];
