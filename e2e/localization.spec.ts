import { expect, test } from './fixtures';

const ITALIAN = { 'Accept-Language': 'it-IT,it;q=0.9,en;q=0.8' };
const GERMAN = { 'Accept-Language': 'de-DE,de;q=0.9' };

const EN_INTRO = 'Calculators for everyday decisions, in plain language.';
const IT_INTRO = 'Calcolatori per le decisioni di tutti i giorni, in parole semplici.';

test.describe('Language negotiation', () => {
  test.describe('with an Italian browser', () => {
    // Chromium derives Accept-Language from the locale and ignores the header for navigations.
    test.use({ locale: 'it-IT', extraHTTPHeaders: ITALIAN });

    test('redirects / to /it', async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL('/it');
      await expect(page.getByText(IT_INTRO)).toBeVisible();
    });

    test('keeps path and query when the prefix is missing', async ({ page, request }) => {
      const response = await request.get('/some/path?x=1', { maxRedirects: 0 });
      expect(response.status()).toBe(302);
      expect(response.headers()['location']).toBe('/it/some/path?x=1');

      await page.goto('/some/path?x=1');
      await expect(page).toHaveURL('/it/some/path?x=1');
    });

    test('serves /en in English despite the browser and a saved Italian choice', async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([{ name: 'lang', value: 'it', url: baseURL }]);
      const response = await page.goto('/en');
      expect(response?.status()).toBe(200);
      await expect(page).toHaveURL('/en');
      await expect(page.getByText(EN_INTRO)).toBeVisible();
    });

    test('remembers the choice made with the switcher', async ({ page }) => {
      await page.goto('/it');
      await page.getByRole('link', { name: 'English' }).click();
      await expect(page).toHaveURL('/en');

      await page.goto('/');
      await expect(page).toHaveURL('/en');
      await expect(page.getByText(EN_INTRO)).toBeVisible();
    });
  });

  test.describe('with a German browser', () => {
    test.use({ locale: 'de-DE', extraHTTPHeaders: GERMAN });

    test('redirects / to /en', async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL('/en');
      await expect(page.getByText(EN_INTRO)).toBeVisible();
    });
  });

  test('redirects / to /en without Accept-Language', async ({ playwright, baseURL }) => {
    // A browser always sends Accept-Language, so use a bare HTTP client.
    const request = await playwright.request.newContext({ baseURL });
    const response = await request.get('/', { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers()['location']).toBe('/en');
    expect(response.headers()['cache-control']).toBe('private, no-store');
    await request.dispose();
  });

  test('does not guess an unsupported language code', async ({ page, playwright, baseURL }) => {
    const request = await playwright.request.newContext({ baseURL });
    const response = await request.get('/fr/some/path', { maxRedirects: 0 });
    expect(response.headers()['location']).toBe('/en/fr/some/path');
    await request.dispose();

    await page.goto('/fr/some/path');
    await expect(page).toHaveURL('/en/fr/some/path');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  });

  test('lower-cases an upper-case prefix', async ({ page, request }) => {
    const response = await request.get('/IT/some/path', { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers()['location']).toBe('/it/some/path');

    await page.goto('/IT/some/path');
    await expect(page).toHaveURL('/it/some/path');
  });
});
