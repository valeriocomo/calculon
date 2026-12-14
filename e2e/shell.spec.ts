import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { DESKTOP, drawer, hydrated, menuButton, MOBILE, tabKey, tabTo } from './shell';

const heading = (page: Page) => page.getByRole('main').getByRole('heading', { level: 1 });
const catalogNav = (page: Page) => page.getByRole('navigation', { name: 'Calculators' });
const themeGroup = (page: Page) => page.getByRole('group', { name: 'Theme' });

test.describe('Layout shell', () => {
  test('has exactly one banner, main and contentinfo, with the welcome heading in main', async ({
    page,
  }) => {
    await page.goto('/en');
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(heading(page)).toHaveText('Calculon');
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole('main').getByText('Calculators for everyday decisions, in plain language.'),
    ).toBeVisible();
  });

  test('shows the copyright and a link to the source repository in the footer', async ({
    page,
  }) => {
    await page.goto('/en');
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('© 2026 Calculon - All my circuits');
    await expect(footer.getByRole('link', { name: 'Source code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/valeriocomo/calculon',
    );
  });

  test('skip link is the first tab stop and moves focus to main', async ({ page, browserName }) => {
    await page.goto('/en/does-not-exist');
    await hydrated(page);
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await page.keyboard.press(tabKey(browserName));
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    expect((await skip.boundingBox())?.width).toBeGreaterThan(20);

    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Go to the home page' }),
    ).toBeFocused();
  });

  test('does not move focus on first load', async ({ page, browserName }) => {
    await page.goto('/en');
    await hydrated(page);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await page.keyboard.press(tabKey(browserName));
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  });

  test('wordmark is named Calculon and links to the home page of the language', async ({
    page,
  }) => {
    await page.goto('/it/does-not-exist');
    await hydrated(page);
    await page.getByRole('banner').getByRole('link', { name: 'Calculon', exact: true }).click();
    await expect(page).toHaveURL('/it');
  });

  test('sets translated document titles', async ({ page, request }) => {
    await page.goto('/en');
    await expect(page).toHaveTitle('Calculon');
    await page.goto('/en/finance/mortgage');
    await expect(page).toHaveTitle('Mortgage calculator - Calculon');
    await page.goto('/it/finance/mortgage');
    await expect(page).toHaveTitle('Calcolatore mutuo - Calculon');
    await page.goto('/it/does-not-exist');
    await expect(page).toHaveTitle('Pagina non trovata - Calculon');

    // Already right in the server-rendered HTML.
    expect(await (await request.get('/it/finance/mortgage')).text()).toContain(
      '<title>Calcolatore mutuo - Calculon</title>',
    );
  });

  test('updates the title when switching language', async ({ page }) => {
    await page.goto('/en/finance/mortgage');
    await hydrated(page);
    await page.getByRole('link', { name: 'Italiano' }).click();
    await expect(page).toHaveURL('/it/finance/mortgage');
    await expect(page).toHaveTitle('Calcolatore mutuo - Calculon');
  });

  test.describe('at 1280px', () => {
    test.use({ viewport: DESKTOP });

    test('shows the catalog sidebar and the theme toggle, and no menu button', async ({ page }) => {
      await page.goto('/en');
      await expect(catalogNav(page)).toBeVisible();
      await expect(page.getByRole('complementary').getByRole('navigation')).toBeVisible();
      await expect(page.getByRole('banner').getByRole('group', { name: 'Theme' })).toBeVisible();
      await expect(menuButton(page)).toBeHidden();
      const nav = await catalogNav(page).boundingBox();
      const main = await page.getByRole('main').boundingBox();
      expect(nav!.x + nav!.width).toBeLessThanOrEqual(main!.x);
    });

    test('keeps header and footer and moves focus to the new h1 after navigation', async ({
      page,
    }) => {
      await page.goto('/en');
      await hydrated(page);
      await page.evaluate(() => {
        document.querySelector('header')!.dataset['marker'] = 'kept';
        document.querySelector('footer')!.dataset['marker'] = 'kept';
      });

      await catalogNav(page).getByRole('button', { name: 'Finance' }).click();
      await catalogNav(page).getByRole('link', { name: 'Mortgage' }).click();

      await expect(page).toHaveURL('/en/finance/mortgage');
      await expect(heading(page)).toHaveText('Mortgage calculator');
      await expect(heading(page)).toBeFocused();
      await expect(page.locator('header')).toHaveAttribute('data-marker', 'kept');
      await expect(page.locator('footer')).toHaveAttribute('data-marker', 'kept');
    });
  });

  test.describe('at 375px', () => {
    test.use({ viewport: MOBILE });

    test('hides catalog and theme toggle behind a closed menu', async ({ page }) => {
      await page.goto('/en');
      await expect(menuButton(page)).toBeVisible();
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(catalogNav(page)).toBeHidden();
      await expect(themeGroup(page)).toBeHidden();
      await expect(drawer(page)).toBeHidden();
    });

    test('opens the drawer with focus inside and keeps focus there', async ({
      page,
      browserName,
    }) => {
      await page.goto('/en');
      await hydrated(page);
      await menuButton(page).click();

      const dialog = drawer(page);
      await expect(dialog).toBeVisible();
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(dialog.getByRole('button', { name: 'Close menu' })).toBeVisible();
      await expect(dialog.getByRole('navigation', { name: 'Calculators' })).toBeVisible();
      await expect(dialog.getByRole('group', { name: 'Theme' })).toBeVisible();
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);

      for (let presses = 0; presses < 12; presses++) {
        await page.keyboard.press(tabKey(browserName));
        const outside = await dialog.evaluate((d) => {
          const active = document.activeElement;
          // Leaving to the browser UI blurs to <body>; anything else must be in the dialog.
          return active !== null && active !== document.body && !d.contains(active);
        });
        expect(outside).toBe(false);
      }
    });

    test('closes with Escape and returns focus to the menu button', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await menuButton(page).click();
      await expect(drawer(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawer(page)).toBeHidden();
      await expect(menuButton(page)).toBeFocused();
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    });

    test('closes with the close button and returns focus to the menu button', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await menuButton(page).click();
      await drawer(page).getByRole('button', { name: 'Close menu' }).click();
      await expect(drawer(page)).toBeHidden();
      await expect(menuButton(page)).toBeFocused();
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    });

    test('closes when following a link and focuses the new h1', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await menuButton(page).click();
      const nav = drawer(page).getByRole('navigation', { name: 'Calculators' });
      await nav.getByRole('button', { name: 'Finance' }).click();
      await nav.getByRole('link', { name: 'Mortgage' }).click();

      await expect(page).toHaveURL('/en/finance/mortgage');
      await expect(drawer(page)).toBeHidden();
      await expect(heading(page)).toHaveText('Mortgage calculator');
      await expect(heading(page)).toBeFocused();
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    });

    test('shows the shell in Italian on /it', async ({ page, browserName }) => {
      await page.goto('/it');
      await hydrated(page);
      await page.keyboard.press(tabKey(browserName));
      await expect(page.getByRole('link', { name: 'Vai al contenuto' })).toBeFocused();
      await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toBeVisible();
      await expect(page.getByRole('contentinfo')).toContainText(
        '© 2026 Calculon - Tutti i miei circuiti',
      );
      await expect(
        page.getByRole('contentinfo').getByRole('link', { name: 'Codice sorgente su GitHub' }),
      ).toBeVisible();
      // The next tab stop after the skip link; Enter opens the drawer.
      await page.keyboard.press(tabKey(browserName));
      await expect(menuButton(page)).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(drawer(page).getByRole('button', { name: 'Chiudi menu' })).toBeFocused();
      await expect(drawer(page).getByRole('navigation', { name: 'Calcolatori' })).toBeVisible();
    });
  });

  test.describe('at 320px', () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test('has no horizontal scrolling, with the drawer closed and open', async ({ page }) => {
      const scrolls = () =>
        page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      await page.goto('/en');
      await hydrated(page);
      await expect(
        page.getByRole('banner').getByRole('navigation', { name: 'Language' }),
      ).toBeVisible();
      expect(await scrolls()).toBe(false);

      await menuButton(page).click();
      await expect(drawer(page)).toBeVisible();
      expect(await scrolls()).toBe(false);
      const box = await drawer(page).boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    });
  });
});
