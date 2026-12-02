import type { Routes } from '@angular/router';
import { langMatch, langResolver, prefixDefaultLang } from './i18n/lang.route';

export const routes: Routes = [
  {
    path: ':lang',
    canMatch: [langMatch],
    resolve: { dictionary: langResolver },
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/root/root-page').then((m) => m.RootPage),
      },
      {
        path: '**',
        loadComponent: () => import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
  { path: '**', redirectTo: prefixDefaultLang },
];
