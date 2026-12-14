import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { DESKTOP, hydrated, MOBILE, openDrawerIfPresent, tabTo } from './shell';

const catalogNav = (page: Page, name = 'Calculators') => page.getByRole('navigation', { name });

test.describe('Calculator catalog', () => {
  test.describe('on a wide viewport', () => {
    test.use({ viewport: DESKTOP });

    test('opens a calculator with the keyboard alone', async ({ page, browserName }) => {
      await page.goto('/en');
      await hydrated(page);
      const nav = catalogNav(page);
      const finance = nav.getByRole('button', { name: 'Finance' });
      await expect(finance).toHaveAttribute('aria-expanded', 'false');

      await tabTo(page, browserName, finance);
      await page.keyboard.press('Enter');
      await expect(finance).toHaveAttribute('aria-expanded', 'true');

      const mortgage = nav.getByRole('link', { name: 'Mortgage' });
      await tabTo(page, browserName, mortgage, 1);
      await page.keyboard.press('Enter');

      await expect(page).toHaveURL('/en/finance/mortgage');
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText(
        'Mortgage calculator',
      );
    });

    test('toggles a category with Space', async ({ page, browserName }) => {
      await page.goto('/en');
      await hydrated(page);
      const health = catalogNav(page).getByRole('button', { name: 'Health' });
      await tabTo(page, browserName, health);
      await page.keyboard.press('Space');
      await expect(health).toHaveAttribute('aria-expanded', 'true');
      await expect(catalogNav(page).getByRole('link', { name: 'Body mass index' })).toBeVisible();
      await page.keyboard.press('Space');
      await expect(health).toHaveAttribute('aria-expanded', 'false');
      await expect(catalogNav(page).getByRole('link', { name: 'Body mass index' })).toBeHidden();
    });

    test('expands and marks the current calculator on direct load', async ({ page }) => {
      await page.goto('/en/finance/mortgage');
      const nav = catalogNav(page);
      await expect(nav.getByRole('button', { name: 'Finance' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      await expect(nav.getByRole('button', { name: 'Health' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      const mortgage = nav.getByRole('link', { name: 'Mortgage' });
      const compound = nav.getByRole('link', { name: 'Compound interest' });
      await expect(mortgage).toHaveAttribute('aria-current', 'page');
      await expect(compound).not.toHaveAttribute('aria-current');
      // Not by color alone: bold text and a left bar.
      await expect(mortgage).toHaveCSS('font-weight', '700');
      await expect(compound).not.toHaveCSS('font-weight', '700');
      await expect(mortgage).toHaveCSS('border-left-width', '4px');
      expect(await mortgage.evaluate((a) => getComputedStyle(a).borderLeftColor)).not.toBe(
        await compound.evaluate((a) => getComputedStyle(a).borderLeftColor),
      );
    });

    test('shows Italian labels and links on /it', async ({ page }) => {
      await page.goto('/it/finance/mortgage');
      const nav = catalogNav(page, 'Calcolatori');
      await expect(nav.getByRole('button', { name: 'Finanza' })).toBeVisible();
      await expect(nav.getByRole('button', { name: 'Salute' })).toBeVisible();
      await expect(nav.getByRole('link', { name: 'Mutuo' })).toHaveAttribute(
        'href',
        '/it/finance/mortgage',
      );
      await expect(nav.getByRole('link', { name: 'Interesse composto' })).toHaveAttribute(
        'href',
        '/it/finance/compound-interest',
      );
      await expect(nav.getByText('Categoria vuota')).toHaveCount(0);
    });

    test('hydrates a calculator page without warnings or changes', async ({ page }) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'warning' || message.type() === 'error') {
          problems.push(message.text());
        }
      });
      await page.goto('/en/finance/mortgage');
      const textBefore = await page.locator('app-root').innerText();
      await hydrated(page);
      const nav = catalogNav(page);
      await expect(nav.getByRole('button', { name: 'Finance' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      await expect(nav.getByRole('link', { name: 'Mortgage' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(await page.locator('app-root').innerText()).toBe(textBefore);
      expect(problems).toEqual([]);
    });
  });

  for (const viewport of [DESKTOP, MOBILE]) {
    test.describe(`at ${viewport.width}px`, () => {
      test.use({ viewport });

      test('has no WCAG 2.2 AA violations with one category expanded and one collapsed', async ({
        page,
        makeAxeBuilder,
      }) => {
        await page.goto('/en/finance/mortgage');
        await hydrated(page);
        await openDrawerIfPresent(page);
        const nav = catalogNav(page);
        await expect(nav.getByRole('button', { name: 'Finance' })).toHaveAttribute(
          'aria-expanded',
          'true',
        );
        await expect(nav.getByRole('button', { name: 'Health' })).toHaveAttribute(
          'aria-expanded',
          'false',
        );

        const results = await makeAxeBuilder().analyze();

        expect(results.violations).toEqual([]);
      });
    });
  }
});
