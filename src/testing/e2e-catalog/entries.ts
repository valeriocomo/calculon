import type { CatalogCategory } from '../../app/catalog/catalog.model';

/** E2E fixture: replaces `src/app/catalog/content/entries.ts` in the `e2e` build. */
export const CATALOG_ENTRIES: readonly CatalogCategory[] = [
  {
    id: 'finance',
    labelKey: 'catalogEntries.finance.label',
    calculators: [
      { id: 'mortgage', labelKey: 'catalogEntries.finance.mortgage', path: 'finance/mortgage' },
      {
        id: 'compound-interest',
        labelKey: 'catalogEntries.finance.compoundInterest',
        path: 'finance/compound-interest',
      },
    ],
  },
  {
    id: 'health',
    labelKey: 'catalogEntries.health.label',
    calculators: [
      {
        id: 'body-mass-index',
        labelKey: 'catalogEntries.health.bmi',
        path: 'health/body-mass-index',
      },
    ],
  },
  // Not shown: a category without calculators.
  { id: 'empty', labelKey: 'catalogEntries.empty.label', calculators: [] },
];
