import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { installDialogStub } from '../../testing/dialog-polyfill';
import { routes } from '../app.routes';
import { it as itDictionary } from '../i18n/dictionaries/it';
import { DICTIONARY_LOADERS } from '../i18n/i18n';
import { Layout, SOURCE_REPOSITORY_URL } from './layout';

@Component({
  template: `<p>No heading here.</p>
    <button type="button">Act</button>`,
})
class NoHeadingPage {}

@Component({ template: `<h1>With heading</h1>` })
class HeadingPage {}

@Component({
  template: `<h1>Form</h1>
    <input aria-label="Amount" />`,
})
class FormPage {}

/*
 * Uses the app routes with the e2e fixture catalog (the `test` target builds
 * with the `e2e` configuration).
 */
describe('Layout', () => {
  let restoreDialog: () => void;

  function setup(appRoutes: Routes = routes) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(appRoutes),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
  }

  beforeEach(() => (restoreDialog = installDialogStub()));
  afterEach(() => {
    restoreDialog();
    document.body.innerHTML = '';
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    // Attached, so that focus works.
    document.body.appendChild(harness.fixture.nativeElement);
    await harness.fixture.whenStable();
    const element = harness.fixture.nativeElement as HTMLElement;
    const main = element.querySelector<HTMLElement>('main')!;
    return { harness, element, main };
  }

  describe('landmarks and content', () => {
    beforeEach(() => setup());

    it('renders one banner, one main and one contentinfo with the page inside main', async () => {
      const { element, main } = await open('/en');
      expect(element.querySelectorAll('app-layout')).toHaveLength(1);
      expect(element.querySelectorAll('header')).toHaveLength(1);
      expect(element.querySelectorAll('main')).toHaveLength(1);
      expect(element.querySelectorAll('footer')).toHaveLength(1);
      expect(main.id).toBe('main');
      expect(main.getAttribute('tabindex')).toBe('-1');
      expect(main.querySelector('app-home h1')?.textContent).toBe('Calculon');
      // Header, main and footer aren't nested in one another.
      expect(
        element.querySelector('header main, header footer, main header, footer main'),
      ).toBeNull();
    });

    it('puts the wordmark, the language switcher and the header theme toggle in the header', async () => {
      const { element } = await open('/en');
      const header = element.querySelector('header')!;
      expect(header.querySelector('app-wordmark a')?.getAttribute('href')).toBe('/en');
      expect(header.querySelector('app-language-switcher')).not.toBeNull();
      const toggle = header.querySelector('app-theme-toggle.hidden.lg\\:block');
      expect(toggle?.querySelector('input')?.getAttribute('name')).toBe('theme-header');
    });

    it('shows the catalog in a sidebar from lg and in the drawer', async () => {
      const { element } = await open('/en');
      const aside = element.querySelector('aside')!;
      expect(aside.classList).toContain('hidden');
      expect(aside.classList).toContain('lg:block');
      expect(aside.querySelector('app-catalog-nav nav')).not.toBeNull();
      expect(element.querySelector('dialog app-catalog-nav nav')).not.toBeNull();
    });

    it.each([
      ['en', 'Skip to content', '© 2026 Calculon - All my circuits', 'Source code on GitHub'],
      [
        'it',
        'Vai al contenuto',
        '© 2026 Calculon - Tutti i miei circuiti',
        'Codice sorgente su GitHub',
      ],
    ])('translates the skip link and the footer in %s', async (lang, skip, copyright, source) => {
      const { element } = await open(`/${lang}`);
      expect(element.querySelector('a')?.textContent).toBe(skip);
      const footer = element.querySelector('footer')!;
      expect(footer.textContent).toContain(copyright);
      const link = footer.querySelector('a')!;
      expect(link.textContent).toBe(source);
      expect(link.getAttribute('href')).toBe(SOURCE_REPOSITORY_URL);
    });

    it('starts with the skip link, which moves focus to main', async () => {
      const { element, main } = await open('/en');
      const first = element.querySelector<HTMLAnchorElement>('a, button, input, [tabindex="0"]')!;
      expect(first.getAttribute('href')).toBe('#main');
      expect(first.classList).toContain('sr-only');
      expect(first.classList).toContain('focus:not-sr-only');

      main.scrollIntoView = vi.fn();
      const click = new MouseEvent('click', { bubbles: true, cancelable: true });
      first.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(main);
    });

    it('keeps the same layout instance across child navigation', async () => {
      const { harness, element } = await open('/en');
      const layout = element.querySelector('app-layout');
      await harness.navigateByUrl('/en/finance/mortgage');
      expect(element.querySelector('app-layout')).toBe(layout);
      expect(element.querySelector('main h1')?.textContent).toBe('Mortgage calculator');
    });
  });

  describe('drawer', () => {
    beforeEach(() => setup());

    async function openDrawerPage() {
      const page = await open('/en');
      const menu = page.element.querySelector<HTMLButtonElement>('app-drawer > button')!;
      const dialog = page.element.querySelector('dialog')!;
      const close = dialog.querySelector<HTMLButtonElement>('button')!;
      return { ...page, menu, dialog, close };
    }

    it('has a translated menu button that is hidden from lg', async () => {
      const { element, menu } = await openDrawerPage();
      expect(element.querySelector('app-drawer')?.classList).toContain('lg:hidden');
      expect(menu.textContent?.trim()).toBe('Menu');
      expect(menu.getAttribute('aria-expanded')).toBe('false');
    });

    it('opens as a modal dialog with a close button, the catalog and the theme toggle', async () => {
      const { harness, menu, dialog, close } = await openDrawerPage();
      const showModal = vi.spyOn(dialog, 'showModal');
      expect(dialog.open).toBe(false);

      menu.click();
      await harness.fixture.whenStable();

      expect(showModal).toHaveBeenCalledOnce();
      expect(dialog.open).toBe(true);
      expect(menu.getAttribute('aria-expanded')).toBe('true');
      expect(close.textContent?.trim()).toBe('Close menu');
      expect(dialog.querySelector('app-catalog-nav')).not.toBeNull();
      expect(dialog.querySelector('input[type="radio"]')?.getAttribute('name')).toBe(
        'theme-drawer',
      );
    });

    it('closes with the close button', async () => {
      const { harness, menu, dialog, close } = await openDrawerPage();
      menu.click();
      await harness.fixture.whenStable();
      close.click();
      await harness.fixture.whenStable();
      expect(dialog.open).toBe(false);
      expect(menu.getAttribute('aria-expanded')).toBe('false');
    });

    it('stays in sync when the browser closes it (Escape)', async () => {
      const { harness, menu, dialog } = await openDrawerPage();
      menu.click();
      await harness.fixture.whenStable();
      // Escape: the browser closes the dialog itself and fires `close`.
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
      await harness.fixture.whenStable();
      expect(menu.getAttribute('aria-expanded')).toBe('false');
    });

    it('closes on navigation', async () => {
      const { harness, menu, dialog } = await openDrawerPage();
      menu.click();
      await harness.fixture.whenStable();
      dialog.querySelector<HTMLAnchorElement>('a[href="/en/finance/mortgage"]')!.click();
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/en/finance/mortgage');
      expect(dialog.open).toBe(false);
      expect(menu.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('focus after navigation', () => {
    it('does not move focus on first load', async () => {
      setup();
      await open('/en/finance/mortgage');
      expect(document.activeElement).toBe(document.body);
    });

    it('focuses the h1 of the new page after in-app navigation', async () => {
      setup();
      const { harness, main } = await open('/en');
      await harness.navigateByUrl('/en/finance/mortgage');
      await harness.fixture.whenStable();
      const h1 = main.querySelector('h1')!;
      expect(h1.textContent).toBe('Mortgage calculator');
      expect(document.activeElement).toBe(h1);
      expect(h1.getAttribute('tabindex')).toBe('-1');
    });

    it('focuses the h1 after a navigation started from the drawer', async () => {
      setup();
      const { harness, element, main } = await open('/en');
      element.querySelector<HTMLButtonElement>('app-drawer > button')!.click();
      await harness.fixture.whenStable();
      element.querySelector<HTMLAnchorElement>('dialog a[href="/en/finance/mortgage"]')!.click();
      await harness.fixture.whenStable();
      expect(document.activeElement).toBe(main.querySelector('h1'));
    });

    it('falls back to main when the page has no h1', async () => {
      setup([
        {
          path: ':lang',
          component: Layout,
          children: [
            { path: 'with-heading', component: HeadingPage },
            { path: 'no-heading', component: NoHeadingPage },
          ],
        },
      ]);
      const { harness, main } = await open('/en/with-heading');
      expect(document.activeElement).toBe(document.body);
      await harness.navigateByUrl('/en/no-heading');
      await harness.fixture.whenStable();
      expect(document.activeElement).toBe(main);
    });

    describe('when only the query string or fragment changes', () => {
      const formRoutes: Routes = [
        {
          path: ':lang',
          component: Layout,
          children: [
            { path: 'form', component: FormPage },
            { path: 'other', component: HeadingPage },
          ],
        },
      ];

      it('keeps focus where it was', async () => {
        setup(formRoutes);
        const { harness, main } = await open('/en/form');
        const input = main.querySelector('input')!;
        input.focus();

        await harness.navigateByUrl('/en/form?amount=100000');
        await harness.fixture.whenStable();
        expect(document.activeElement).toBe(input);

        await harness.navigateByUrl('/en/form?amount=100000&rate=3#results');
        await harness.fixture.whenStable();
        expect(document.activeElement).toBe(input);
      });

      it('still focuses the h1 when the path changes afterwards', async () => {
        setup(formRoutes);
        const { harness, main } = await open('/en/form?amount=1');
        main.querySelector('input')!.focus();
        await harness.navigateByUrl('/en/form?amount=2');
        await harness.navigateByUrl('/en/other?amount=2');
        await harness.fixture.whenStable();
        expect(document.activeElement).toBe(main.querySelector('h1'));
      });

      it('still moves focus on a language switch', async () => {
        setup(formRoutes);
        const { harness, main } = await open('/en/form?amount=1');
        main.querySelector('input')!.focus();
        await harness.navigateByUrl('/it/form?amount=1');
        await harness.fixture.whenStable();
        expect(document.activeElement).toBe(main.querySelector('h1'));
      });
    });
  });
});
