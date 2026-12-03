import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { it as itDictionary } from '../i18n/dictionaries/it';
import { DICTIONARY_LOADERS, I18n } from '../i18n/i18n';
import { Wordmark } from './wordmark';

describe('Wordmark', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
  });

  async function render(lang: 'en' | 'it') {
    await TestBed.inject(I18n).use(lang);
    const fixture = TestBed.createComponent(Wordmark);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('a')!;
  }

  it.each(['en', 'it'] as const)('links to the home page of /%s', async (lang) => {
    const link = await render(lang);
    expect(link.getAttribute('href')).toBe(`/${lang}`);
  });

  it('is named "Calculon" by its text, with the drawing hidden from assistive technologies', async () => {
    const link = await render('it');
    const svg = link.querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    expect(link.hasAttribute('aria-label')).toBe(false);
    const visibleToAt = [...link.childNodes].filter((node) => node !== svg);
    expect(visibleToAt.map((node) => node.textContent?.trim()).join('')).toBe('Calculon');
  });
});
