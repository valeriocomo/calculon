import { afterNextRender, DestroyRef, inject, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * After every in-app navigation except the one that created the caller, moves
 * focus to the `h1` inside `main`, or to `main` itself when there is none.
 * Focus moves after the new page has rendered, so after the drawer has closed
 * and returned focus to its opener. Browser only: `afterNextRender` never runs
 * on the server. Call in an injection context.
 */
export function focusContentAfterNavigation(main: () => HTMLElement): void {
  const router = inject(Router);
  const injector = inject(Injector);
  // The navigation being activated when the caller is created is the first one.
  const firstNavigationId = router.currentNavigation()?.id ?? -1;

  router.events
    .pipe(
      filter((event) => event instanceof NavigationEnd && event.id > firstNavigationId),
      takeUntilDestroyed(inject(DestroyRef)),
    )
    .subscribe(() => {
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
