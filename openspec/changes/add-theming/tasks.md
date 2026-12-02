# Tasks

Prerequisite: `add-i18n-foundation` is implemented and merged before starting.

## 1. Tokens and CSS

- [ ] 1.1 Define the ten tokens in `src/styles.css` (`@theme` light values, `:root[data-theme='dark']` overrides, identical `prefers-color-scheme` fallback for `:root:not([data-theme])`, `color-scheme` per theme, `dark` custom variant); verify `ng build` succeeds and classes such as `bg-surface` and `text-text-muted` resolve to the token values in the built CSS
- [ ] 1.2 Add a Vitest test that parses `src/styles.css`, resolves each token's light and dark value to sRGB and asserts the contrast thresholds of the "Accessible palette" requirement (text and accent on both surfaces ≥ 4.5:1, `on-accent` on `accent` and `accent-hover` ≥ 4.5:1, `focus` and `border-control` on both surfaces ≥ 3:1); verify it fails when a token is changed to a failing color
- [ ] 1.3 Add a Vitest test that asserts the dark override block and the media fallback block declare the same tokens with the same values; verify it fails when one value is changed in only one block

## 2. Pre-paint script

- [ ] 2.1 Add the inline script in `src/index.html` `<head>` before the stylesheet, reading `localStorage` in try/catch and setting `data-theme` and `data-theme-pref` on `html`; verify the prerendered `dist/.../en/index.html` still contains the script before the stylesheet link
- [ ] 2.2 Add a comment next to the script noting that a future Content-Security-Policy must include its hash; verify the comment is present in the source

## 3. Theme service

- [ ] 3.1 Implement the `BrowserTheme` adapter (storage get/set with try/catch, `matchMedia` subscription) and `ThemeService` (`preference`, `resolved`, `setPreference`, initialization in `afterNextRender` from `html[data-theme-pref]`, `matchMedia` changes applied only in System, cleanup on destroy, inert on the server); verify Vitest tests with a fake adapter for: initial read, each `setPreference` value updating both `html` attributes, OS change applied in System and ignored in Light/Dark, storage failure falling back to memory, and no browser API calls on the server platform

## 4. Theme toggle

- [ ] 4.1 Add the `theme.label`, `theme.system`, `theme.light` and `theme.dark` keys to the `en` and `it` dictionaries; verify `ng build` succeeds (both dictionaries must match)
- [ ] 4.2 Implement `ThemeToggle` (fieldset, legend, three native radios with translated text, `name` input, `checked` bound to `preference()`, `change` calling `setPreference`, segmented styling with `has-[:checked]` and a `focus-within` ring using the `focus` token); verify Vitest tests for labels in both languages, the checked radio following `preference`, a change calling `setPreference`, and two instances with different names not interfering
- [ ] 4.3 Place `ThemeToggle` on `RootPage` and `NotFoundPage` next to the `LanguageSwitcher`, and confirm hydration event replay is enabled in `provideClientHydration`; verify both pages render the toggle in `ng build` output

## 5. E2E tests

- [ ] 5.1 Add Playwright tests for preference behavior: dark OS with no saved choice (`colorScheme: 'dark'`) gives the dark theme with System checked; choosing Light on a dark OS gives the light theme; choosing Dark persists across reload and navigation to `/it`; in System, `page.emulateMedia({ colorScheme })` switches the theme live; keyboard Tab plus Right arrow selects Light; Italian labels on `/it`; computed `color-scheme` is `dark` in the dark theme. Verify they pass on all configured projects
- [ ] 5.2 Add Playwright tests for edge cases: a saved Dark preference on a light OS, where the background color read in an `addInitScript`-registered `DOMContentLoaded` handler (before Angular boots) is already the dark `surface`; JavaScript disabled with a dark OS gives the dark theme; storage blocked (init script making `localStorage` throw) still lets the user switch theme without console errors. Verify they pass on all configured projects
- [ ] 5.3 Extend the AXE tests to run on `/en`, `/it` and `/en/does-not-exist` with the light and the dark theme; verify zero violations on all configured projects

## 6. Final verification

- [ ] 6.1 Run `ng test`, `ng build` and the full Playwright suite and confirm everything passes with no hydration warnings in the console; manually reload `/en` with a saved Dark preference on a light OS in Chrome, Firefox and Safari and confirm no visible flash
- [ ] 6.2 Run `openspec validate add-theming --strict` and confirm it passes

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
