import { RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { it as itDictionary } from '../../i18n/dictionaries/it';
import { DICTIONARY_LOADERS } from '../../i18n/i18n';

describe('NotFoundPage', () => {
  function setup(responseInit: ResponseInit | null = null) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
        { provide: RESPONSE_INIT, useValue: responseInit },
      ],
    });
  }

  it.each([
    ['en', 'Page not found', 'Go to the home page'],
    ['it', 'Pagina non trovata', 'Vai alla pagina iniziale'],
  ])('shows the translated content and a link home in %s', async (lang, title, linkText) => {
    setup();
    const harness = await RouterTestingHarness.create(`/${lang}/does-not-exist`);
    const element = harness.routeNativeElement as HTMLElement;
    expect(element.querySelectorAll('h1')).toHaveLength(1);
    expect(element.querySelector('h1')?.textContent).toBe(title);
    const link = element.querySelector('main a');
    expect(link?.textContent).toBe(linkText);
    expect(link?.getAttribute('href')).toBe(`/${lang}`);
  });

  it('sets status 404 when RESPONSE_INIT is provided', async () => {
    const responseInit: ResponseInit = {};
    setup(responseInit);
    await RouterTestingHarness.create('/en/does-not-exist');
    expect(responseInit.status).toBe(404);
  });

  it('renders without RESPONSE_INIT (browser)', async () => {
    setup(null);
    const harness = await RouterTestingHarness.create('/en/does-not-exist');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Page not found');
  });
});
