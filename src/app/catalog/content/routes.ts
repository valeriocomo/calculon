import type { Routes } from '@angular/router';

/**
 * Lazy child routes of the calculator pages, relative to the language prefix,
 * with a translation key as `title`.
 *
 * E2E builds replace this file with fixtures (see `angular.json`).
 */
export const CALCULATOR_ROUTES: Routes = [
  {
    path: 'finance/mortgage',
    title: 'mortgage.title',
    loadComponent: () =>
      import('../../calculators/finance/mortgage/mortgage-page').then((m) => m.MortgagePage),
  },
];
