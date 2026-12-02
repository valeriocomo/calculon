import { localizedRedirect, pickLanguage, readCookie } from './negotiation';

describe('pickLanguage', () => {
  it('uses the browser language: root with Italian browser', () => {
    expect(pickLanguage(undefined, 'it-IT,it;q=0.9,en;q=0.8')).toBe('it');
  });

  it('falls back to English for an unsupported browser language', () => {
    expect(pickLanguage(undefined, 'de-DE,de;q=0.9')).toBe('en');
  });

  it('falls back to English without Accept-Language', () => {
    expect(pickLanguage()).toBe('en');
    expect(pickLanguage(undefined, '')).toBe('en');
  });

  it('prefers the saved choice over the browser language', () => {
    expect(pickLanguage('en', 'it-IT')).toBe('en');
    expect(pickLanguage('it', 'en-US')).toBe('it');
  });

  it.each(['fr', 'IT', '', 'en;', 'it\u0000'])('ignores the invalid cookie value %j', (cookie) => {
    expect(pickLanguage(cookie, 'it')).toBe('it');
    expect(pickLanguage(cookie, 'de')).toBe('en');
  });

  it('orders by q-value, not by position', () => {
    expect(pickLanguage(undefined, 'en;q=0.5,it;q=0.8')).toBe('it');
    expect(pickLanguage(undefined, 'de,en;q=0.7,it;q=0.9')).toBe('it');
  });

  it('keeps header order for equal q-values', () => {
    expect(pickLanguage(undefined, 'it,en')).toBe('it');
    expect(pickLanguage(undefined, 'en,it')).toBe('en');
  });

  it('excludes languages with q=0 and ignores malformed q-values', () => {
    expect(pickLanguage(undefined, 'it;q=0,en;q=0.1')).toBe('en');
    expect(pickLanguage(undefined, 'it;q=abc')).toBe('en');
  });

  it('matches region subtags and letter case on the primary subtag', () => {
    expect(pickLanguage(undefined, 'it-CH')).toBe('it');
    expect(pickLanguage(undefined, 'IT-it')).toBe('it');
    expect(pickLanguage(undefined, 'en-GB, it;q=0.9')).toBe('en');
  });

  it('ignores the wildcard', () => {
    expect(pickLanguage(undefined, '*, it;q=0.5')).toBe('it');
  });
});

describe('localizedRedirect', () => {
  it('redirects the root to the language', () => {
    expect(localizedRedirect('/', 'it')).toBe('/it');
    expect(localizedRedirect('/', 'en')).toBe('/en');
  });

  it('keeps the path and query when the prefix is missing', () => {
    expect(localizedRedirect('/some/path?x=1', 'it')).toBe('/it/some/path?x=1');
    expect(localizedRedirect('/?x=1&y=2', 'en')).toBe('/en?x=1&y=2');
  });

  it('does not guess an unsupported language code', () => {
    expect(localizedRedirect('/fr/some/path', 'en')).toBe('/en/fr/some/path');
  });

  it('lower-cases a supported prefix in another case', () => {
    expect(localizedRedirect('/IT/some/path', 'en')).toBe('/it/some/path');
    expect(localizedRedirect('/En', 'it')).toBe('/en');
    expect(localizedRedirect('/IT/a?x=1', 'en')).toBe('/it/a?x=1');
  });

  it.each(['/en', '/it', '/en/', '/it/some/path', '/en?x=1'])('does not redirect %s', (url) => {
    expect(localizedRedirect(url, 'it')).toBeNull();
  });

  it('does not treat a longer segment starting with a language as a prefix', () => {
    expect(localizedRedirect('/english', 'it')).toBe('/it/english');
  });

  it('never produces a protocol-relative URL', () => {
    expect(localizedRedirect('//evil.example/x', 'en')).toBe('/en//evil.example/x');
  });
});

describe('readCookie', () => {
  it('reads a cookie among others', () => {
    expect(readCookie('a=1; lang=it; b=2', 'lang')).toBe('it');
  });

  it('returns undefined when absent', () => {
    expect(readCookie(undefined, 'lang')).toBeUndefined();
    expect(readCookie('xlang=it', 'lang')).toBeUndefined();
  });
});
