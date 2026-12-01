# Tasks

Prerequisites: `add-i18n-foundation` and `add-theming` are implemented and merged before starting.

## 1. E2E fixture setup

- [ ] 1.1 Add an `e2e` build configuration (and matching `serve` and `e2e` targets) in `angular.json` that uses `fileReplacements` to swap the catalog constant and the calculator child routes for fixtures: category "Finance" with two dummy calculator pages, each with an `h1` and a translated title key, in both languages. Verify `ng build --configuration e2e` succeeds and that the production build output contains no fixture strings

## 2. Calculator catalog

- [ ] 2.1 Add the catalog model types, the `CATALOG` injection token (empty by default) and the `Catalog` service exposing non-empty categories and the category for a given path; verify Vitest unit tests cover empty catalog, empty-category filtering and path lookup
- [ ] 2.2 Implement `CatalogNav` with the disclosure pattern (button with `aria-expanded`/`aria-controls`, links via `routerLink` under the current language, `aria-current="page"` and a non-color active marker, translated `nav` label); verify Vitest component tests cover toggle state, links pointing to `/en/...` and `/it/...`, and `aria-current` on the active link
- [ ] 2.3 Seed the expanded state from the current URL and expand the new route's category on navigation without collapsing others; verify Vitest tests for direct load and navigation, and confirm no hydration mismatch warning in the console when loading a fixture calculator URL
- [ ] 2.4 Add the translated empty-state message, shown when there are no categories; verify a Vitest test for the empty catalog in both languages
- [ ] 2.5 Add Playwright e2e tests for the catalog: keyboard-only path (Tab to "Finance", Enter, Tab to the calculator, Enter, calculator page shown), active calculator expanded and marked on direct load, Italian labels and links, and AXE with one category expanded and one collapsed; verify they pass on all configured projects

## 3. Layout shell

- [ ] 3.1 Add the inline SVG wordmark component using `currentColor`, wrapped in a link to `/:lang` with the accessible name "Calculon"; verify a Vitest test for the link target in both languages and the accessible name
- [ ] 3.2 Implement `Layout` with the skip link, header (wordmark, `LanguageSwitcher`, `ThemeToggle` from `lg`), `aside` sidebar from `lg`, `main#main` with `tabindex="-1"` and `<router-outlet>`, and a footer with copyright and a source link; all strings use translation keys in both language files. Verify Vitest tests for the landmarks and for the skip link focusing `main`
- [ ] 3.3 Rewire `app.routes.ts` so `:lang` renders `Layout` with the lazy `Home` child, moving the minimal page from `add-i18n-foundation` into `Home` (`h1` and intro sentence, title key) and removing the switcher and toggle from it; verify `ng build` succeeds and `/en` and `/it` prerender with the shell
- [ ] 3.4 Implement the drawer: menu button (`lg:hidden`, translated name, `aria-expanded` bound to the open signal), `<dialog>` opened with `showModal()` from the click handler containing a close button, `CatalogNav` and `ThemeToggle`; keep the signal in sync on the `close` event and close on `NavigationEnd`. Verify Vitest tests for open, close, the Escape-driven `close` event and closing on navigation
- [ ] 3.5 Implement focus after in-app navigation (skip the first navigation; focus `h1` in `main`, else `main`; run after the drawer closes), browser-only via `afterNextRender`; verify Vitest tests for first load (no focus change), later navigation (`h1` focused) and the fallback to `main`
- [ ] 3.6 Implement the translating `TitleStrategy` (`<Page> - Calculon`, home → `Calculon`, re-applied on language change) and register it in `app.config.ts`; verify Vitest tests for home, a titled page, a language change, and that the prerendered `/it` HTML contains the Italian title
- [ ] 3.7 Add a Vitest test that every translation key used by the shell, catalog and home page exists in both the English and Italian files; verify it fails when a key is removed from one file
- [ ] 3.8 Add Playwright e2e tests for the shell: landmarks on `/en`; header and footer persist across navigation; skip link is the first tab stop and moves focus to `main`; at 1280px sidebar and toggle visible with no menu button; at 375px drawer closed by default, opens with focus inside, keeps focus while open, closes with Escape, the close button and a link (focus returns to the menu button, or moves to the new `h1` after navigation); no horizontal scroll at 320px; `h1` focused after navigation and not on first load; document titles in English and Italian; Italian shell strings. Verify they pass on all configured projects
- [ ] 3.9 Replace the `test.fixme` AXE test in `e2e/app.spec.ts` with AXE runs on `/en` and `/it` for light and dark schemes (`colorScheme` emulation), 375px and 1280px, drawer closed and open; also check that every focusable shell element shows a visible focus indicator. Verify zero violations on all configured projects

## 4. Final verification

- [ ] 4.1 Run `ng test`, `ng build` and the full Playwright suite against the `e2e` configuration and confirm everything passes with no hydration warnings in the browser console
- [ ] 4.2 Manually check the prerendered `/en` and `/it` with only the keyboard at 320px, 768px and 1280px in both color schemes, and with a screen reader (VoiceOver or NVDA) for the drawer and catalog announcements; record the results in the PR description
- [ ] 4.3 Run `openspec validate add-layout-shell --strict` and confirm it passes

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
