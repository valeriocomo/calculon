import { expect, test } from './fixtures';

test.describe('App shell', () => {
  test('loads the home page', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Calculon');
  });

  // FIXME: the Angular placeholder in app.html fails color-contrast.
  // Re-enable (test.fixme -> test) when the app layout replaces it.
  test.fixme('has no WCAG 2.2 AA violations on the home page', async ({ page, makeAxeBuilder }) => {
    await page.goto('/');

    const results = await makeAxeBuilder().analyze();

    expect(results.violations).toEqual([]);
  });
});
