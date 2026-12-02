/*
 * Language negotiation for HTTP requests. Pure functions with no Angular or
 * Node dependency, used by the server middleware in `src/server.ts`.
 */
import { DEFAULT_LANG, isSupportedLang, type Lang } from './languages';

/** Name of the cookie holding the user's explicit language choice. */
export const LANG_COOKIE = 'lang';

/**
 * Language for a request without a language prefix: the saved choice if valid,
 * else the best supported match of `Accept-Language`, else the default.
 */
export function pickLanguage(cookieValue?: string, acceptLanguage?: string): Lang {
  if (isSupportedLang(cookieValue)) {
    return cookieValue;
  }
  return preferredLanguages(acceptLanguage ?? '').find(isSupportedLang) ?? DEFAULT_LANG;
}

/**
 * Where to redirect a request for `pathWithQuery` (e.g. `/a/b?x=1`), or null
 * when it already starts with a supported language in lower case.
 * A supported language in another case is lower-cased; any other path is
 * prefixed with `lang`. The query string is kept.
 */
export function localizedRedirect(pathWithQuery: string, lang: Lang): string | null {
  const queryStart = pathWithQuery.indexOf('?');
  const path = queryStart === -1 ? pathWithQuery : pathWithQuery.slice(0, queryStart);
  const query = queryStart === -1 ? '' : pathWithQuery.slice(queryStart);
  const [, first = '', ...rest] = path.split('/');

  if (isSupportedLang(first)) {
    return null;
  }
  const lowerFirst = first.toLowerCase();
  if (isSupportedLang(lowerFirst)) {
    return ['', lowerFirst, ...rest].join('/') + query;
  }
  return (path === '/' || path === '' ? `/${lang}` : `/${lang}${path}`) + query;
}

/** Value of cookie `name` in a `Cookie` request header. */
export function readCookie(cookieHeader: string | undefined, name: string): string | undefined {
  for (const pair of (cookieHeader ?? '').split(';')) {
    const separator = pair.indexOf('=');
    if (separator !== -1 && pair.slice(0, separator).trim() === name) {
      return pair.slice(separator + 1).trim();
    }
  }
  return undefined;
}

/** Primary subtags of `Accept-Language`, lower-cased, best first; q=0 excluded. */
function preferredLanguages(header: string): string[] {
  return header
    .split(',')
    .map((entry, index) => {
      const [tag = '', ...parameters] = entry.trim().split(';');
      const qParameter = parameters.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const q = qParameter === undefined ? 1 : Number(qParameter.slice(2));
      return { primary: tag.trim().split('-')[0]?.toLowerCase() ?? '', q, index };
    })
    .filter(({ primary, q }) => primary !== '' && primary !== '*' && Number.isFinite(q) && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map(({ primary }) => primary);
}
