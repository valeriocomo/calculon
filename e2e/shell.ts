import { expect, type Locator, type Page } from '@playwright/test';

/*
 * Helpers for the layout shell. The e2e build uses the fixture catalog:
 * Finance (Mortgage, Compound interest) and Health (Body mass index).
 */

export const DESKTOP = { width: 1280, height: 800 };
export const MOBILE = { width: 375, height: 740 };

/** Resolves once Angular has hydrated the page. */
export async function hydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => !document.querySelector('app-root')?.hasAttribute('ngh'));
}

/** The key that moves focus to the next control, links included (WebKit needs Option). */
export function tabKey(browserName: string): string {
  return browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
}

/** Presses Tab until the element of `locator` is focused. */
export async function tabTo(
  page: Page,
  browserName: string,
  locator: Locator,
  limit = 30,
): Promise<void> {
  for (let presses = 0; presses < limit; presses++) {
    await page.keyboard.press(tabKey(browserName));
    if (await locator.evaluate((el) => el === document.activeElement).catch(() => false)) {
      return;
    }
  }
  await expect(locator).toBeFocused();
}

export const menuButton = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: /^Menu$/ });

export const drawer = (page: Page) => page.getByRole('dialog');

/** Opens the drawer when the viewport is narrow enough to have one. */
export async function openDrawerIfPresent(page: Page): Promise<void> {
  if (await menuButton(page).isVisible()) {
    await menuButton(page).click();
    await expect(drawer(page)).toBeVisible();
  }
}
