import { inject } from '@angular/core';
import type { CanMatchFn, RedirectFunction, ResolveFn } from '@angular/router';
import { Router } from '@angular/router';
import { I18n } from './i18n';
import { DEFAULT_LANG, isSupportedLang } from './languages';

/** Matches the `:lang` route only for a supported language in lower case. */
export const langMatch: CanMatchFn = (_route, segments) => isSupportedLang(segments[0]?.path);

/** Loads the dictionary of the URL language before the page renders. */
export const langResolver: ResolveFn<void> = (route) => {
  const lang = route.paramMap.get('lang');
  return isSupportedLang(lang) ? inject(I18n).use(lang) : undefined;
};

/**
 * In-app fallback for URLs without a language prefix: the same path and query
 * under the default language. HTTP requests are redirected earlier by the
 * server, with full language negotiation.
 */
export const prefixDefaultLang: RedirectFunction = ({ url, queryParams, fragment }) =>
  inject(Router).createUrlTree(['/', DEFAULT_LANG, ...url.map((segment) => segment.path)], {
    queryParams,
    fragment: fragment ?? undefined,
  });
