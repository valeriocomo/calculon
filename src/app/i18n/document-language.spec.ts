import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { it as itDictionary } from './dictionaries/it';
import { provideDocumentLanguage } from './document-language';
import { DICTIONARY_LOADERS } from './i18n';

describe('DocumentLanguage', () => {
  let document: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideDocumentLanguage(),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
    document = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    document.head.querySelectorAll('link[rel="alternate"]').forEach((link) => link.remove());
    document.documentElement.lang = '';
  });

  const alternates = () =>
    [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"]')].map((link) => [
      link.getAttribute('hreflang'),
      link.getAttribute('href'),
    ]);

  it.each(['en', 'it'])('sets html lang and alternates on /%s', async (lang) => {
    await RouterTestingHarness.create(`/${lang}`);
    TestBed.tick();
    expect(document.documentElement.lang).toBe(lang);
    expect(alternates()).toEqual([
      ['en', '/en'],
      ['it', '/it'],
      ['x-default', '/en'],
    ]);
  });

  it('uses the same path in every language, without the query', async () => {
    await RouterTestingHarness.create('/it/some/path?x=1');
    TestBed.tick();
    expect(alternates()).toEqual([
      ['en', '/en/some/path'],
      ['it', '/it/some/path'],
      ['x-default', '/en/some/path'],
    ]);
  });

  it('updates the existing elements when the language changes', async () => {
    const harness = await RouterTestingHarness.create('/en/a');
    TestBed.tick();
    const before = [...document.head.querySelectorAll('link[rel="alternate"]')];

    await TestBed.inject(Router).navigateByUrl('/it/b');
    await harness.fixture.whenStable();
    TestBed.tick();

    const after = [...document.head.querySelectorAll('link[rel="alternate"]')];
    expect(document.documentElement.lang).toBe('it');
    expect(after).toHaveLength(3);
    expect(after).toEqual(before);
    expect(alternates()).toEqual([
      ['en', '/en/b'],
      ['it', '/it/b'],
      ['x-default', '/en/b'],
    ]);
  });
});
