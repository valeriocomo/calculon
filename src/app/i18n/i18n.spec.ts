import { TestBed } from '@angular/core/testing';
import { it as itDictionary } from './dictionaries/it';
import { DICTIONARY_LOADERS, I18n } from './i18n';
import type { TranslationKey } from './keys';

describe('I18n', () => {
  let loadIt: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    loadIt = vi.fn(() => Promise.resolve(itDictionary));
    TestBed.configureTestingModule({
      providers: [{ provide: DICTIONARY_LOADERS, useValue: { it: loadIt } }],
    });
  });

  const service = () => TestBed.inject(I18n);

  it('starts in English', () => {
    expect(service().lang()).toBe('en');
    expect(service().translate('notFound.title')).toBe('Page not found');
  });

  it('translates into Italian after use("it")', async () => {
    await service().use('it');
    expect(service().lang()).toBe('it');
    expect(service().translate('notFound.title')).toBe('Pagina non trovata');
  });

  it('switches back to English', async () => {
    await service().use('it');
    await service().use('en');
    expect(service().translate('notFound.title')).toBe('Page not found');
  });

  it('loads the Italian dictionary only once', async () => {
    await Promise.all([service().use('it'), service().use('it')]);
    await service().use('en');
    await service().use('it');
    expect(loadIt).toHaveBeenCalledTimes(1);
  });

  it('does not change language until the dictionary is loaded', async () => {
    const pending = service().use('it');
    expect(service().lang()).toBe('en');
    await pending;
    expect(service().lang()).toBe('it');
  });

  it('interpolates parameters as plain text', () => {
    // A plural form exercises interpolation through a real key.
    expect(service().translate('calculators.count', { count: '<b>Ada</b>' })).toBe(
      '<b>Ada</b> calculators',
    );
  });

  it('selects English plural forms', () => {
    expect(service().translate('calculators.count', { count: 1 })).toBe('1 calculator');
    expect(service().translate('calculators.count', { count: 3 })).toBe('3 calculators');
    expect(service().translate('calculators.count', { count: 0 })).toBe('0 calculators');
  });

  it('selects Italian plural forms', async () => {
    await service().use('it');
    expect(service().translate('calculators.count', { count: 1 })).toBe('1 calcolatore');
    expect(service().translate('calculators.count', { count: 3 })).toBe('3 calcolatori');
  });

  it('falls back to English when a key is missing in the current language', async () => {
    const { notFound: _omitted, ...partial } = itDictionary;
    loadIt.mockResolvedValue(partial);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await service().use('it');
    expect(service().translate('notFound.title')).toBe('Page not found');
    expect(service().translate('home.intro')).toBe(itDictionary.home.intro);
  });

  it('falls back to the key when no language has it, and warns in dev mode', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(service().translate('does.not.exist' as TranslationKey)).toBe('does.not.exist');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('does.not.exist'));
  });

  it('exposes a signal that follows language changes', async () => {
    const title = TestBed.runInInjectionContext(() => service().translations('notFound.title'));
    expect(title()).toBe('Page not found');
    await service().use('it');
    expect(title()).toBe('Pagina non trovata');
  });
});
