import type { Browser, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDrawerIfPresent, tabTo } from './shell';

const html = (page: Page) => page.locator('html');

/** Resolves once Angular has hydrated and ThemeService has taken over. */
async function hydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => !document.querySelector('app-root')?.hasAttribute('ngh'));
}

/** Computed background color of the dark `surface` token in this browser's serialization. */
async function darkSurface(browser: Browser): Promise<string> {
  // Explicit: browser.newPage inherits the test's context options.
  const page = await browser.newPage({ colorScheme: 'dark', javaScriptEnabled: true });
  await page.goto('/en');
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  const color = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.close();
  return color;
}

test.describe('Theme preference', () => {
  test.describe('with a dark operating system', () => {
    test.use({ colorScheme: 'dark' });

    test('defaults to the dark theme with System selected', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');
      await openDrawerIfPresent(page);
      await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
      await expect(html(page)).toHaveCSS('color-scheme', 'dark');
    });

    test('Light overrides the operating system', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await openDrawerIfPresent(page);
      await page.getByText('Light', { exact: true }).filter({ visible: true }).click();
      await expect(html(page)).toHaveAttribute('data-theme', 'light');
      await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();
      await expect(html(page)).toHaveCSS('color-scheme', 'light');
    });
  });

  test.describe('with a light operating system', () => {
    test.use({ colorScheme: 'light' });

    test('remembers Dark across reloads and languages', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await openDrawerIfPresent(page);
      await page.getByText('Dark', { exact: true }).filter({ visible: true }).click();
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');

      await page.reload();
      await hydrated(page);
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');
      await openDrawerIfPresent(page);
      await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();

      await page.goto('/it');
      await hydrated(page);
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');
      await openDrawerIfPresent(page);
      await expect(page.getByRole('radio', { name: 'Scuro' })).toBeChecked();
    });

    test('follows operating-system changes live in System', async ({ page }) => {
      await page.goto('/en');
      await hydrated(page);
      await expect(html(page)).toHaveAttribute('data-theme', 'light');

      await page.emulateMedia({ colorScheme: 'dark' });
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');

      await page.emulateMedia({ colorScheme: 'light' });
      await expect(html(page)).toHaveAttribute('data-theme', 'light');
    });

    test('is operable with the keyboard', async ({ page, browserName }) => {
      await page.goto('/en');
      await hydrated(page);
      await openDrawerIfPresent(page);
      const system = page.getByRole('radio', { name: 'System' });
      await tabTo(page, browserName, system);

      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();
      await expect(page.getByRole('radio', { name: 'Light' })).toBeFocused();
      await expect(html(page)).toHaveAttribute('data-theme', 'light');
      await expect(html(page)).toHaveAttribute('data-theme-pref', 'light');
    });
  });

  test('shows the toggle in Italian on /it', async ({ page }) => {
    await page.goto('/it');
    await hydrated(page);
    await openDrawerIfPresent(page);
    const group = page.getByRole('group', { name: 'Tema' });
    await expect(group).toBeVisible();
    await expect(group.getByRole('radio')).toHaveCount(3);
    for (const name of ['Sistema', 'Chiaro', 'Scuro']) {
      await expect(group.getByRole('radio', { name })).toHaveCount(1);
    }
  });
});

test.describe('Theme edge cases', () => {
  test.describe('saved Dark on a light operating system', () => {
    test.use({ colorScheme: 'light' });

    test('paints the dark background before Angular boots', async ({ page, browser }) => {
      const expected = await darkSurface(browser);
      // Angular can't boot at all: only the inline script and the CSS can paint the theme.
      await page.route(/\.m?js(\?|$)/, (route) => route.abort());
      await page.addInitScript(() => {
        localStorage.setItem('theme', 'dark');
        document.addEventListener('DOMContentLoaded', () => {
          (window as unknown as { backgroundAtLoad?: string }).backgroundAtLoad = getComputedStyle(
            document.body,
          ).backgroundColor;
        });
      });

      await page.goto('/en');

      const background = await page.evaluate(
        () => (window as unknown as { backgroundAtLoad?: string }).backgroundAtLoad,
      );
      expect(background).toBe(expected);
      await expect(html(page)).toHaveAttribute('data-theme-pref', 'dark');
    });
  });

  test.describe('without JavaScript on a dark operating system', () => {
    test.use({ javaScriptEnabled: false, colorScheme: 'dark' });

    test('uses the dark theme', async ({ page, browser }) => {
      const expected = await darkSurface(browser);
      await page.goto('/en');
      await expect(html(page)).not.toHaveAttribute('data-theme');
      await expect(html(page)).toHaveCSS('color-scheme', 'dark');
      await expect(page.locator('body')).toHaveCSS('background-color', expected);
    });
  });

  test.describe('with storage blocked', () => {
    test.use({ colorScheme: 'light' });

    test('switches theme without errors and forgets it on reload', async ({ page }) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') {
          problems.push(message.text());
        }
      });
      page.on('pageerror', (error) => problems.push(error.message));
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new DOMException('Storage is blocked', 'SecurityError');
          },
        });
      });

      await page.goto('/en');
      await hydrated(page);
      await openDrawerIfPresent(page);
      await page.getByText('Dark', { exact: true }).filter({ visible: true }).click();
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');
      await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();

      await page.reload();
      await hydrated(page);
      await expect(html(page)).toHaveAttribute('data-theme', 'light');
      await openDrawerIfPresent(page);
      await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
      expect(problems).toEqual([]);
    });
  });
});
