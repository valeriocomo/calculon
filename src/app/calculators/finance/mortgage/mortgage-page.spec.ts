import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { installDialogStub } from '../../../../testing/dialog-polyfill';
import { routes } from '../../../app.routes';
import { it as itDictionary } from '../../../i18n/dictionaries/it';
import { DICTIONARY_LOADERS } from '../../../i18n/i18n';
import { EMPTY_MORTGAGE_FORM } from './mortgage-form';
import { MortgagePage } from './mortgage-page';

/*
 * Uses the app routes with the e2e fixture catalog, whose `finance/mortgage`
 * route is the real page (the `test` target builds with the `e2e` configuration).
 */
describe('MortgagePage', () => {
  let restoreDialog: () => void;

  beforeEach(() => {
    restoreDialog = installDialogStub();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
  });
  afterEach(() => {
    restoreDialog();
    document.body.innerHTML = '';
  });

  async function open(url = '/en/finance/mortgage') {
    const harness = await RouterTestingHarness.create(url);
    document.body.appendChild(harness.fixture.nativeElement);
    await harness.fixture.whenStable();
    const element = harness.fixture.nativeElement as HTMLElement;
    const page = element.querySelector<HTMLElement>('app-mortgage-page')!;
    const input = (id: string) => page.querySelector<HTMLInputElement>(`#mortgage-${id}`)!;
    const radio = (value: string) =>
      page.querySelector<HTMLInputElement>(`input[type="radio"][value="${value}"]`)!;
    const stable = () => harness.fixture.whenStable();

    async function type(id: string, text: string) {
      const field = input(id);
      field.focus();
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await stable();
    }
    async function leave(id: string) {
      const field = input(id);
      field.dispatchEvent(new Event('blur'));
      field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await stable();
    }
    const errorOf = (id: string) =>
      page.querySelector(`#mortgage-${id}-error`)?.textContent?.trim();
    const description = (id: string) =>
      (input(id).getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((ref) => page.querySelector(`#${ref}`)?.textContent?.trim())
        .join(' ');
    const labelOf = (id: string) =>
      page.querySelector(`label[for="mortgage-${id}"]`)?.textContent?.trim();

    return { harness, page, input, radio, type, leave, errorOf, description, labelOf, stable };
  }

  describe('form', () => {
    it('renders the English labels, hints and frequency options', async () => {
      const { page, input, labelOf, description, radio } = await open();
      expect(page.querySelector('h1')?.textContent).toBe('Mortgage calculator');
      expect(labelOf('amount')).toBe('Loan amount');
      expect(labelOf('rate')).toBe('Annual interest rate (TAN)');
      expect(labelOf('payments')).toBe('Number of payments');
      expect(page.querySelector('fieldset legend')?.textContent?.trim()).toBe('Payment frequency');
      expect(radio('monthly').closest('label')?.textContent?.trim()).toBe('Monthly');
      expect(radio('semiannual').closest('label')?.textContent?.trim()).toBe('Semiannual');

      expect(input('amount').type).toBe('text');
      expect(input('amount').getAttribute('inputmode')).toBe('decimal');
      expect(input('rate').getAttribute('inputmode')).toBe('decimal');
      expect(input('payments').getAttribute('inputmode')).toBe('numeric');
      expect(description('amount')).toBe('In EUR, from 1,000 to 10,000,000.');
      expect(description('payments')).toBe('A whole number from 1 to 480.');
    });

    it('renders the Italian labels', async () => {
      const { page, labelOf, radio } = await open('/it/finance/mortgage');
      expect(page.querySelector('h1')?.textContent).toBe('Calcolatore mutuo');
      expect(labelOf('amount')).toBe('Importo');
      expect(labelOf('rate')).toBe("Tasso d'interesse annuo (TAN)");
      expect(labelOf('payments')).toBe('Numero di rate');
      expect(page.querySelector('fieldset legend')?.textContent?.trim()).toBe('Periodicità');
      expect(radio('monthly').closest('label')?.textContent?.trim()).toBe('Mensile');
      expect(radio('semiannual').closest('label')?.textContent?.trim()).toBe('Semestrale');
    });

    it('starts empty, monthly and without errors', async () => {
      const { page, input, radio } = await open();
      for (const id of ['amount', 'rate', 'payments']) {
        expect(input(id).value).toBe('');
        expect(input(id).hasAttribute('aria-invalid')).toBe(false);
      }
      expect(radio('monthly').checked).toBe(true);
      expect(radio('semiannual').checked).toBe(false);
      expect(page.querySelector('[id$="-error"]')).toBeNull();
    });

    it('updates the payments hint with the frequency', async () => {
      const { radio, description, stable } = await open();
      radio('semiannual').click();
      await stable();
      expect(description('payments')).toBe('A whole number from 1 to 80.');
      radio('monthly').click();
      await stable();
      expect(description('payments')).toBe('A whole number from 1 to 480.');
    });

    it('shows no error while typing for the first time', async () => {
      const { type, input, errorOf } = await open();
      await type('amount', '5');
      expect(errorOf('amount')).toBeUndefined();
      expect(input('amount').hasAttribute('aria-invalid')).toBe(false);
    });

    it('shows the minimum error after leaving the field, in the description', async () => {
      const { type, leave, input, errorOf, description } = await open();
      await type('amount', '5');
      await leave('amount');
      expect(errorOf('amount')).toBe('The amount must be at least 1,000 EUR.');
      expect(input('amount').getAttribute('aria-invalid')).toBe('true');
      expect(description('amount')).toContain('The amount must be at least 1,000 EUR.');

      await type('amount', '5000');
      expect(errorOf('amount')).toBeUndefined();
      expect(input('amount').hasAttribute('aria-invalid')).toBe(false);
    });

    it('shows the required error after leaving an empty field', async () => {
      const { input, leave, errorOf } = await open();
      input('amount').focus();
      await leave('amount');
      expect(errorOf('amount')).toBe('Enter a value.');
      expect(input('amount').getAttribute('aria-invalid')).toBe('true');
    });

    it('shows the Italian malformed-number error with an Italian example', async () => {
      const { type, leave, errorOf } = await open('/it/finance/mortgage');
      await type('rate', '3.5');
      await leave('rate');
      expect(errorOf('rate')).toBe('Inserisci un numero, ad esempio 3,5.');
    });

    it('revalidates the payments when the frequency changes', async () => {
      const { type, leave, radio, errorOf, stable } = await open();
      await type('payments', '240');
      await leave('payments');
      expect(errorOf('payments')).toBeUndefined();
      radio('semiannual').click();
      await stable();
      expect(errorOf('payments')).toBe('There can be at most 80 payments.');
    });
  });
  describe('results', () => {
    const NBSP = '\u00a0';

    async function fill(page: Awaited<ReturnType<typeof open>>, values: Record<string, string>) {
      for (const [id, text] of Object.entries(values)) {
        await page.type(id, text);
      }
    }
    const resultOf = (page: HTMLElement, name: string) =>
      page.querySelector(`[data-result="${name}"]`)?.textContent?.trim();
    const scheduleButton = (page: HTMLElement) =>
      [...page.querySelectorAll('button')].find((b) => /schedule|piano/i.test(b.textContent ?? ''));

    it('shows nothing until every input is valid', async () => {
      const opened = await open();
      await fill(opened, { amount: '100,000', rate: '3' });
      expect(opened.page.querySelector('[data-result]')).toBeNull();
      expect(scheduleButton(opened.page)).toBeUndefined();
    });

    it('shows the payment, the total interest and the total repaid in English', async () => {
      const opened = await open();
      await fill(opened, { amount: '100,000', rate: '3', payments: '240' });
      expect(resultOf(opened.page, 'payment')).toBe('€554.60');
      expect(resultOf(opened.page, 'totalInterest')).toBe('€33,103.24');
      expect(resultOf(opened.page, 'totalRepaid')).toBe('€133,103.24');
      expect(scheduleButton(opened.page)?.textContent?.trim()).toBe('Show amortization schedule');
      expect(opened.page.querySelector('h2')?.textContent?.trim()).toBe('Results');
    });

    it('formats the results in Italian', async () => {
      const opened = await open('/it/finance/mortgage');
      await fill(opened, { amount: '100.000', rate: '3', payments: '240' });
      expect(resultOf(opened.page, 'totalRepaid')).toBe(`133.103,24${NBSP}€`);
      expect(scheduleButton(opened.page)?.textContent?.trim()).toBe(
        'Mostra il piano di ammortamento',
      );
    });

    it('updates live when the frequency and the payments change', async () => {
      const opened = await open();
      await fill(opened, { amount: '100,000', rate: '3', payments: '240' });
      opened.radio('semiannual').click();
      await opened.stable();
      // 240 semiannual payments are out of range: no results meanwhile.
      expect(opened.page.querySelector('[data-result]')).toBeNull();
      await opened.type('payments', '40');
      expect(resultOf(opened.page, 'payment')).toBe('€3,342.71');
    });

    it('removes the results and the button when a field is cleared', async () => {
      const opened = await open();
      await fill(opened, { amount: '100,000', rate: '3', payments: '240' });
      expect(resultOf(opened.page, 'payment')).toBe('€554.60');
      await opened.type('rate', '');
      expect(opened.page.querySelector('[data-result]')).toBeNull();
      expect(scheduleButton(opened.page)).toBeUndefined();
    });
  });
  describe('announcement', () => {
    afterEach(() => vi.useRealTimers());

    /** Types without waiting for stability, which would wait on the faked timers. */
    function typeNow(page: HTMLElement, id: string, text: string) {
      const field = page.querySelector<HTMLInputElement>(`#mortgage-${id}`)!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      TestBed.tick();
    }
    const region = (page: HTMLElement) => page.querySelector('[aria-live]')!;
    const regionText = (page: HTMLElement) => region(page).textContent?.trim();

    it('has an empty polite, atomic live region from the start', async () => {
      const { page } = await open();
      expect(region(page).getAttribute('aria-live')).toBe('polite');
      expect(region(page).getAttribute('aria-atomic')).toBe('true');
      expect(region(page).classList).toContain('sr-only');
      expect(regionText(page)).toBe('');
    });

    it('announces once, with the final values, after typing stops', async () => {
      const { page } = await open();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      typeNow(page, 'rate', '3');
      typeNow(page, 'payments', '240');

      const texts = new Set<string | undefined>();
      for (const amount of ['2', '25', '250', '2500', '25000', '250000']) {
        typeNow(page, 'amount', amount);
        vi.advanceTimersByTime(300);
        TestBed.tick();
        texts.add(regionText(page));
      }
      // Never 750 ms without a change: nothing announced yet.
      expect([...texts]).toEqual(['']);

      vi.advanceTimersByTime(449);
      TestBed.tick();
      expect(regionText(page)).toBe('');
      vi.advanceTimersByTime(1);
      TestBed.tick();
      expect(regionText(page)).toBe(
        'Payment amount €1,386.49, total interest €82,758.95, total repaid €332,758.95.',
      );
    });

    it('announces nothing while the input is invalid, and clears the region', async () => {
      const { page } = await open();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      typeNow(page, 'amount', '100,000');
      typeNow(page, 'rate', '3');
      typeNow(page, 'payments', '240');
      vi.advanceTimersByTime(750);
      TestBed.tick();
      expect(regionText(page)).toContain('€554.60');

      typeNow(page, 'rate', '31');
      vi.advanceTimersByTime(5_000);
      TestBed.tick();
      expect(regionText(page)).toBe('');
    });

    it('cancels a pending announcement when the page is destroyed', async () => {
      const { page, harness } = await open();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      typeNow(page, 'amount', '100,000');
      typeNow(page, 'rate', '3');
      typeNow(page, 'payments', '240');
      expect(vi.getTimerCount()).toBe(1);
      harness.fixture.destroy();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
  describe('URL', () => {
    const SHARED = '/en/finance/mortgage?amount=100000&rate=3&payments=240&frequency=monthly';
    const router = () => TestBed.inject(Router);

    it('writes the form to the query string, canonically, replacing the history entry', async () => {
      const opened = await open('/it/finance/mortgage');
      const navigate = vi.spyOn(router(), 'navigate');
      await opened.type('amount', '100.000');
      await opened.type('rate', '3,5');
      await opened.type('payments', '240');
      expect(router().url).toBe(
        '/it/finance/mortgage?amount=100000&rate=3.5&payments=240&frequency=monthly',
      );
      expect(navigate).toHaveBeenCalledTimes(3);
      for (const [, extras] of navigate.mock.calls) {
        expect(extras?.replaceUrl).toBe(true);
      }
    });

    it('writes malformed text as typed and removes emptied fields', async () => {
      const opened = await open();
      await opened.type('amount', '12a');
      expect(router().url).toBe('/en/finance/mortgage?amount=12a&frequency=monthly');
      await opened.type('amount', '');
      expect(router().url).toBe('/en/finance/mortgage');
    });

    it('fills the form from a shared link and shows the results', async () => {
      const opened = await open(SHARED);
      expect(opened.input('amount').value).toBe('100,000');
      expect(opened.input('rate').value).toBe('3');
      expect(opened.input('payments').value).toBe('240');
      expect(opened.radio('monthly').checked).toBe(true);
      expect(opened.page.querySelector('[data-result="payment"]')?.textContent?.trim()).toBe(
        '€554.60',
      );
    });

    it('formats loaded values in Italian', async () => {
      const opened = await open(SHARED.replace('/en/', '/it/').replace('rate=3', 'rate=3.5'));
      expect(opened.input('amount').value).toBe('100.000');
      expect(opened.input('rate').value).toBe('3,5');
    });

    it('shows the errors of invalid loaded values at once', async () => {
      const opened = await open(
        '/en/finance/mortgage?amount=abc&rate=45&payments=240&frequency=weekly',
      );
      expect(opened.input('amount').value).toBe('abc');
      expect(opened.errorOf('amount')).toBe('Enter a number, for example 150,000.50.');
      expect(opened.errorOf('rate')).toBe('The rate must be at most 30 %.');
      expect(opened.errorOf('payments')).toBeUndefined();
      expect(opened.errorOf('frequency')).toBe('Choose monthly or semiannual.');
      expect(opened.page.querySelector('fieldset')?.getAttribute('aria-describedby')).toBe(
        'mortgage-frequency-error',
      );
      expect(opened.radio('monthly').checked).toBe(true);
      expect(opened.page.querySelector('[data-result]')).toBeNull();
      // The unknown frequency stays in the URL until the user picks one.
      expect(router().url).toContain('frequency=weekly');

      opened.radio('monthly').click();
      await opened.stable();
      expect(opened.errorOf('frequency')).toBeUndefined();
      expect(router().url).toContain('frequency=monthly');
    });

    it('does not navigate when the parameters are unchanged', async () => {
      const navigate = vi.spyOn(Router.prototype, 'navigate');
      const opened = await open(SHARED);
      expect(navigate).not.toHaveBeenCalled();
      await opened.type('amount', '100000');
      expect(navigate).not.toHaveBeenCalled();
      navigate.mockRestore();
    });

    it('keeps and reformats the inputs when the language changes', async () => {
      const opened = await open(SHARED);
      await opened.harness.navigateByUrl(SHARED.replace('/en/', '/it/'));
      await opened.stable();
      expect(router().url).toBe(SHARED.replace('/en/', '/it/'));
      expect(opened.input('amount').value).toBe('100.000');
      expect(opened.input('rate').value).toBe('3');
      expect(opened.input('payments').value).toBe('240');
    });
  });
  describe('reset', () => {
    it('empties the form, the errors, the results, the live region and the URL', async () => {
      const opened = await open(
        '/en/finance/mortgage?amount=100000&rate=45&payments=40&frequency=semiannual',
      );
      const { page, input, radio, type, leave, errorOf, stable } = opened;
      await type('rate', '3');
      await leave('rate');
      await type('amount', '5');
      await leave('amount');
      await type('amount', '100,000');
      expect(page.querySelector('[data-result="payment"]')?.textContent?.trim()).toBe('€3,342.71');
      await new Promise((resolve) => setTimeout(resolve, 800));
      expect(page.querySelector('[aria-live]')?.textContent?.trim()).not.toBe('');
      await type('payments', '81');
      await leave('payments');
      expect(errorOf('payments')).toBe('There can be at most 80 payments.');

      const resetButton = [...page.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'Reset',
      )!;
      resetButton.focus();
      resetButton.click();
      await stable();

      for (const id of ['amount', 'rate', 'payments']) {
        expect(input(id).value).toBe('');
        expect(input(id).hasAttribute('aria-invalid')).toBe(false);
      }
      expect(radio('monthly').checked).toBe(true);
      expect(page.querySelector('[id$="-error"]')).toBeNull();
      expect(page.querySelector('[data-result]')).toBeNull();
      expect(page.querySelector('[aria-live]')?.textContent?.trim()).toBe('');
      expect(TestBed.inject(Router).url).toBe('/en/finance/mortgage');
      expect(document.activeElement).toBe(input('amount'));

      // Leaving the emptied field shows the required error again, as on a first visit.
      await leave('amount');
      expect(errorOf('amount')).toBe('Enter a value.');
    });

    it('is translated', async () => {
      const { page } = await open('/it/finance/mortgage');
      expect(
        [...page.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Ricomincia'),
      ).toBe(true);
    });
  });
  describe('amortization dialog', () => {
    const SHARED = '/finance/mortgage?amount=100000&rate=3&payments=240&frequency=monthly';

    async function openWithResults(lang = 'en') {
      const opened = await open(`/${lang}${SHARED}`);
      const button = opened.page.querySelector<HTMLButtonElement>(
        'button[aria-haspopup="dialog"]',
      )!;
      const dialog = () => opened.page.querySelector('dialog');
      return { ...opened, button, dialog };
    }
    const cells = (row: Element) =>
      [...row.querySelectorAll('th, td')].map((cell) => cell.textContent?.trim());

    it('opens a modal labelled by its heading and closes with its button', async () => {
      const { button, dialog, stable } = await openWithResults();
      expect(dialog()?.open).toBe(false);
      const showModal = vi.spyOn(dialog()!, 'showModal');

      button.click();
      await stable();
      expect(showModal).toHaveBeenCalledOnce();
      expect(dialog()?.open).toBe(true);
      const heading = dialog()!.querySelector(`#${dialog()!.getAttribute('aria-labelledby')}`);
      expect(heading?.tagName).toBe('H2');
      expect(heading?.textContent?.trim()).toBe('Amortization schedule');

      const close = [...dialog()!.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === 'Close',
      )!;
      close.click();
      await stable();
      expect(dialog()?.open).toBe(false);
      expect(dialog()?.querySelector('table')).toBeNull();
    });

    it('has no table in the DOM while closed', async () => {
      const { page } = await openWithResults();
      expect(page.querySelector('table')).toBeNull();
    });

    it('shows the monthly schedule in English', async () => {
      const { button, dialog, stable } = await openWithResults();
      button.click();
      await stable();
      const table = dialog()!.querySelector('table')!;
      expect(table.querySelector('caption')?.textContent?.trim()).not.toBe('');
      expect(
        [...table.querySelectorAll('thead th[scope="col"]')].map((th) => th.textContent?.trim()),
      ).toEqual(['No.', 'Payment', 'Principal', 'Interest', 'Remaining balance']);
      const rows = table.querySelectorAll('tbody tr');
      expect(rows).toHaveLength(240);
      expect(rows[0].querySelector('th')?.getAttribute('scope')).toBe('row');
      expect(cells(rows[0])).toEqual(['1', '€554.60', '€304.60', '€250.00', '€99,695.40']);
      expect(cells(rows[239])).toEqual(['240', '€553.84', '€552.46', '€1.38', '€0.00']);

      const region = table.closest('[role="region"]')!;
      expect(region.getAttribute('tabindex')).toBe('0');
      expect(region.getAttribute('aria-labelledby')).toBe(table.querySelector('caption')?.id);
    });

    it('shows the Italian headers and amounts', async () => {
      const { button, dialog, stable } = await openWithResults('it');
      button.click();
      await stable();
      const table = dialog()!.querySelector('table')!;
      expect([...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).toEqual([
        'N.',
        'Rata',
        'Quota capitale',
        'Quota interessi',
        'Debito residuo',
      ]);
      expect(cells(table.querySelector('tbody tr')!)).toEqual([
        '1',
        '554,60\u00a0€',
        '304,60\u00a0€',
        '250,00\u00a0€',
        '99.695,40\u00a0€',
      ]);
      expect(dialog()!.querySelector('h2')?.textContent?.trim()).toBe('Piano di ammortamento');
    });

    it('stays in sync when the browser closes it (Escape)', async () => {
      const { button, dialog, stable } = await openWithResults();
      button.click();
      await stable();
      dialog()!.removeAttribute('open');
      dialog()!.dispatchEvent(new Event('close'));
      await stable();
      expect(dialog()?.querySelector('table')).toBeNull();
    });

    it('goes away when the result disappears', async () => {
      const { button, dialog, stable, harness } = await openWithResults();
      button.click();
      await stable();
      const page = harness.fixture.debugElement.query(By.directive(MortgagePage))
        .componentInstance as MortgagePage;
      page['form'].model.set(EMPTY_MORTGAGE_FORM);
      await stable();
      expect(dialog()).toBeNull();
      expect(document.querySelector('dialog[open]')).toBeNull();
    });
  });
});
