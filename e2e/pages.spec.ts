import { expect, test } from './fixtures';

test.describe('Localized pages', () => {
  test('/it is delivered in Italian without JavaScript', async ({ request }) => {
    const response = await request.get('/it');
    expect(response.status()).toBe(200);
    const html = await response.text();

    expect(html).toMatch(/<html[^>]* lang="it"/);
    expect(html).toContain('Calcolatori per le decisioni di tutti i giorni, in parole semplici.');
    expect(html).not.toMatch(/\b(root|notFound|languageSwitcher|theme|calculators)\.[a-zA-Z]+/);
    expect(html).toMatch(/<link rel="alternate" hreflang="en"[^>]* href="\/en"/);
    expect(html).toMatch(/<link rel="alternate" hreflang="it"[^>]* href="\/it"/);
    expect(html).toMatch(/<link rel="alternate" hreflang="x-default"[^>]* href="\/en"/);
  });

  test('/it hydrates without warnings or text changes', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning' || message.type() === 'error') {
        problems.push(message.text());
      }
    });

    await page.goto('/it');
    const textBefore = await page.locator('app-root').innerText();
    await page.waitForFunction(
      () =>
        // Hydration is done once Angular has removed the hydration markers.
        !document.querySelector('app-root')?.hasAttribute('ngh'),
    );

    expect(await page.locator('app-root').innerText()).toBe(textBefore);
    expect(problems).toEqual([]);
  });

  test('switches from /en to /it with the keyboard, without a full reload', async ({
    page,
    browserName,
  }) => {
    await page.goto('/en');
    await page.waitForFunction(() => !document.querySelector('app-root')?.hasAttribute('ngh'));
    await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1));

    const italiano = page.getByRole('link', { name: 'Italiano' });
    // WebKit's default keyboard focus skips links unless Option is held.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    for (
      let presses = 0;
      presses < 10 && !(await italiano.evaluate((a) => a === document.activeElement));
      presses++
    ) {
      await page.keyboard.press(tab);
    }
    await expect(italiano).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL('/it');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calculon');
    await expect(
      page.getByText('Calcolatori per le decisioni di tutti i giorni, in parole semplici.'),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    await expect(italiano).toHaveAttribute('aria-current', 'true');
    expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
  });
});

test.describe('Not-found page', () => {
  for (const { lang, title, link } of [
    { lang: 'en', title: 'Page not found', link: 'Go to the home page' },
    { lang: 'it', title: 'Pagina non trovata', link: 'Vai alla pagina iniziale' },
  ]) {
    test(`answers /${lang}/does-not-exist with 404 and a way home`, async ({ page }) => {
      const response = await page.goto(`/${lang}/does-not-exist`);
      expect(response?.status()).toBe(404);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);

      await page.getByRole('link', { name: link }).click();
      await expect(page).toHaveURL(`/${lang}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calculon');
    });
  }
});
