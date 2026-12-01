# Proposal

## Why

Calculon has no user-facing structure yet: the root component still renders the Angular placeholder, which fails AXE color-contrast and blocks the accessibility e2e test. Before any calculator can be added, the app needs a shell that every page renders inside, with a hierarchical catalog so users can find calculators on desktop, tablet and mobile.

## What Changes

- Add a routed `Layout` component, created by the router as the parent of every localized page (under the `:lang` route), hosting its own `<router-outlet>` for child pages.
- Add a header (wordmark linking to the localized home, language switcher, theme toggle on wide screens), a `<main>` content area and a minimal footer (copyright, link to the source repository).
- Add a calculator catalog: a static, typed registry of two levels (category > calculator), empty for now, and a catalog navigation built on the disclosure pattern, with an empty state.
- Show the catalog as a sticky sidebar from 1024px wide, and as a modal drawer (native `<dialog>`) opened by a menu button below that width; the theme toggle moves into the drawer on narrow screens.
- Add a skip link, landmarks, focus moved to the page heading after in-app navigation, and a translated document title for every page (`<Page> - Calculon`).
- Add an SVG wordmark that follows the theme colors.
- Turn the minimal page introduced by `add-i18n-foundation` into the lazy-loaded welcome `Home` child, and move the language switcher and theme toggle from that page into the shell.
- Extend the AXE e2e test (re-enabled by `add-i18n-foundation`) to the shell in both color schemes and at mobile and desktop widths.

Prerequisites (must be implemented first):

- `add-i18n-foundation`: `:lang` parent route with a not-found child, server-side language negotiation for unprefixed URLs, typed translation service and `t` pipe, `LanguageSwitcher` component, replacement of the Angular placeholder with a minimal root page, re-enabled AXE test.
- `add-theming`: semantic color tokens (AA in light and dark), pre-paint theme script, `ThemeService`, `ThemeToggle` component (System / Light / Dark).

## Capabilities

### New Capabilities

- `app-shell`: the layout every page renders inside: landmarks, header, footer, skip link, responsive sidebar/drawer behavior, focus management on navigation and document titles.
- `calculator-catalog`: the registry of calculators grouped into categories and the hierarchical navigation that exposes it.
- `home-page`: the welcome page shown at the localized root.

### Modified Capabilities

None.

## Impact

- Code: `src/app/app.routes.ts` (children of `:lang`), new `layout`, `catalog` and `home` feature folders, a custom `TitleStrategy` provider in `src/app/app.config.ts`, new keys in the typed `en` and `it` dictionaries.
- Tests: new Vitest unit tests for the catalog registry, catalog navigation, layout, title strategy and focus handling; new and extended Playwright e2e tests, including AXE checks.
- Dependencies: no new packages; relies on the translation service from `add-i18n-foundation` and on the tokens from `add-theming`.
- SSR: the shell is prerendered; drawer interaction and focus management run only in the browser.
