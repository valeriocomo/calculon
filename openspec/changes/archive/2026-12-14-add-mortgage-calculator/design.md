# Design

## Context

See proposal.md - Why. Relevant current state:

- Routing: `:lang` → `Layout` → lazy children, with `CALCULATOR_ROUTES` spread from `src/app/catalog/content/routes.ts` (empty in production). Route `title`s are translation keys turned into `<page> - Calculon` by `TranslatedTitleStrategy`.
- Server rendering: `app.routes.server.ts` prerenders only `:lang` (the home pages); every other path under `:lang/**` is rendered per request (`RenderMode.Server`). Query strings therefore reach the server for calculator pages.
- Catalog content (`entries.ts`, `routes.ts`, `texts.ts`) is swapped for fixtures in the `e2e` build through `fileReplacements`. The fixture `finance/mortgage` route currently loads a dummy page whose `h1` is "Mortgage".
- i18n: the `I18n` service (`lang` signal, typed `TranslationKey`s, `{name}` interpolation, plurals), the `t` pipe, and the `en` / `it` dictionaries with a compile-time shape check.
- Shell: `focusContentAfterNavigation` focuses the `h1` after every `NavigationEnd` except the first; `Drawer` closes on every `NavigationEnd`. No `scrollPositionRestoration` is configured.
- The language switcher builds its links from `router.url` and keeps the query string.
- Existing modal pattern: native `<dialog>` with `showModal()` in `Drawer`, opened only from event handlers.

Requirements are in `specs/mortgage-engine`, `specs/mortgage-calculator` and `specs/app-shell`.

## Goals / Non-Goals

**Goals:**
- An engine that can be unit-tested with exact reference values and no Angular test bed.
- A page structure (engine → form state → summary / table) that the next calculators can copy.
- Locale number helpers reusable by every calculator.
- Prerendered/server HTML identical to the first client render.

**Non-Goals:**
- Italian purchase costs (imposta sostitutiva, notary, appraisal, insurance), TAEG, affordability, variable rates, extra payments, comparing offers.
- Payment dates or a start date for the schedule.
- Exporting or printing the schedule.
- A generic "calculator framework" abstraction: patterns are shared by example and small helpers, not a base class.

## Decisions

### 1. Feature layout

```
src/app/calculators/finance/mortgage/
  mortgage-engine.ts        pure: calculateMortgage(input) -> MortgageResult
  mortgage-engine.spec.ts
  mortgage-form.ts          form model, schema validation, URL <-> form mapping (pure helpers)
  mortgage-page.ts          routed page: h1, form, summary, reset, table button
  mortgage-summary.ts       payment / total interest / total repaid + live announcement
  amortization-dialog.ts    <dialog> + table
src/app/shared/numbers/
  locale-number.ts          parseLocaleNumber(text, lang), formatters for EUR / decimal / percent
```

The page is registered in the real `content/routes.ts` as `{ path: 'finance/mortgage', title: 'mortgage.title', loadComponent }` and in `content/entries.ts` under `finance`. Catalog labels ("Mortgage" / "Mutuo", "Finance" / "Finanza") go in `content/texts.ts`. Page texts go in a `mortgage` section of the main dictionaries, so they exist in both the production and the `e2e` builds.

### 2. Engine: a pure function in integer cents

```ts
type Frequency = 'monthly' | 'semiannual';
interface MortgageInput  { amount: number; annualRate: number; paymentCount: number; frequency: Frequency }
interface ScheduleRow    { index: number; payment: number; principal: number; interest: number; balance: number }
interface MortgageResult { payment: number; totalInterest: number; totalRepaid: number; schedule: readonly ScheduleRow[] }
```

- `calculateMortgage` is an exported function with no DI, no state and no I/O. A `@Service` wrapper is not needed. If a later consumer wants injection, a one-line service can delegate to it.
- Internally every amount is an integer number of cents: `P = round(amount * 100)`. The periodic rate is `i = annualRate / 100 / k` (k = 12 or 2).
- The payment is `R = round(P * i / (1 - (1 + i)^-n))`, or `round(P / n)` when `i = 0`. For each row, the interest is `round(D * i)` and the principal is `R - interest`. The last row takes `principal = D` and `payment = D + interest`.
- Rounding is half away from zero; all values are positive, so `Math.round` suffices.
- Totals are sums of integer cents. The output converts back to euros (`cents / 100`) once, at the boundary.
- The engine assumes valid input (validation belongs to the form) but throws a `RangeError` on non-finite or out-of-range input, so misuse fails loudly in tests.

