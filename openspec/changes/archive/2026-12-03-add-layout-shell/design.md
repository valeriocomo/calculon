# Design

## Context

See proposal.md - Why. The app is an Angular 22 SSR app with every route prerendered (`app.routes.server.ts`: `'**'` → `RenderMode.Prerender`), styled with Tailwind v4. This change starts from the state left by its prerequisites:

- `add-i18n-foundation`: server middleware that redirects unprefixed URLs to a negotiated language; the `':lang'` route (`canMatch` guard, dictionary resolver) with children `''` → `RootPage` and `'**'` → `NotFoundPage` (404); the `I18n` service (`lang` signal, `translate()`), the `t` pipe and typed `TranslationKey`s, so a key missing in either language is a compile error; a `LanguageSwitcher` component placed on `RootPage` and `NotFoundPage`.
- `add-theming`: ten semantic color tokens in `@theme`, meeting AA in light and dark (slate + teal): `surface`, `surface-raised`, `text`, `text-muted`, `accent`, `accent-hover`, `on-accent`, `focus`, `border` (decorative only) and `border-control` (for control outlines). Also a pre-paint script setting `html[data-theme]`, a browser-only `ThemeService`, and a `ThemeToggle` component: a segmented group of three native radios with visible translated text (System / Light / Dark, about 260px wide) and a `name` input, placed on `RootPage` and `NotFoundPage`.

Requirements are in `specs/app-shell`, `specs/calculator-catalog` and `specs/home-page`.

## Goals / Non-Goals

**Goals:**
- A layout that later calculators plug into by adding a registry entry and a lazy child route, with no change to the shell.
- Prerendered HTML identical to the first client render, at every viewport width.

**Non-Goals:**
- Search in the catalog, favorites, recently used calculators.
- More than two catalog levels.
- Any calculator page or calculator-specific layout (form + result).
- Language switching logic and theme logic (owned by the prerequisites; this change only places their components).

## Decisions

### 1. Layout is a routed parent under `:lang`

```
(unprefixed URLs: 302 by server middleware)      (add-i18n-foundation)
':lang' -> (canMatch guard, dictionary resolver) (add-i18n-foundation)
   ''   -> Layout                                (this change, eager)
      children:
        ''   -> Home          (loadComponent, title key 'home.title';
                               was RootPage)
        <future calculators, loadComponent, title key per page>
        '**' -> NotFoundPage  (from add-i18n-foundation, moved under
                               Layout, title key 'notFound.title')
```

`App` keeps its bare `<router-outlet>`. `Layout` is loaded eagerly because it renders on every page, while children are lazy. Making the shell a route, rather than putting it in `App`, lets a future page skip the shell by living outside this subtree.

*Alternative considered*: the layout at `''` wrapping `:lang`. Rejected because the shell's language-dependent links and strings would have to read the language from a descendant route.

### 2. Catalog registry: a static typed constant behind a service

```ts
interface CatalogCalculator { id: string; labelKey: string; path: string }
interface CatalogCategory   { id: string; labelKey: string; calculators: CatalogCalculator[] }
```

A `CATALOG` constant (initially `[]`) is provided through an injection token, and a `Catalog` service (`@Service`) exposes `categories` (non-empty categories only) and `findCategoryByPath(path)`. Tests and e2e fixtures replace the token to render a populated catalog without real calculators.

The paths are language-relative (`finance/mortgage`), and links are built as `['/', lang, ...path]` so they keep the current language.

*Alternative considered*: deriving the catalog from route `data`. Rejected because it couples the navigation to the router configuration and is harder to test in isolation.

### 3. Catalog navigation: disclosure pattern, rendered once per placement

`CatalogNav` renders a `<nav aria-labelledby>` with a `<ul>` of categories. Each category has a `<button aria-expanded aria-controls>` and a `<ul>` of `routerLink` anchors using `routerLinkActive` with `ariaCurrentWhenActive="page"`. The expanded state is a signal per instance, seeded with the category of the current URL. That URL is read through `Router` and is the same on the server and in the browser, so hydration matches. Following that initial seed, the user's toggles win. On navigation, the category of the new route is added to the expanded set and nothing is collapsed.

The active link gets `aria-current="page"` plus a left bar and bold weight, so the state doesn't rely on color alone.

`role="tree"` was not used: the APG recommends disclosure navigation for site menus, it requires no custom key handling, and screen-reader users expect links.

### 4. Sidebar vs drawer: CSS breakpoint, two placements, native `<dialog>`

