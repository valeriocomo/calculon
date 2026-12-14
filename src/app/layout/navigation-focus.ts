import { afterNextRender, DestroyRef, inject, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * After every in-app navigation except the one that created the caller, moves
 * focus to the `h1` inside `main`, or to `main` itself when there is none.
 * A navigation that keeps the same path (only the query string or the fragment
 * changes, e.g. a calculator mirroring its inputs) leaves focus where it is.
 * Focus moves after the new page has rendered, so after the drawer has closed
 * and returned focus to its opener. Browser only: `afterNextRender` never runs
 * on the server. Call in an injection context.
 */
export function focusContentAfterNavigation(main: () => HTMLElement): void {
  const router = inject(Router);
  const injector = inject(Injector);
  // The navigation being activated when the caller is created is the first one.
  const firstNavigationId = router.currentNavigation()?.id ?? -1;
  let previousPath = firstNavigationId === -1 ? pathOf(router.url) : undefined;

  router.events
    .pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(inject(DestroyRef)),
    )
    .subscribe((event) => {
      const path = pathOf(event.urlAfterRedirects);
      const samePath = path === previousPath;
      previousPath = path;
      if (event.id <= firstNavigationId || samePath) {
        return;
      }
      afterNextRender(
        () => {
          const target = main().querySelector<HTMLElement>('h1') ?? main();
          if (!target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1');
          }
          target.focus();
        },
        { injector },
      );
    });
}

/** `url` without its query string and fragment. */
function pathOf(url: string): string {
  return url.split(/[?#]/, 1)[0];
}
