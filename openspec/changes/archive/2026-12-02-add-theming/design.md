# Design

## Context

See proposal.md - Why. Current state: Tailwind v4 imported in `src/styles.css` with no theme, and pages prerendered by Angular SSR. After `add-i18n-foundation` there are a `RootPage` and a `NotFoundPage` under `:lang`, a `t` pipe with typed keys, and the `html` element carries `lang`. Requirements are in `specs/color-theme`.

Because pages are prerendered, the server sends the same HTML to everyone and can't know a stored preference. The theme therefore has to be applied in the browser before the first paint, outside Angular's rendering.

## Goals / Non-Goals

**Goals:**
- Components use semantic tokens only (`bg-surface`, `text-text-muted`), so a component needs no dark-specific classes and passes contrast in both themes.
- No flash and no hydration mismatch.

**Non-Goals:**
- Brand identity work (logo and wordmark belong to `add-layout-shell`), custom fonts, high-contrast or reduced-motion themes, per-component color variants.

## Decisions

### 1. Tokens and palette (slate + teal)

| Token | Light | Dark | Use |
|---|---|---|---|
| `surface` | white | slate-950 | page background |
| `surface-raised` | slate-50 | slate-900 | sidebar, cards |
| `text` | slate-900 | slate-100 | body text |
| `text-muted` | slate-600 | slate-400 | secondary text |
| `accent` | teal-700 | teal-300 | links, active item, filled buttons |
| `accent-hover` | teal-800 | teal-200 | hover and pressed |
| `on-accent` | white | slate-950 | text on `accent` |
| `focus` | teal-700 | teal-300 | focus ring |
| `border` | slate-200 | slate-800 | decorative dividers |
| `border-control` | slate-500 | slate-400 | input and radio borders |

Lowest computed ratios: text pairs 5.15:1 (`accent` on light `surface-raised`) and control and focus pairs 4.55:1. Two border tokens exist because decorative dividers are exempt from WCAG 1.4.11, whereas control borders need at least 3:1 (slate-400 on white is only 2.63:1).

The tokens are declared in `@theme` (light values) using the Tailwind palette variables, and overridden for dark:

```css
@theme { --color-surface: var(--color-white); ... }
:root[data-theme='dark'] { --color-surface: var(--color-slate-950); ... }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) { /* same dark values: no-script fallback */ }
}
:root { color-scheme: light; }
:root[data-theme='dark'] { color-scheme: dark; }
@custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));
```

The dark values appear twice (attribute and media fallback). A unit test parses `styles.css` and asserts both blocks are identical, so they can't drift. A second unit test computes the contrast of every token pair from the table and enforces the thresholds in the spec. It reads the token values from the CSS, so changing a color in the CSS without the test noticing isn't possible.

*Alternative considered*: Tailwind's default `dark:` media variant only. Rejected because it can't honor a manual choice.

### 2. Pre-paint inline script

The script sits in `src/index.html` `<head>`, before the stylesheet link, as a few lines of plain ES5-safe JavaScript:

```
pref = 'system'
try { v = localStorage.getItem('theme'); if (v === 'light' || v === 'dark') pref = v } catch {}
dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
root.dataset.theme = dark ? 'dark' : 'light'
root.dataset.themePref = pref
```

It runs before Angular, and `<html>` is outside `<app-root>`, so the attributes can't cause a hydration mismatch.

Critical CSS inlining (Beasties) is disabled in the production build (`optimization.styles.inlineCritical: false`). Beasties keeps only rules that match the prerendered DOM, where `<html>` has no `data-theme`. It would drop the dark overrides and the media fallback from the inlined CSS and load `styles.css` asynchronously, so a dark user would see a light first paint. With inlining off, `styles.css` is render-blocking and small, so the first paint uses the full token set. Angular SSR keeps inline scripts from `index.html` in the prerendered output, and a task verifies this. There's no Content-Security-Policy today. If one is added, the script needs a hash, which design and tasks record as a constraint.

### 3. ThemeService (browser only)

`ThemeService` (`@Service`) holds `preference: Signal<'system' | 'light' | 'dark'>` and `resolved: Signal<'light' | 'dark'>`. On the server it stays at `system`/`light` and does nothing. In the browser it initializes inside `afterNextRender`:
- It reads `html[data-theme-pref]`, the source of truth already computed by the script, so it doesn't read storage twice.
- It subscribes to `matchMedia('(prefers-color-scheme: dark)')` change events, which are applied only while the preference is `system`. It unsubscribes through `DestroyRef`.

`setPreference(p)` writes `localStorage` (in try/catch; on failure it continues in memory only) and updates `html[data-theme]` and `html[data-theme-pref]` through the injected `DOCUMENT`. The browser APIs (`localStorage`, `matchMedia`) sit behind a small injectable `BrowserTheme` adapter so tests can fake them.

### 4. ThemeToggle

```html
<fieldset>
  <legend>{{ 'theme.label' | t }}</legend>        <!-- may be visually styled inline -->
  <label><input type="radio" name="theme" value="system"> {{ 'theme.system' | t }}</label>
  <label><input type="radio" name="theme" value="light">  {{ 'theme.light'  | t }}</label>
  <label><input type="radio" name="theme" value="dark">   {{ 'theme.dark'   | t }}</label>
</fieldset>
```

Native radios provide arrow-key navigation, a single tab stop and the group semantics, so there's no custom ARIA. The segmented look is pure CSS on the labels (`has-[:checked]` for the selected segment, `focus-within` ring with the `focus` token). Each radio's `checked` is bound to `preference()`, and `change` calls `setPreference`. The radio group's `name` comes from an input (default `theme`): the layout renders two toggles (header and drawer) and passes them different names. A module-level counter would also give unique names, but the order of increments isn't guaranteed to be the same in prerender and in the browser, which risks a hydration mismatch.

Hydration: the server renders System checked. In the browser, `preference` updates after hydration, so a saved Light or Dark choice moves the checked radio once. Colors are already correct from the script. Only the radio state changes, and the DOM structure stays the same, so there's no mismatch.

Placement: on `RootPage` and `NotFoundPage` next to the `LanguageSwitcher`. `add-layout-shell` moves it into the header and drawer.

### Server vs browser

| Part | Server (prerender) | Browser |
|---|---|---|
| CSS tokens, dark overrides, no-script fallback | shipped in CSS | applied by the browser |
| Pre-paint script | shipped verbatim in HTML | runs before first paint |
| `ThemeService` | inert (`system`/`light`) | initialized after first render; storage, `matchMedia` |
| `ThemeToggle` markup | rendered, System checked | updated to the saved preference; handles changes |

## Risks / Trade-offs

- [The checked radio changes once after hydration for users with a saved Light/Dark choice] → Accepted; the colors are already correct and the change is immediate. Alternative (no radio checked on the server) is worse for no-JS users.
- [A click on the toggle before hydration finishes] → Angular hydration event replay replays it. A task verifies replay is enabled in `provideClientHydration`.
- [Duplicated dark values in CSS] → The unit test asserts that the two blocks are identical.
- [A future CSP blocks the inline script] → Documented. Add a hash when a CSP is introduced.
- [Teal accent's lower margin (5.15:1) limits lighter variants] → Tokens for any new state must pass the contrast unit test before use.

## Migration Plan

No migration. Rollback means reverting; pages fall back to Tailwind defaults.
