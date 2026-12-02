# Design

## Context

See proposal.md - Why. Current state: Angular 22 with SSR, `outputMode: "server"`, an Express entry point in `src/server.ts` (static files, then `AngularNodeAppEngine`), every route prerendered via `'**' → RenderMode.Prerender`, no routes, and the Angular placeholder in `app.html`. Requirements are in `specs/localization` and `specs/not-found-page`.

## Goals / Non-Goals

**Goals:**
- Typed translations: a missing or misspelled key, or a dictionary that doesn't match the English one, is a compile error.
- Prerendered pages per language whose HTML equals the first client render.
- Language choice that is stateless on the server (cookie and request headers only).

**Non-Goals:**
- Translated slugs (`/it/finanza/...`), number/currency/date formatting, a translation management platform, more languages.
- The page layout, the welcome page content and the translated document title, which belong to `add-layout-shell`.

## Decisions

### 1. Custom translation service with TypeScript dictionaries

```
src/app/i18n/
  languages.ts       SUPPORTED = ['en', 'it'] as const; type Lang; DEFAULT = 'en'
  dictionaries/en.ts export const en = { home: { title: '...' }, ... } as const
                     export type Dictionary = DeepStringShape<typeof en>
  dictionaries/it.ts export const it: Dictionary = { ... }
  keys.ts            type TranslationKey = dotted paths of Dictionary leaves
  i18n.ts            I18n service
  translate.pipe.ts  `t` pipe (impure, caches its last result per key, params and lang)
```

`Dictionary` maps every leaf of `en` to `string` or to a plural object `{ one: string; other: string }`, so `it.ts` must have exactly the same keys. `TranslationKey` is a template-literal union of dotted paths, so `translate('shel.skipLink')` doesn't compile.

The `I18n` service (`@Service`) exposes:
- `lang: Signal<Lang>`
- `use(lang): Promise<void>`, which loads the dictionary if needed and then sets `lang`
- `translate(key, params?): string`
- `translations(key, params?)`, a computed signal for TypeScript consumers that must react to language changes.

`en` is imported statically (it is both the default and the fallback). `it` is loaded with `import('./dictionaries/it')` and cached in the service. A missing key can't happen at compile time. If one ever slips through at runtime (bad cast), `translate` falls back to English and then to the key, and logs it in dev mode.

Interpolation replaces `{name}` with `String(value)`. The result is always plain text, bound with interpolation, never `innerHTML`. Plural objects are selected with `new Intl.PluralRules(lang).select(count)`, falling back to `other`.

The pipe has to update on language change. Reading the `lang` signal inside `transform` marks the view dirty, but a pure pipe is memoized on its arguments and would keep returning the old text (verified by the unit test during implementation). So the pipe is `pure: false` and caches its last result, recomputing only when the key, the params object or `lang` changes. Object literals passed as params in templates are memoized by Angular, so the cache holds across checks. A unit test covers the update.

*Alternatives considered*: Transloco and ngx-translate (JSON + HTTP loader + TransferState for SSR; keys only checked at runtime) and `@angular/localize` (one build per locale). Rejected in exploration; see proposal.

### 2. Routing

```
routes:
  ':lang'  canMatch: isSupportedLang (lower-case en|it)
           resolve:  { _: (route) => inject(I18n).use(route.params.lang) }
           children:
             ''   -> RootPage      (loadComponent)
             '**' -> NotFoundPage  (loadComponent)
  '**'     -> redirectTo: fn that prefixes DEFAULT ('/en/<url>')   (in-app fallback only)

serverRoutes:
  ':lang'      RenderMode.Prerender, getPrerenderParams -> [{lang:'en'},{lang:'it'}]
  ':lang/**'   RenderMode.Server   (not-found, status 404)
  '**'         RenderMode.Server
```

The resolver awaits `use()`, so on both the server and the browser the dictionary is loaded before the page renders. During hydration the initial navigation runs the same resolver before the first client render, so the text matches the prerendered HTML. A test asserts no hydration mismatch.

The top-level `'**'` only matters for in-app navigation to an unprefixed URL. HTTP requests never reach it, because the middleware (Decision 3) redirects them first.

`NotFoundPage` injects `RESPONSE_INIT` (null in the browser) and sets `status = 404`.

### 3. Language negotiation as Express middleware

Pure functions in `src/app/i18n/negotiation.ts` (no Angular, no Node APIs, unit-testable):

```
pickLanguage(cookieValue?, acceptLanguage?) -> Lang
   cookie valid?                       -> cookie
   Accept-Language parsed by q-value,
   primary subtag matched (it-IT->it)  -> first supported
   else                                -> 'en'

localizedRedirect(pathWithQuery, lang) -> string | null
   first segment lower-case en|it      -> null (serve as is)
   first segment en|it other case      -> '/<lower>/<rest>'
   otherwise                           -> '/<lang>' + path (+ query), '/' -> '/<lang>'
```

In `server.ts`, a middleware placed **after** `express.static` (so asset requests never get redirected) and **before** the Angular handler calls these functions and answers with `res.redirect(302, target)`. It sets `Vary: Accept-Language, Cookie` so caches don't serve one user's redirect to another.

