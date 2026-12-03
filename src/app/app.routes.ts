import type { Routes } from '@angular/router';
import { CALCULATOR_ROUTES } from './catalog/content/routes';
import { langMatch, langResolver, prefixDefaultLang } from './i18n/lang.route';
import { Layout } from './layout/layout';

/** Route `title`s are translation keys, turned into document titles by `TranslatedTitleStrategy`. */
export const routes: Routes = [
  {
    path: ':lang',
    canMatch: [langMatch],
    resolve: { dictionary: langResolver },
    children: [
      {
        path: '',
        component: Layout,
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'home.title',
            loadComponent: () => import('./home/home').then((m) => m.Home),
          },
          ...CALCULATOR_ROUTES,
          {
            path: '**',
            title: 'notFound.title',
            loadComponent: () =>
              import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: prefixDefaultLang },
];
