import { expect, test } from './fixtures';

test.describe('App shell', () => {
  test('loads the home page', async ({ page }) => {
    await page.goto('/en');

    await expect(page).toHaveTitle('Calculon');
  });

  for (const theme of ['light', 'dark'] as const) {
    test.describe(`in the ${theme} theme`, () => {
      test.use({ colorScheme: theme });

      for (const path of ['/en', '/it', '/en/does-not-exist', '/it/does-not-exist']) {
        test(`has no WCAG 2.2 AA violations on ${path}`, async ({ page, makeAxeBuilder }) => {
          await page.goto(path);
          await page.waitForFunction(
            () => !document.querySelector('app-root')?.hasAttribute('ngh'),
          );
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

          const results = await makeAxeBuilder().analyze();

          expect(results.violations).toEqual([]);
        });
      }
    });
  }
});
