import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { DESKTOP, hydrated, menuButton, MOBILE, tabKey, drawer } from './shell';

/** Whether the focused element, or the label wrapping it, draws a visible outline. */
function focusIsVisible(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const visibleOutline = (element: Element | null) => {
      if (!element) {
        return false;
      }
      const style = getComputedStyle(element);
      return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
    };
    const active = document.activeElement;
    return visibleOutline(active) || visibleOutline(active?.closest('label') ?? null);
  });
}

/** Tabs through the page (or the open drawer) and returns the focusables lacking a visible indicator. */
async function focusablesWithoutIndicator(page: Page, browserName: string): Promise<string[]> {
  const missing: string[] = [];
  const seen = new Set<string>();
  for (let presses = 0; presses < 40; presses++) {
    await page.keyboard.press(tabKey(browserName));
    const id = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active || active === document.body) {
        return null;
      }
      const name = (active.getAttribute('aria-label') ?? active.textContent ?? '').trim();
      return `${active.tagName.toLowerCase()}[${name.slice(0, 40)}]@${[...document.querySelectorAll('*')].indexOf(active)}`;
    });
    if (id === null) {
      continue;
    }
    if (seen.has(id)) {
      break;
    }
    seen.add(id);
    if (!(await focusIsVisible(page))) {
      missing.push(id);
    }
  }
  expect(seen.size).toBeGreaterThan(3);
  // Leave nothing focused: a focused skip link covers the header.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  return missing;
}

test.describe('App shell accessibility', () => {
  for (const scheme of ['light', 'dark'] as const) {
    for (const viewport of [MOBILE, DESKTOP]) {
      test.describe(`${scheme} scheme at ${viewport.width}px`, () => {
        test.use({ colorScheme: scheme, viewport });

        for (const path of ['/en', '/it', '/en/does-not-exist', '/it/does-not-exist']) {
          test(`has no WCAG 2.2 AA violations on ${path}`, async ({ page, makeAxeBuilder }) => {
            await page.goto(path);
            await hydrated(page);
            await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);

            const results = await makeAxeBuilder().analyze();

            expect(results.violations).toEqual([]);
          });
        }

        if (viewport === MOBILE) {
          for (const path of ['/en', '/it', '/en/does-not-exist']) {
            test(`has no WCAG 2.2 AA violations on ${path} with the drawer open`, async ({
              page,
              makeAxeBuilder,
            }) => {
              await page.goto(path);
              await hydrated(page);
              await menuButton(page).click();
              await expect(drawer(page)).toBeVisible();

              const results = await makeAxeBuilder().analyze();

              expect(results.violations).toEqual([]);
            });
          }
        }

        test('shows a visible focus indicator on every focusable shell element', async ({
          page,
          browserName,
        }) => {
          await page.goto('/en/does-not-exist');
          await hydrated(page);
          expect(await focusablesWithoutIndicator(page, browserName)).toEqual([]);

          if (viewport === MOBILE) {
            await menuButton(page).click();
            await expect(drawer(page)).toBeVisible();
            // Expand a category so its links are reachable too.
            await drawer(page).getByRole('button', { name: 'Finance' }).click();
            expect(await focusablesWithoutIndicator(page, browserName)).toEqual([]);
          }
        });
      });
    }
  }
});