```
Layout
 +- header: [menu button lg:hidden] [wordmark] [LanguageSwitcher] [ThemeToggle hidden lg:block]
 +- aside   hidden lg:block   -> CatalogNav (sidebar, sticky, own scroll)
 +- main#main tabindex=-1     -> <router-outlet>
 +- footer
 +- <dialog> (closed)         -> [close] CatalogNav, ThemeToggle
```

The two `ThemeToggle` instances get different `name` inputs (`theme-header`, `theme-drawer`), so their radio groups don't merge. The header has room for the toggle's roughly 260px from `lg` up, next to the wordmark and the switcher. Components use only the semantic tokens, never raw palette classes or `dark:` variants.

Which placement is visible depends only on CSS (`lg` = 1024px), so the server needs no knowledge of the viewport. The hidden sidebar is `display:none` and the closed dialog isn't rendered by the browser, so only one navigation landmark is ever exposed.

The drawer uses `<dialog>` with `showModal()`. The browser then provides the focus trap, makes the page behind it inert, closes on Escape (`cancel` event), puts the drawer in the top layer and returns focus to the opener. A small browser-only `Drawer` wrapper holds the `open` signal and calls `showModal()`/`close()` through a `viewChild` element reference. The calls happen in event handlers, never during render. The menu button's `aria-expanded` follows that signal, and the dialog's `close` event resets the signal so that Escape stays in sync. On `NavigationEnd` the drawer closes.

*Alternative considered*: a custom off-canvas panel. Rejected because it needs a hand-written focus trap and inert handling, which is more code and more AXE risk.

### 5. Focus management on navigation

An `afterNextRender`-gated listener on `Router.events` skips the first `NavigationEnd` and, on later ones, focuses the `h1` inside `main` (adding `tabindex="-1"` if needed), or `main` itself as the fallback. Focus moves after the drawer has closed, so the drawer's own focus return doesn't override it. The initial load doesn't move focus, so the skip link stays the first tab stop.

### 6. Document title

A custom `TitleStrategy` reads each route's `title` as a `TranslationKey`, translates it with `I18n.translate()` and sets `<key text> - Calculon`, or just `Calculon` for the home route. It also re-applies the title when the `I18n.lang` signal changes. It runs on the server (the prerendered `<title>` is correct) and in the browser.

### 7. Skip link and wordmark

The skip link is the first element of `Layout`, styled `sr-only focus:not-sr-only`, with `href="#main"`. A click handler also calls `main.focus()`, because fragment navigation alone doesn't reliably move focus in every browser.

The wordmark is an inline SVG component using `fill="currentColor"`, wrapped in a link with the accessible name "Calculon". It needs no `NgOptimizedImage`, because it's inline and not a static image file.

### Server vs browser

| Part | Server (prerender) | Browser only |
|---|---|---|
| Layout markup, header, footer, skip link | yes | hydrated |
| CatalogNav markup, initial expanded category, `aria-current` | yes (from URL) | hydrated, toggles |
| Document title | yes | updates on navigation and language change |
| Drawer `showModal()` / `close()` | no | yes (event handlers) |
| Focus after navigation | no | yes (`afterNextRender`-gated) |
| Sidebar vs drawer visibility | CSS only | CSS only |

## Risks / Trade-offs

- [The catalog nav is rendered twice (sidebar and dialog)] → Both instances are cheap, and only one is exposed at a time. Expanded state isn't shared between them, which is acceptable because the URL seeds both.
- [`<dialog>` focus return conflicts with the focus move after navigation] → Close the drawer first, then move focus in the navigation handler. An e2e test covers it.
- [The production catalog is empty, but several scenarios need a calculator page] → Unit tests provide a populated catalog through the injection token. For e2e, an `e2e` build configuration uses `fileReplacements` to swap in a fixture catalog plus fixture child routes (two dummy calculator pages with an `h1`). Production builds never include them.
- [Translation strings missing in Italian] → Already prevented by `add-i18n-foundation`: the `it` dictionary must match the `Dictionary` type and keys are typed, so a missing or misspelled key fails the build.
- [Sticky sidebar plus a long catalog on short screens] → The sidebar gets its own `overflow-y:auto` and a max height equal to the viewport minus the header.

## Migration Plan

No data or deployment migration. `RootPage` from `add-i18n-foundation` becomes `Home`, `NotFoundPage` moves under `Layout`, and the switcher and toggle move from those pages into the shell. Rollback means reverting the change; the prerequisites keep working on their own.

## Open Questions

- The exact URL of the source repository in the footer (configuration value; doesn't affect the design).
