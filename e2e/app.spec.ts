import { expect, test } from './fixtures';

test.describe('App shell', () => {
  test('loads the home page', async ({ page }) => {
    await page.goto('/en');

    await expect(page).toHaveTitle('Calculon');
  });

  for (const path of ['/en', '/it', '/en/does-not-exist', '/it/does-not-exist']) {
    test(`has no WCAG 2.2 AA violations on ${path}`, async ({ page, makeAxeBuilder }) => {
      await page.goto(path);

      const results = await makeAxeBuilder().analyze();

      expect(results.violations).toEqual([]);
    });
  }
});