The spec's reference values (554.60 / 33,103.24, 3,342.71 / 33,708.38, the 10,000,000 / 30 % / 480 case) were computed with exactly this algorithm. A different rounding order would change the cents, which is why the order is fixed here.

*Alternative considered*: computing in floating-point euros and rounding only for display. Rejected because the row parts would not add up to the cent, and the last balance would not be exactly 0.

*Alternative considered*: a decimal library. Rejected because integer cents are exact for these magnitudes (at most about 1.2e10 cents, well under 2^53), and the project avoids new dependencies.

### 3. Locale numbers: strict parsing, `Intl` formatting

`parseLocaleNumber(text, lang)` trims the text and accepts an optional `-`, digits, and at most one decimal separator (`.` for `en`, `,` for `it`). Grouping separators (`,` for `en`, `.` for `it`) are allowed only between correct groups of three digits. It returns `{ ok: true, value }` or `{ ok: false }`. Decimal places are counted from the text, so the "at most N decimals" rule does not depend on float representation.

Formatting uses `Intl.NumberFormat(lang, …)`: `style: 'currency', currency: 'EUR'` for amounts, and plain decimal for field values written back. It runs identically in Node and in browsers, so the server and the client agree. Two CLDR facts the tests must reflect:

- Italian puts a non-breaking space before `€`.
- Italian does not group 4-digit numbers (`1000,00 €`, but `10.000,00 €`).

*Alternative considered*: lenient parsing, where Italian `3.5` would be read as 3.5. Rejected because it makes `3.500` ambiguous. The error message shows an example in the right format instead.

### 4. Form state: Signal Forms on text fields

The form model holds **text** for the three numeric fields plus the frequency: `{ amount: string; rate: string; payments: string; frequency: string }`. It uses Signal Forms (`@angular/forms/signals`) with a schema whose validators call `parseLocaleNumber` with the current `I18n.lang()` and then check range, decimals and integer rules. Each rule has its own error kind, mapped to a translation key with `{min}`, `{max}` or `{example}` parameters.

- Fields are `<input type="text" inputmode="decimal">` (`inputmode="numeric"` for payments), with `autocomplete="off"`. `type="number"` is avoided because it ignores the locale decimal separator, accepts `e`, and changes value on scroll.
- The frequency is a `<fieldset>` with a `<legend>` and two native radios.
- Errors are shown when a field is touched (blurred) **or** was loaded from the URL with a value. Each input gets `aria-invalid` and `aria-describedby` pointing to its hint and error elements.
- A `computed` `validInput` yields a `MortgageInput` when every field is valid, otherwise `null`.

*Alternative considered*: Reactive Forms. Rejected because the project prefers Signal Forms, and the rest of the page is signal-based.

### 5. Results: computed in the browser only

```
validInput (computed) --+
                        +--> result = computed(() => ready() && validInput() ? calculateMortgage(...) : null)
ready (signal, false) --+    ready.set(true) in afterNextRender
```

`ready` becomes `true` only in `afterNextRender`, which never runs on the server and runs after hydration in the browser. The server HTML and the first client render therefore both contain no results, and the results appear one tick later. This satisfies the project rule that calculations run in the browser, and avoids a hydration mismatch. Recomputing up to 480 rows on each change is negligible, so no debounce is applied to the calculation itself.

The summary and the "Show amortization schedule" button are rendered only when `result()` is non-null.

### 6. Live announcement: a separate debounced live region

The visible summary updates immediately. A visually hidden `<div aria-live="polite" aria-atomic="true">` receives one combined message ("Payment €554.60, total interest €33,103.24, total repaid €133,103.24") about 750 ms after the last change to `result`, using a browser-only timer cleared on every change and on destroy. While the result is `null` the region is cleared without an announcement. The live region element is always in the DOM, including on the server, because screen readers only reliably announce changes to regions that already exist.

*Alternative considered*: putting `aria-live` on the visible summary. Rejected because it would announce on every keystroke.

### 7. URL state: router navigation with `replaceUrl`, query-only focus exception

