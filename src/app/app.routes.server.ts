import { RenderMode, type ServerRoute } from '@angular/ssr';
import { SUPPORTED_LANGS } from './i18n/languages';

export const serverRoutes: ServerRoute[] = [
  {
    path: ':lang',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => SUPPORTED_LANGS.map((lang) => ({ lang })),
  },
  // Not-found pages: rendered per request so that they get status 404.
  { path: ':lang/**', renderMode: RenderMode.Server },
  { path: '**', renderMode: RenderMode.Server },
];
