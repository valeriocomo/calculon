import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { DESKTOP, hydrated, MOBILE, openDrawerIfPresent, tabKey, tabTo } from './shell';

/*
 * The mortgage calculator. In the e2e build the fixture route `finance/mortgage`
 * loads the real page.
 */

const PATH = '/finance/mortgage';
const QUERY = 'amount=100000&rate=3&payments=240&frequency=monthly';
const SHARED = `/en${PATH}?${QUERY}`;

const TEXTS = {
  en: {
    amount: 'Loan amount',
    rate: 'Annual interest rate (TAN)',
    payments: 'Number of payments',
    frequency: 'Payment frequency',
    monthly: 'Monthly',
    semiannual: 'Semiannual',
    show: 'Show amortization schedule',
    dialog: 'Amortization schedule',
    reset: 'Reset',
  },
  it: {
    amount: 'Importo',
    rate: "Tasso d'interesse annuo (TAN)",
    payments: 'Numero di rate',
    frequency: 'Periodicità',
    monthly: 'Mensile',
    semiannual: 'Semestrale',
    show: 'Mostra il piano di ammortamento',
    dialog: 'Piano di ammortamento',
    reset: 'Ricomincia',
  },
} as const;

type Lang = keyof typeof TEXTS;

function calculator(page: Page, lang: Lang = 'en') {
  const t = TEXTS[lang];
  const main = page.getByRole('main');
  return {
    main,
    amount: main.getByRole('textbox', { name: t.amount }),
    rate: main.getByRole('textbox', { name: t.rate }),
    payments: main.getByRole('textbox', { name: t.payments }),
    frequency: main.getByRole('group', { name: t.frequency }),
    monthly: main.getByRole('radio', { name: t.monthly }),
    semiannual: main.getByRole('radio', { name: t.semiannual }),
    show: main.getByRole('button', { name: t.show }),
    reset: main.getByRole('button', { name: t.reset }),
    dialog: page.getByRole('dialog', { name: t.dialog }),
    result: (name: 'payment' | 'totalInterest' | 'totalRepaid') =>
      main.locator(`[data-result="${name}"]`),
  };
}

/** Text with non-breaking spaces made plain, for Italian amounts like `554,60 €`. */
async function plainText(locator: Locator): Promise<string> {
  return ((await locator.textContent()) ?? '').replace(/ /g, ' ').trim();
}

async function openCalculator(page: Page, url = `/en${PATH}`): Promise<void> {
  await page.goto(url);
  await hydrated(page);
}