*Alternative considered*: a redirect route with `RenderMode.Server` inside Angular. Rejected because it renders the app just to redirect, its behavior on App Hosting (302 vs meta refresh) is less certain, and a plain middleware is simpler to test.

### 4. Remembering the choice

Cookie `lang=<en|it>`, `Path=/`, `Max-Age=31536000`, `SameSite=Lax`, `Secure` on HTTPS. It isn't `HttpOnly`, because the browser writes it. It's a strictly necessary preference cookie set only by an explicit user action, so no consent banner is needed.

A browser-only `LanguagePreference` service writes the cookie through the injected `DOCUMENT`, guarded by `isPlatformBrowser`. The switcher calls it on click.

### 5. LanguageSwitcher

`<nav aria-label>` (translated) with a `<ul>` of two `routerLink` anchors. Each has `[attr.lang]` and `[attr.hreflang]`, `aria-current="true"` on the current language, and the label in its own language ("English", "Italiano", which aren't dictionary entries because they never change). The target is the current URL with its first segment replaced, computed from `Router.url` through a signal from `NavigationEnd`. Server and browser compute the same value.

### 6. Document language and alternates

A `DocumentLanguage` effect (registered in app config) reacts to `lang` and the current URL. Through the injected `DOCUMENT` it sets `documentElement.lang` and maintains three `<link rel="alternate">` elements in `head` (identified by a data attribute and updated in place). The `DOCUMENT` API works in both prerender and browser, so it needs no platform check. The alternate hrefs are root-relative, because the production origin isn't configured yet (see Open Questions).

### 7. Root page scaffolding

`RootPage` replaces the placeholder: an `h1`, one sentence and the `LanguageSwitcher`, all translated. `add-layout-shell` turns it into `Home` and moves the switcher into the header. `app.html` becomes just `<router-outlet />`.

### Server vs browser

| Part | Server | Browser |
|---|---|---|
| Negotiation and 302/case redirects | yes (Express middleware) | no |
| `:lang` guard and resolver, dictionary load | yes | yes (initial hydration and later navigations) |
| Translated rendering, `html lang`, alternates | yes (prerender, and server render for 404) | yes (after language switch) |
| 404 status | yes (`RESPONSE_INIT`) | no |
| Writing the `lang` cookie | no | yes (`LanguagePreference`, platform-guarded) |

## Risks / Trade-offs

- [`ng serve` may not run custom Express middleware, so redirects would only work in the production server] → Spike task: verify that the dev server uses `reqHandler` from `server.ts`. If it doesn't, run the redirect e2e tests against `serve:ssr:calculon` after a build.
  - *Spike finding (local)*: `ng serve` does use `reqHandler` from `server.ts`. A middleware header and a 302 came through, and with the change in place `ng serve` returns the language redirects, the 404 status from `RESPONSE_INIT` and Italian server-rendered HTML. Vite serves assets before the middleware runs. The e2e suite therefore stays on `ng e2e` (`ng serve`), in both the development and production configurations.
  - *Spike finding (App Hosting, 2026-12-02, after the first rollout)*: the default domain returns the 302 redirects with their `Cache-Control` and `Vary` headers, 200 for the prerendered `/en` and `/it`, and 404 for `/en/does-not-exist` and `/it/does-not-exist`. Statuses set by the server survive the App Hosting layer.
- [The built server rejects with 400 every request whose `Host` isn't allowed. `security.allowedHosts` in angular.json is empty, so even `localhost` is refused when the server runs locally. This predates the change, but now `/en`, `/it` and the not-found pages all go through the Angular engine] → The `serve:ssr:calculon` script sets `NG_ALLOWED_HOSTS=localhost` (POSIX syntax, which fits the devcontainer and CI). `localhost` isn't added to angular.json, so production doesn't accept it. For production, nothing is set on purpose. For Angular v22, Firebase's App Hosting FAQ says only that the first build on a new backend can return 400 and a second build fixes it, which suggests App Hosting supplies the allowed host itself. Setting `NG_ALLOWED_HOSTS` in apphosting.yaml could override that. Verified on the first rollout: no request returned 400, so App Hosting does supply the allowed host itself.
- [On App Hosting, a CDN layer could cache the 302 from `/`] → `Vary: Accept-Language, Cookie` plus `Cache-Control: private, no-store` on redirects. Verify on the deployed backend.
- [The pipe not updating on language change, or a hydration mismatch from the async `it` load] → Unit test for the pipe's reactivity; e2e test checking the console for hydration warnings on `/it`.
- [Dictionaries grow in one file per language] → Split by feature later (`dictionaries/en/catalog.ts`) composed into one object; types don't change.
- [`DeepStringShape` / dotted-path types slow the compiler on huge dictionaries] → Not an issue at this size; revisit if type-check time grows.

## Migration Plan

`/` stops rendering and starts redirecting. Nothing is public yet, so no redirects are needed for old URLs. Rollback means reverting the change.

## Open Questions

- The production origin, for absolute `hreflang` URLs. Root-relative URLs work for now, and switching to absolute ones later is a configuration value.
