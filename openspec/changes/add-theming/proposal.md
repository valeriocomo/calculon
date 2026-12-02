# Proposal

## Why

Calculon has no visual foundation: no colors beyond Tailwind defaults and no dark mode. The layout shell and every calculator need one set of colors that meets WCAG AA contrast in both light and dark, and follows the user's choice without a flash of the wrong theme on prerendered pages. Defining it once, before any real UI, avoids checking contrast component by component.

## What Changes

- Add ten semantic color tokens (surfaces, text, accent and its states, focus, borders) with a neutral slate + teal palette, defined for light and dark and checked for AA contrast.
- Apply the theme before the first paint with a small inline script, based on the user's saved choice or, by default, the operating system's color scheme; fall back to the system scheme when scripts don't run.
- Add a theme preference with three states (System, Light, Dark), saved in the browser and kept in sync with operating-system changes while System is selected.
- Add a theme toggle: a labeled group of three radio options with visible translated text, placed on the root and not-found pages next to the language switcher (moved into the shell by `add-layout-shell`).
- Make native controls and scrollbars and Tailwind's `dark:` variant follow the active theme.
- Extend the AXE e2e tests to both color schemes.

Prerequisite: `add-i18n-foundation` (translation pipe for the toggle labels, root and not-found pages to host the toggle).

## Capabilities

### New Capabilities

- `color-theme`: the color palette and its contrast guarantees, the light/dark/system preference, how it is applied without a flash and remembered, and the toggle that changes it.

### Modified Capabilities

None.

## Impact

- Code: `src/styles.css` (tokens, dark overrides, fallback, `color-scheme`, `dark` variant), `src/index.html` (inline pre-paint script), new `theme` folder (service, toggle), new keys in the `en`/`it` dictionaries, toggle placed on `RootPage` and `NotFoundPage`.
- Dependencies: none added.
- Tests: Vitest for the service and the toggle; Playwright for preference behavior, persistence, no flash and AXE in both schemes.
- Downstream: `add-layout-shell` uses the tokens and moves the toggle into the header and drawer.