test.describe('Mortgage calculator', () => {
  test('opens from the catalog', async ({ page }) => {
    await page.goto('/en');
    await hydrated(page);
    await openDrawerIfPresent(page);
    const nav = page.getByRole('navigation', { name: 'Calculators' }).filter({ visible: true });
    await nav.getByRole('button', { name: 'Finance' }).click();
    await nav.getByRole('link', { name: 'Mortgage' }).click();

    await expect(page).toHaveURL(`/en${PATH}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mortgage calculator');
    await expect(page).toHaveTitle('Mortgage calculator - Calculon');
  });

  test('is in Italian on /it', async ({ page }) => {
    await openCalculator(page, `/it${PATH}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calcolatore mutuo');
    await expect(page).toHaveTitle('Calcolatore mutuo - Calculon');
    const c = calculator(page, 'it');
    await expect(c.amount).toBeVisible();
    await expect(c.rate).toBeVisible();
    await expect(c.payments).toBeVisible();
    await expect(c.frequency).toBeVisible();
    await expect(c.monthly).toBeChecked();
    await expect(c.semiannual).not.toBeChecked();
  });

  test('starts empty, monthly, without errors or results', async ({ page }) => {
    await openCalculator(page);
    const c = calculator(page);
    for (const field of [c.amount, c.rate, c.payments]) {
      await expect(field).toHaveValue('');
      await expect(field).not.toHaveAttribute('aria-invalid');
    }
    await expect(c.monthly).toBeChecked();
    await expect(c.main.locator('[id$="-error"]')).toHaveCount(0);
    await expect(c.main.locator('[data-result]')).toHaveCount(0);
    await expect(c.show).toHaveCount(0);
  });

  test('computes live from English numbers', async ({ page }) => {
    await openCalculator(page);
    const c = calculator(page);
    await c.amount.fill('100,000');
    await c.rate.fill('3');
    await c.payments.fill('240');
    await expect(c.result('payment')).toHaveText('€554.60');
    await expect(c.result('totalInterest')).toHaveText('€33,103.24');
    await expect(c.result('totalRepaid')).toHaveText('€133,103.24');
    await expect(c.show).toBeVisible();

    await c.semiannual.check();
    await c.payments.fill('40');
    await expect(c.result('payment')).toHaveText('€3,342.71');

    await c.rate.fill('');
    await expect(c.main.locator('[data-result]')).toHaveCount(0);
    await expect(c.show).toHaveCount(0);
  });

  test('computes live from Italian numbers', async ({ page }) => {
    await openCalculator(page, `/it${PATH}`);
    const c = calculator(page, 'it');
    await c.amount.fill('100.000');
    await c.rate.fill('3');
    await c.payments.fill('240');
    await expect(c.result('payment')).toHaveText(/554,60/);
    expect(await plainText(c.result('payment'))).toBe('554,60 €');
    expect(await plainText(c.result('totalRepaid'))).toBe('133.103,24 €');
  });

  test('shows validation errors after leaving a field, and revalidates on frequency', async ({
    page,
  }) => {
    await openCalculator(page);
    const c = calculator(page);
    await c.amount.fill('5');
    await expect(c.main.locator('#mortgage-amount-error')).toHaveCount(0);
    await c.amount.blur();
    await expect(c.amount).toHaveAttribute('aria-invalid', 'true');
    await expect(c.amount).toHaveAccessibleDescription(/The amount must be at least 1,000 EUR\./);

    await c.amount.fill('100,000');
    await expect(c.amount).not.toHaveAttribute('aria-invalid');
    await c.rate.fill('3');
    await c.payments.fill('240');
    await c.payments.blur();
    await expect(c.result('payment')).toBeVisible();

    await c.semiannual.check();
    await expect(c.payments).toHaveAccessibleDescription(/There can be at most 80 payments\./);
    await expect(c.payments).toHaveAccessibleDescription(/from 1 to 80/);
    await expect(c.main.locator('[data-result]')).toHaveCount(0);
  });

  test('mirrors the form in the URL without adding history entries', async ({ page }) => {
    await page.goto('/it');
    await hydrated(page);
    await openCalculator(page, `/it${PATH}`);
    const c = calculator(page, 'it');
    await c.amount.fill('100.000');
    await c.rate.fill('3,5');
    await c.payments.fill('240');
    await expect(page).toHaveURL(
      `/it${PATH}?amount=100000&rate=3.5&payments=240&frequency=monthly`,
    );

    await page.goBack();
    await expect(page).toHaveURL('/it');
  });

  test('restores the form and the results from a shared link', async ({ page }) => {
    await openCalculator(page, SHARED);
    const c = calculator(page);
    await expect(c.amount).toHaveValue('100,000');
    await expect(c.rate).toHaveValue('3');
    await expect(c.payments).toHaveValue('240');
    await expect(c.monthly).toBeChecked();
    await expect(c.result('payment')).toHaveText('€554.60');
  });

  test('shows the errors of invalid values in the URL', async ({ page }) => {
    await openCalculator(page, `/en${PATH}?amount=abc&rate=45&payments=240&frequency=weekly`);
    const c = calculator(page);
    await expect(c.amount).toHaveValue('abc');
    await expect(c.amount).toHaveAccessibleDescription(/Enter a number, for example 150,000\.50\./);
    await expect(c.rate).toHaveAccessibleDescription(/The rate must be at most 30 %\./);
    await expect(c.frequency).toHaveAccessibleDescription('Choose monthly or semiannual.');
    await expect(c.monthly).toBeChecked();
    await expect(c.main.locator('[data-result]')).toHaveCount(0);
  });

  test('keeps and reformats the inputs when switching language', async ({ page }) => {
    await openCalculator(page, SHARED);
    await page.getByRole('link', { name: 'Italiano' }).click();
    await expect(page).toHaveURL(`/it${PATH}?${QUERY}`);
    const c = calculator(page, 'it');
    await expect(c.amount).toHaveValue('100.000');
    await expect(c.rate).toHaveValue('3');
    await expect(c.payments).toHaveValue('240');
    expect(await plainText(c.result('payment'))).toBe('554,60 €');
  });

  test('resets the form, the results and the URL', async ({ page }) => {
    await openCalculator(page, SHARED);
    const c = calculator(page);
    await expect(c.result('payment')).toHaveText('€554.60');
    await c.reset.click();

    for (const field of [c.amount, c.rate, c.payments]) {
      await expect(field).toHaveValue('');
    }
    await expect(c.monthly).toBeChecked();
    await expect(c.main.locator('[id$="-error"]')).toHaveCount(0);
    await expect(c.main.locator('[data-result]')).toHaveCount(0);
    await expect(page).toHaveURL(`/en${PATH}`);
    await expect(c.amount).toBeFocused();
  });

  test('keeps focus and caret while typing updates the URL', async ({ page }) => {
    await openCalculator(page);
    const c = calculator(page);
    await c.amount.click();
    await page.keyboard.type('100000', { delay: 50 });
    await expect(page).toHaveURL(/amount=100000/);
    await expect(c.amount).toBeFocused();
    expect(await c.amount.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(6);

    // Typing in the middle keeps the caret where it was.
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type('5');
    await expect(page).toHaveURL(/amount=1500000/);
    await expect(c.amount).toBeFocused();
    await expect(c.amount).toHaveValue('1500000');
    expect(await c.amount.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(2);
  });

  test('opens the schedule with Enter, keeps focus inside, and closes with Escape', async ({
    page,
    browserName,
  }) => {
    await openCalculator(page, SHARED);
    const c = calculator(page);
    await expect(c.show).toBeVisible();
    await tabTo(page, browserName, c.show);
    await page.keyboard.press('Enter');

    await expect(c.dialog).toBeVisible();
    expect(await c.dialog.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
    const rows = c.dialog.locator('tbody tr');
    await expect(rows).toHaveCount(240);
    await expect(rows.first().locator('th, td')).toHaveText([
      '1',
      '€554.60',
      '€304.60',
      '€250.00',
      '€99,695.40',
    ]);
    await expect(rows.last().locator('th, td')).toHaveText([
      '240',
      '€553.84',
      '€552.46',
      '€1.38',
      '€0.00',
    ]);

    for (let presses = 0; presses < 6; presses++) {
      await page.keyboard.press(tabKey(browserName));
      const outside = await c.dialog.evaluate((dialog) => {
        const active = document.activeElement;
        // Leaving to the browser UI blurs to <body>; anything else must be in the dialog.
        return active !== null && active !== document.body && !dialog.contains(active);
      });
      expect(outside, `focus outside after ${presses + 1} Tab presses`).toBe(false);
    }

    await page.keyboard.press('Escape');
    await expect(c.dialog).toBeHidden();
    await expect(c.show).toBeFocused();
    await expect(page.locator('table')).toHaveCount(0);
  });

  test('computes a semiannual schedule with the keyboard alone', async ({ page, browserName }) => {
    await openCalculator(page);
    const c = calculator(page);
    await tabTo(page, browserName, c.amount);
    await page.keyboard.type('100000');
    await page.keyboard.press('Tab');
    await expect(c.rate).toBeFocused();
    await page.keyboard.type('3');
    await page.keyboard.press('Tab');
    await expect(c.payments).toBeFocused();
    await page.keyboard.type('40');
    await page.keyboard.press('Tab');
    await expect(c.monthly).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(c.semiannual).toBeChecked();
    await expect(c.semiannual).toBeFocused();

    await tabTo(page, browserName, c.show, 5);
    await page.keyboard.press('Enter');
    await expect(c.dialog).toBeVisible();
    await expect(c.dialog.locator('tbody tr')).toHaveCount(40);
    await expect(c.dialog.locator('tbody tr').first().locator('td').first()).toHaveText(
      '€3,342.71',
    );
  });

  test.describe('at 320px', () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test('has no page horizontal scroll; the table scrolls inside the dialog', async ({ page }) => {
      await openCalculator(page, SHARED);
      const c = calculator(page);
      await expect(c.show).toBeVisible();
      const overflow = () =>
        page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(await overflow()).toBeLessThanOrEqual(0);
      for (const control of [
        c.amount,
        c.rate,
        c.payments,
        c.monthly,
        c.semiannual,
        c.reset,
        c.show,
      ]) {
        await expectWithinWidth(control, 320);
      }

      await c.show.click();
      await expect(c.dialog).toBeVisible();
      expect(await overflow()).toBeLessThanOrEqual(0);
      const region = c.dialog.getByRole('region');
      const scroll = await region.evaluate((element) => {
        const wider = element.scrollWidth > element.clientWidth;
        element.scrollLeft = 100;
        return { wider, scrolled: element.scrollLeft > 0 };
      });
      expect(scroll).toEqual({ wider: true, scrolled: true });
      await expect(c.dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
      await expect(c.dialog).toBeInViewport({ ratio: 1 });
    });
  });

  test.describe('server rendering', () => {
    test('renders the filled form without results, then computes after hydration', async ({
      page,
      request,
    }) => {
      const html = await (await request.get(SHARED)).text();
      expect(html).toMatch(/<input[^>]*id="mortgage-amount"[^>]*value="100,000"/);
      expect(html).toMatch(/<input[^>]*id="mortgage-rate"[^>]*value="3"/);
      expect(html).toMatch(/<input[^>]*id="mortgage-payments"[^>]*value="240"/);
      expect(html).toMatch(/<input[^>]*value="monthly"[^>]*checked/);
      expect(html).not.toContain('data-result');
      expect(html).not.toContain('554.60');
      expect(html).toMatch(/aria-live="polite"/);

      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'warning' || message.type() === 'error') {
          problems.push(message.text());
        }
      });
      await openCalculator(page, SHARED);
      await expect(calculator(page).result('payment')).toHaveText('€554.60');
      expect(problems).toEqual([]);
    });
  });

  test.describe('accessibility', () => {
    for (const lang of ['en', 'it'] as const) {
      for (const colorScheme of ['light', 'dark'] as const) {
        for (const viewport of [MOBILE, DESKTOP]) {
          test(`has no WCAG 2.2 AA violations in ${lang}, ${colorScheme}, at ${viewport.width}px`, async ({
            page,
            makeAxeBuilder,
          }) => {
            await page.setViewportSize(viewport);
            await page.emulateMedia({ colorScheme });
            const c = calculator(page, lang);
            const check = async (state: string) => {
              const results = await makeAxeBuilder().analyze();
              expect(results.violations, state).toEqual([]);
            };

            await openCalculator(page, `/${lang}${PATH}`);
            await check('empty');

            await c.amount.fill('5');
            await c.rate.fill('x');
            await c.payments.fill('481');
            await c.payments.blur();
            await c.amount.focus();
            await c.amount.blur();
            await c.rate.focus();
            await c.rate.blur();
            await expect(c.main.locator('[id$="-error"]')).toHaveCount(3);
            await check('errors');

            await page.goto(`/${lang}${PATH}?${QUERY}`);
            await hydrated(page);
            await expect(c.result('payment')).toBeVisible();
            await check('results');

            await c.show.click();
            await expect(c.dialog).toBeVisible();
            await check('dialog');
          });
        }
      }
    }

    test('shows a visible focus indicator on every control', async ({ page, browserName }) => {
      await openCalculator(page, SHARED);
      const c = calculator(page);
      await tabTo(page, browserName, c.amount);
      await expectFocusOutline(c.amount);
      for (const control of [c.rate, c.payments, c.monthly, c.reset, c.show]) {
        await tabTo(page, browserName, control, 3);
        await expectFocusOutline(control);
      }
      await page.keyboard.press('Enter');
      await expect(c.dialog).toBeVisible();
      // Opening focuses the first control in the dialog.
      const close = c.dialog.getByRole('button', { name: 'Close' });
      await expect(close).toBeFocused();
      await expectFocusOutline(close);
      await tabTo(page, browserName, c.dialog.getByRole('region'), 3);
      await expectFocusOutline(c.dialog.getByRole('region'));
    });
  });
});

async function expectFocusOutline(control: Locator): Promise<void> {
  const outline = await control.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThanOrEqual(2);
}

/** The element of `locator` lies fully within the first `width` pixels, horizontally. */
async function expectWithinWidth(locator: Locator, width: number): Promise<void> {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(width);
}
