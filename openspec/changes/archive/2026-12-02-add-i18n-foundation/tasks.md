# Tasks

## 1. Spike

- [x] 1.1 Verify whether `ng serve` runs the Express middleware from `src/server.ts` (add a temporary header in a middleware and check the response), and whether a 302 and a 404 status set from the server survive on the App Hosting backend; record the findings in design.md (Risks) and pick the e2e target (`ng serve` or the built `serve:ssr:calculon`) accordingly. Remove the temporary code

## 2. Translation core

- [x] 2.1 Add `languages.ts` (supported languages, default, `isSupportedLang`) and the `en`/`it` dictionaries with the `Dictionary` and `TranslationKey` types; verify that `ng build` fails when a key is removed from `it.ts` or a non-existent key is used, and passes otherwise
- [x] 2.2 Implement the `I18n` service (`lang` signal, `use()` with a dynamic import and cache for `it`, `translate()` with `{param}` interpolation, plural selection via `Intl.PluralRules` and runtime fallback to English then to the key); verify Vitest tests for both languages, parameters (including HTML-like values kept as text), `one`/`other` plurals, fallback and the caching of `use()`
- [x] 2.3 Implement the `t` pipe; verify Vitest tests that it translates, interpolates and updates the rendered text when `lang` changes

## 3. Routing and pages

- [x] 3.1 Add the `:lang` route with the `canMatch` guard and the dictionary resolver, the top-level `**` redirect that prefixes `en`, and the `RootPage` (translated `h1` and sentence); replace `app.html` with `<router-outlet />` and delete the placeholder. Verify Vitest tests for the guard (en, it, EN, fr), the resolver calling `use()` and the root page rendering in both languages
- [x] 3.2 Add `NotFoundPage` (translated `h1`, sentence and link to `/:lang`) as the `**` child of `:lang`, setting status 404 through `RESPONSE_INIT`; verify Vitest tests for content in both languages and that the status is set when `RESPONSE_INIT` is provided
- [x] 3.3 Rewrite `app.routes.server.ts`: prerender `:lang` with `getPrerenderParams` returning `en` and `it`, and render `:lang/**` and `**` on the server; verify that `ng build` outputs prerendered `en/index.html` and `it/index.html` with Italian text and no translation keys in the latter

## 4. Negotiation and preference

- [x] 4.1 Implement `pickLanguage` and `localizedRedirect` as pure functions; verify Vitest tests covering every scenario of the "Language negotiation" and "case-normalized" requirements, plus q-values, region subtags, invalid cookie values and query preservation
- [x] 4.2 Add the redirect middleware in `src/server.ts` after `express.static` and before the Angular handler, with `Vary: Accept-Language, Cookie` and `Cache-Control: private, no-store` on redirects; verify with the built server (`curl -i`) that `/` with `Accept-Language: it` returns 302 to `/it` and that `/favicon.ico` isn't redirected
- [x] 4.3 Implement the browser-only `LanguagePreference` service that writes the `lang` cookie (attributes per design); verify Vitest tests that it writes the expected cookie in the browser platform and does nothing on the server platform
- [x] 4.4 Let the locally built server accept `localhost`: set `NG_ALLOWED_HOSTS=localhost` in the `serve:ssr:calculon` script, without adding hosts to angular.json or apphosting.yaml; verify with `npm run serve:ssr:calculon` that `/en`, `/it` return 200, `/en/does-not-exist` returns 404, and a foreign `Host` still returns 400

## 5. Switcher, document language and alternates

- [x] 5.1 Implement `LanguageSwitcher` (translated `nav` label, two links with `lang`, `hreflang`, self-named labels, `aria-current` on the current language, same path under the other prefix, cookie written on click) and place it on `RootPage` and `NotFoundPage`; verify Vitest tests for link targets on a nested URL, `aria-current` and the call to `LanguagePreference`
- [x] 5.2 Implement the document-language effect that sets `html lang` and maintains the three `hreflang` alternate links; verify Vitest tests for both languages and for a language change updating the existing elements rather than adding new ones

## 6. E2E tests

- [x] 6.1 Add Playwright tests for negotiation and URLs: `/` with Italian, German and no `Accept-Language` (set via `extraHTTPHeaders`), saved choice beating the browser language, missing prefix keeping path and query, `/fr/...` ending on the 404, `/IT/...` normalized, `/en` served in English with an Italian browser; verify they pass on all configured projects
- [x] 6.2 Add Playwright tests for pages: `/it` HTML fetched without JavaScript contains Italian text and `lang="it"` and the alternate links, no hydration warning in the console on `/it`, keyboard switching from `/en` to `/it` without a full reload and with `html lang` updated, 404 status and content on `/en/does-not-exist` and `/it/does-not-exist` with the link back home; verify they pass on all configured projects
- [x] 6.3 Turn the `test.fixme` AXE test in `e2e/app.spec.ts` into AXE runs on `/en`, `/it`, `/en/does-not-exist` and `/it/does-not-exist`; update the existing title test to load `/en`. Verify zero violations on all configured projects

## 7. Final verification

- [x] 7.1 Run `ng test`, `ng build` and the full Playwright suite and confirm everything passes; with the built server, check `/` → `/it` → switch to English → `/` → `/en` by hand in a browser
- [x] 7.2 Run `openspec validate add-i18n-foundation --strict` and confirm it passes

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