- **Write**: an `effect` reads the form model and calls `router.navigate([], { relativeTo: route, queryParams, replaceUrl: true })`. Valid numbers are written canonically (`.` decimal, no grouping). Unparsable text is written trimmed, as typed. Empty fields are omitted. The effect skips the navigation when the serialized params equal the current ones, which prevents loops and avoids a navigation on hydration.
- **Read**: on creation, and whenever the `lang` route param changes (the component is reused when the language switches), the form text is rebuilt from the current query params. Canonical numbers are formatted in the UI language (`100000` becomes "100,000" or "100.000"), anything else is shown as is, and every field with a value is marked as loaded from the URL so its error shows. An unknown `frequency` selects `monthly` and flags the group.
- The router is used instead of `Location.replaceState` so that `router.url` stays correct: the language switcher builds its links from it, and they must keep the query string.
- **Shell change**: `focusContentAfterNavigation` skips a `NavigationEnd` whose path (URL without query and fragment) equals the previous one, so typing keeps focus and caret. `Drawer` still closes on those navigations, which is harmless because it cannot be open while the user is typing in the page. Route resolvers do not re-run on query-only changes (default `runGuardsAndResolvers`).

*Alternative considered*: writing the URL only on blur. Rejected because the user asked for live updates, and a shared link should always match what is on screen.

### 8. Reset

Reset sets the model to empty text with `monthly`, clears touched/loaded flags, navigates with `queryParams: {}` and `replaceUrl: true`, and moves focus to the amount input from the click handler. The live region is cleared. No confirmation is asked because the action is cheap to redo.

### 9. Amortization dialog

The dialog follows the `Drawer` pattern: native `<dialog>` opened with `showModal()` from the button's click handler. That gives the focus trap, inert background, Escape and focus return. It is labelled by its `h2` "Amortization schedule" and has a close button. Because the `<dialog>` element only exists while results exist and is closed until opened, the table is not exposed on the page.

On narrow screens the dialog is full-screen (`h-dvh w-screen`). On wide screens it is centered with a max width and height. The table sits in a `<div role="region" tabindex="0" aria-labelledby=caption>` with `overflow:auto`, which makes the scrollable area keyboard-reachable (AXE `scrollable-region-focusable`). The header row is sticky, numbers are right-aligned with `tabular-nums`, and row numbers are `<th scope="row">`.

Rendering 480 rows only when the dialog opens keeps the page DOM small: the rows are inside an `@if (open())` block.

If results disappear while the dialog is open, which can only happen through an external URL change, the dialog closes.

### 10. E2E builds use the real page

The fixture `src/testing/e2e-catalog/routes.ts` maps `finance/mortgage` to the real mortgage page with title key `mortgage.title`. The other fixture calculators keep the dummy page. The catalog e2e test that expects the `h1` "Mortgage" is updated to "Mortgage calculator".

### Server vs browser

| Part | Server (per request) | Browser |
|---|---|---|
| Page markup, labels, hints, document title | yes | hydrated |
| Form values from query params (formatted in UI language) | yes | hydrated, then user-driven |
| Validation errors for values loaded from the URL | yes (pure, deterministic) | yes, updated live |
| Engine calculation, summary, table button | no | yes, after `afterNextRender` |
| Live-region announcements (timer) | no (empty region rendered) | yes |
| URL writes (`router.navigate`) | no | yes, only on actual changes |
| Dialog `showModal()` / `close()` | no | yes, event handlers |

## Risks / Trade-offs

- [Results appear one tick after hydration, so a shared link briefly shows no results] → This is acceptable and invisible in practice. It is the price of the browser-only calculation rule, and an e2e test waits for hydration and then asserts the values.
- [A navigation per keystroke could be slow or noisy (title strategy, catalog, drawer handlers)] → Navigations are skipped when the params are unchanged, `replaceUrl` keeps history clean, and the handlers are cheap. An e2e test checks that typing keeps focus and that Back leaves the page.
- [Italian users typing `3.5` get an error] → The error message shows a correctly formatted example ("3,5"). This could be revisited if users complain.
- [An Italian malformed value like `3.5` is written to the URL as typed, which other readers would parse canonically as 3.5] → It is a narrow edge case, and the reopened link shows a valid "3,5", which is arguably what the user meant.
- [Hydration mismatch from locale formatting differences between Node and browsers] → Only `Intl` with explicit `lang` and options is used. Node ships full ICU, and the hydration e2e test fails on any mismatch warning.
- [The rounding order defines the cents] → It is fixed in Decision 2 and locked by the reference-value unit tests.
- [The shell focus rule change could hide a real page change] → It applies only when the path is identical. Different paths, including language switches, still move focus.

## Migration Plan

There's no data migration. Deploying adds the first production catalog entry, so the catalog's empty state stops showing in production. To roll back, revert the change: the catalog becomes empty again and `/<lang>/finance/mortgage` returns the not-found page.
