import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, type UrlTree } from '@angular/router';
import { filter, map } from 'rxjs';
import type { Lang } from './languages';

/** Signal of the router URL, updated after each completed navigation. */
export function injectCurrentUrl() {
  const router = inject(Router);
  return toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => router.url),
    ),
    { initialValue: router.url },
  );
}

/** `url` with its first path segment (the language) replaced by `lang`; query and fragment kept. */
export function urlInLanguage(router: Router, url: string, lang: Lang): UrlTree {
  const tree = router.parseUrl(url);
  const [, ...rest] = tree.root.children['primary']?.segments.map((segment) => segment.path) ?? [];
  return router.createUrlTree(['/', lang, ...rest], {
    queryParams: tree.queryParams,
    fragment: tree.fragment ?? undefined,
  });
}
