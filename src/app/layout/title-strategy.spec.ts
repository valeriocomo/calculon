import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { it as itDictionary } from '../i18n/dictionaries/it';
import { DICTIONARY_LOADERS, I18n } from '../i18n/i18n';
import { TranslatedTitleStrategy } from './title-strategy';

/* Uses the e2e fixture catalog, whose mortgage route is the real calculator page. */
describe('TranslatedTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: TitleStrategy, useExisting: TranslatedTitleStrategy },
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
  });

  const title = () => TestBed.inject(Title).getTitle();

  it.each([
    ['/en', 'Calculon'],
    ['/it', 'Calculon'],
    ['/en/finance/mortgage', 'Mortgage calculator - Calculon'],
    ['/it/finance/mortgage', 'Calcolatore mutuo - Calculon'],
    ['/en/does-not-exist', 'Page not found - Calculon'],
    ['/it/does-not-exist', 'Pagina non trovata - Calculon'],
  ])('titles %s "%s"', async (url, expected) => {
    await RouterTestingHarness.create(url);
    expect(title()).toBe(expected);
  });

  it('updates the title on navigation', async () => {
    const harness = await RouterTestingHarness.create('/en/finance/mortgage');
    await harness.navigateByUrl('/en');
    expect(title()).toBe('Calculon');
    await harness.navigateByUrl('/it/finance/compound-interest');
    expect(title()).toBe('Interesse composto - Calculon');
  });

  it('re-applies the title when the language changes', async () => {
    await RouterTestingHarness.create('/en/finance/mortgage');
    await TestBed.inject(I18n).use('it');
    TestBed.tick();
    expect(title()).toBe('Calcolatore mutuo - Calculon');
  });
});
