# Proposal

## Why

Every user-facing text in Calculon must be available in English and Italian, but the app has no translation mechanism, no language in its URLs and still shows the Angular placeholder, which fails AXE. The layout shell and every future calculator depend on a translation foundation that works with prerendering, so it must come first.

## What Changes

- Add a language prefix to every page URL (`/en/...`, `/it/...`); slugs after the prefix are the same in every language.
- Redirect requests without a supported language prefix (including `/`) to the same path under the best language: the user's saved choice, else the browser's preferred language, else English. Normalize upper-case prefixes (`/EN/...` → `/en/...`).
- Add a runtime translation service with typed dictionaries (English is the source, Italian must match it at compile time), a template pipe, parameter interpolation and plural forms.
- Keep `<html lang>` in sync with the page language and add `hreflang` alternate links for every page.
- Add a language switcher (two links, each language named in itself) that keeps the current page and remembers the user's choice.
- Replace the Angular placeholder with a minimal translated page at each language root, holding the language switcher. This is scaffolding: its content is specified by the `home-page` capability in `add-layout-shell`, which turns it into the welcome page.
- Add a translated "page not found" page returned with HTTP status 404.
- **BREAKING** (URLs only, nothing is published yet): `/` no longer renders a page, it redirects.
- Re-enable the AXE e2e test, now that the placeholder is gone.

## Capabilities

### New Capabilities

- `localization`: supported languages, language-prefixed URLs, language negotiation and redirects, translated text, document language, alternate-language links and the language switcher.
- `not-found-page`: the page shown, with a 404 status, for any URL that does not match a page.

### Modified Capabilities

None.

## Impact

- Code: `src/server.ts` (language negotiation middleware), `src/app/app.routes.ts` (`:lang` route with guard and resolver, `**` not-found child), `src/app/app.routes.server.ts` (explicit prerender list per language; server rendering for not-found), new `i18n` folder (service, pipe, dictionaries, switcher), new minimal root page and not-found page, removal of the placeholder in `src/app/app.html`.
- Dependencies: none added.
- Tests: Vitest for the service, pipe, negotiation and redirect functions, guard, resolver and switcher; Playwright for redirects, switching, 404 and AXE.
- Hosting: relies on the App Hosting Node server for redirects and the 404 status; prerendered pages are unaffected.
- Downstream: `add-layout-shell` builds on the `:lang` route, the pipe, the switcher and the root page; `add-theming` places its toggle on the root page.
