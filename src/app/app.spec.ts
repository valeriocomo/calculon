import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { DICTIONARY_LOADERS, I18n } from './i18n/i18n';
import { it as itDictionary } from './i18n/dictionaries/it';
import { App } from './app';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it.each([
    ['/en', 'en', 'Calculators for everyday decisions, in plain language.'],
    ['/it', 'it', 'Calcolatori per le decisioni di tutti i giorni, in parole semplici.'],
  ])('renders the home page inside the shell at %s', async (url, lang, intro) => {
    const harness = await RouterTestingHarness.create(url);
    expect(TestBed.inject(I18n).lang()).toBe(lang);
    const main = (harness.routeNativeElement as HTMLElement).querySelector('main')!;
    expect(main.querySelectorAll('h1')).toHaveLength(1);
    expect(main.querySelector('h1')?.textContent).toBe('Calculon');
    expect(main.querySelector('h1 + p')?.textContent).toBe(intro);
  });

  it('prefixes the default language to URLs without one, keeping the query', async () => {
    const harness = await RouterTestingHarness.create('/?x=1');
    expect(harness.routeNativeElement?.querySelector('main h1')?.textContent).toBe('Calculon');
    expect(TestBed.inject(Router).url).toBe('/en?x=1');
  });
});
