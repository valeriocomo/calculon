import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { it as itDictionary } from './dictionaries/it';
import { DICTIONARY_LOADERS } from './i18n';
import { LanguagePreference } from './language-preference';

describe('LanguageSwitcher', () => {
  let save: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    save = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
        { provide: LanguagePreference, useValue: { save } },
      ],
    });
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    const element = harness.routeNativeElement as HTMLElement;
    const link = (name: string) =>
      [...element.querySelectorAll('app-language-switcher a')].find(
        (a) => a.textContent === name,
      ) as HTMLAnchorElement;
    return { harness, element, link };
  }

  it('links to the same page in each language, keeping query and fragment', async () => {
    const { link } = await open('/en/some/nested/path?x=1#top');
    expect(link('English').getAttribute('href')).toBe('/en/some/nested/path?x=1#top');
    expect(link('Italiano').getAttribute('href')).toBe('/it/some/nested/path?x=1#top');
  });

  it('names each language in itself and declares its language', async () => {
    const { link } = await open('/it');
    for (const [name, lang] of [
      ['English', 'en'],
      ['Italiano', 'it'],
    ]) {
      expect(link(name).getAttribute('lang')).toBe(lang);
      expect(link(name).getAttribute('hreflang')).toBe(lang);
    }
    expect(link('English').getAttribute('href')).toBe('/en');
    expect(link('Italiano').getAttribute('href')).toBe('/it');
  });

  it('marks the current language with aria-current', async () => {
    const { link } = await open('/it');
    expect(link('Italiano').getAttribute('aria-current')).toBe('true');
    expect(link('English').hasAttribute('aria-current')).toBe(false);
  });

  it('has a translated navigation label', async () => {
    const { element } = await open('/it');
    expect(element.querySelector('app-language-switcher nav')?.getAttribute('aria-label')).toBe(
      'Lingua',
    );
  });

  it('saves the choice and switches language on click', async () => {
    const { harness, link } = await open('/en/a');
    link('Italiano').click();
    await harness.fixture.whenStable();
    expect(save).toHaveBeenCalledWith('it');
    expect(TestBed.inject(Router).url).toBe('/it/a');
    expect(link('Italiano').getAttribute('aria-current')).toBe('true');
    expect(link('English').getAttribute('href')).toBe('/en/a');
  });
});
