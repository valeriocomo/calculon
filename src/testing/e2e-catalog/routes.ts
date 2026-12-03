import type { Routes } from '@angular/router';

const page = () => import('./fixture-calculator-page').then((m) => m.FixtureCalculatorPage);

/** E2E fixture: replaces `src/app/catalog/content/routes.ts` in the `e2e` build. */
export const CALCULATOR_ROUTES: Routes = [
  { path: 'finance/mortgage', title: 'catalogEntries.finance.mortgage', loadComponent: page },
  {
    path: 'finance/compound-interest',
    title: 'catalogEntries.finance.compoundInterest',
    loadComponent: page,
  },
  { path: 'health/body-mass-index', title: 'catalogEntries.health.bmi', loadComponent: page },
];
