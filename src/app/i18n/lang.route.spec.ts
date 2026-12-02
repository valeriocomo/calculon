import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, UrlSegment, type Route } from '@angular/router';
import { I18n } from './i18n';
import { langMatch, langResolver } from './lang.route';

describe('langMatch', () => {
  const matches = (path: string) =>
    TestBed.runInInjectionContext(() =>
      langMatch({} as Route, [new UrlSegment(path, {})], {} as never),
    );

  it.each([
    ['en', true],
    ['it', true],
    ['EN', false],
    ['fr', false],
  ])('matches %s: %s', (path, expected) => {
    expect(matches(path)).toBe(expected);
  });

  it('does not match an empty URL', () => {
    expect(TestBed.runInInjectionContext(() => langMatch({} as Route, [], {} as never))).toBe(
      false,
    );
  });
});

describe('langResolver', () => {
  it('loads the language of the route', async () => {
    const use = vi.spyOn(TestBed.inject(I18n), 'use').mockResolvedValue();
    const route = { paramMap: convertToParamMap({ lang: 'it' }) } as ActivatedRouteSnapshot;
    await TestBed.runInInjectionContext(() => langResolver(route, {} as never));
    expect(use).toHaveBeenCalledWith('it');
  });
});
