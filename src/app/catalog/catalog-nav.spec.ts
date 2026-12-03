import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { it as itDictionary } from '../i18n/dictionaries/it';
import { DICTIONARY_LOADERS } from '../i18n/i18n';
import { CATALOG } from './catalog';
import { CatalogNav } from './catalog-nav';
import type { CatalogCategory } from './catalog.model';

/*
 * Uses the e2e fixture catalog (the `test` target builds with the `e2e`
 * configuration): Finance (Mortgage, Compound interest), Health (Body mass
 * index) and an empty category.
 */

@Component({
  imports: [CatalogNav],
  template: `<app-catalog-nav placement="test" />`,
})
class Host {}

describe('CatalogNav', () => {
  function setup(catalog?: readonly CatalogCategory[]) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
        ...(catalog ? [{ provide: CATALOG, useValue: catalog }] : []),
      ],
    });
  }

  /** Opens `url` and renders a catalog navigation next to it. */
  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!;
    const link = (name: string) =>
      [...element.querySelectorAll('a')].find((a) => a.textContent?.trim() === name)!;
    const listOf = (name: string) =>
      element.querySelector<HTMLElement>(`#${button(name).getAttribute('aria-controls')}`)!;
    return { harness, fixture, element, button, link, listOf };
  }

  it.each([
    ['en', 'Calculators'],
    ['it', 'Calcolatori'],
  ])('is a navigation landmark labelled in %s', async (lang, label) => {
    setup();
    const { element } = await open(`/${lang}`);
    const nav = element.querySelector('nav')!;
    const heading = element.querySelector(`#${nav.getAttribute('aria-labelledby')}`);
    expect(heading?.textContent?.trim()).toBe(label);
  });

  it('lists non-empty categories as collapsed disclosure buttons', async () => {
    setup();
    const { element, button, listOf } = await open('/en');
    expect(
      [...element.querySelectorAll('nav > ul > li > button')].map((b) => b.textContent?.trim()),
    ).toEqual(['Finance', 'Health']);
    expect(button('Finance').getAttribute('aria-expanded')).toBe('false');
    expect(listOf('Finance').hidden).toBe(true);
    expect(button('Finance').getAttribute('aria-controls')).toBe('test-catalog-finance');
  });

  it('toggles a category on click', async () => {
    setup();
    const { fixture, button, listOf } = await open('/en');
    button('Finance').click();
    await fixture.whenStable();
    expect(button('Finance').getAttribute('aria-expanded')).toBe('true');
    expect(listOf('Finance').hidden).toBe(false);
    expect(button('Health').getAttribute('aria-expanded')).toBe('false');

    button('Finance').click();
    await fixture.whenStable();
    expect(button('Finance').getAttribute('aria-expanded')).toBe('false');
    expect(listOf('Finance').hidden).toBe(true);
  });

  it.each([
    ['en', 'Mortgage', 'Compound interest'],
    ['it', 'Mutuo', 'Interesse composto'],
  ])(
    'links to the calculators under /%s with translated labels',
    async (lang, mortgage, compound) => {
      setup();
      const { link } = await open(`/${lang}`);
      expect(link(mortgage).getAttribute('href')).toBe(`/${lang}/finance/mortgage`);
      expect(link(compound).getAttribute('href')).toBe(`/${lang}/finance/compound-interest`);
    },
  );

  it('marks only the current calculator with aria-current and a non-color marker', async () => {
    setup();
    const { link } = await open('/en/finance/mortgage');
    expect(link('Mortgage').getAttribute('aria-current')).toBe('page');
    expect(link('Mortgage').classList).toContain('font-bold');
    expect(link('Compound interest').hasAttribute('aria-current')).toBe(false);
    expect(link('Compound interest').classList).not.toContain('font-bold');
  });

  it('expands only the category of the current calculator on direct load', async () => {
    setup();
    const { button } = await open('/en/finance/compound-interest');
    expect(button('Finance').getAttribute('aria-expanded')).toBe('true');
    expect(button('Health').getAttribute('aria-expanded')).toBe('false');
  });

  it('expands the category of a new page on navigation without collapsing others', async () => {
    setup();
    const { harness, fixture, button, link } = await open('/en/finance/mortgage');
    await harness.navigateByUrl('/en/health/body-mass-index');
    await fixture.whenStable();
    expect(button('Health').getAttribute('aria-expanded')).toBe('true');
    expect(button('Finance').getAttribute('aria-expanded')).toBe('true');
    expect(link('Body mass index').getAttribute('aria-current')).toBe('page');
    expect(link('Mortgage').hasAttribute('aria-current')).toBe(false);
  });

  it('keeps a category the user collapsed collapsed when navigating elsewhere', async () => {
    setup();
    const { fixture, button } = await open('/en/finance/mortgage');
    button('Finance').click();
    await fixture.whenStable();
    await TestBed.inject(Router).navigateByUrl('/en');
    await fixture.whenStable();
    expect(button('Finance').getAttribute('aria-expanded')).toBe('false');
  });

  it.each([
    ['en', 'No calculators are available yet.'],
    ['it', 'Non ci sono ancora calcolatori disponibili.'],
  ])('shows the empty state in %s for an empty catalog', async (lang, message) => {
    setup([]);
    const { element } = await open(`/${lang}`);
    expect(element.querySelector('nav ul')).toBeNull();
    expect(element.querySelector('nav p')?.textContent?.trim()).toBe(message);
  });

  it('shows the empty state when every category is empty', async () => {
    setup([{ id: 'x', labelKey: 'catalogEntries.empty.label', calculators: [] }]);
    const { element } = await open('/en');
    expect(element.querySelector('nav button')).toBeNull();
    expect(element.querySelector('nav p')?.textContent?.trim()).toBe(
      'No calculators are available yet.',
    );
  });
});
