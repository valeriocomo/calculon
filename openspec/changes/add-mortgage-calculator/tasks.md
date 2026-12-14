# Tasks

## 1. Mortgage engine

- [x] 1.1 Add the engine types and `calculateMortgage` in `src/app/calculators/finance/mortgage/mortgage-engine.ts`: integer cents, proportional periodic rate, French payment formula, zero-rate split, per-row interest rounding, last-row settlement, totals, `RangeError` on non-finite or out-of-range input (design Decision 2). Verify `ng build` succeeds
- [x] 1.2 Add Vitest tests in `mortgage-engine.spec.ts` for every `mortgage-engine` scenario: monthly and semiannual reference values (payment, totals, first and last rows), single payment, zero rate (333.33 / 333.33 / 333.34), largest input, repeated runs deeply equal, and property checks over a set of inputs (row parts add up, principal sums to the amount, totals match the schedule, last balance 0). Verify `ng test` passes

## 2. Locale numbers

- [x] 2.1 Add `parseLocaleNumber(text, lang)` and the EUR / decimal formatters in `src/app/shared/numbers/locale-number.ts` (design Decision 3). Verify `ng build` succeeds
- [x] 2.2 Add Vitest tests: English `250,000` and `3.5`; Italian `250.000`, `3,5` and `1000`; trimming; rejection of `3.5` in Italian, `12a`, `1,00,000`, empty text; decimal-place counting; EUR formatting `€554.60` / `554,60 €` (non-breaking space) and Italian `1000,00 €` versus `10.000,00 €`. Verify `ng test` passes

## 3. Shell: keep focus on query-only navigation

- [x] 3.1 Change `focusContentAfterNavigation` to skip a `NavigationEnd` whose path (without query and fragment) equals the previous navigation's path. Verify with Vitest tests that a query-only navigation leaves focus where it was, a different path still focuses the `h1`, and a language switch (`/en/x` to `/it/x`) still moves focus. Verify `ng test` passes

## 4. Catalog entry, route and texts

- [x] 4.1 Add the `finance` category with the `mortgage` calculator (`finance/mortgage`) to `content/entries.ts`, the lazy route with title key `mortgage.title` to `content/routes.ts`, and the catalog labels ("Finance" / "Finanza", "Mortgage" / "Mutuo") to `content/texts.ts`. Add a `mortgage` section to the `en` and `it` dictionaries with every page text: title, field labels, hints, frequency options, error messages with `{min}` / `{max}` / `{example}`, summary labels, announcement, buttons, dialog heading, table caption and headers. Create a placeholder page that renders only the `h1`. Verify `ng build` succeeds (the dictionary shape check catches missing Italian keys) and `/en/finance/mortgage` shows "Mortgage calculator" with that document title
- [x] 4.2 Point the `e2e` fixture route `finance/mortgage` to the real page with title key `mortgage.title`, and update the catalog e2e test that expects the `h1` "Mortgage" to expect "Mortgage calculator". Verify `ng build --configuration e2e` succeeds and the catalog e2e suite passes

## 5. Form and validation

- [x] 5.1 Implement the form model and schema in `mortgage-form.ts` with Signal Forms over text fields: required, well-formed number in the current language, amount 1,000 to 10,000,000 with at most 2 decimals, rate 0 to 30 with at most 3 decimals, payments a whole number 1 to 480 (monthly) or 1 to 80 (semiannual), a valid frequency; plus a `validInput` computed (design Decision 4). Verify with Vitest tests for every rule, each boundary value (999.99 / 1,000 / 10,000,000 / 10,000,000.01; 0 / 30 / 30.001; 1 / 480 / 481 monthly; 80 / 81 semiannual), revalidation when the frequency changes, and `validInput` being `null` while any field is invalid
- [x] 5.2 Render the form on the page: labelled text inputs with `inputmode`, range hints (the payments hint follows the frequency), frequency `fieldset` / `legend` with two radios defaulting to monthly, errors shown after blur or for values loaded from the URL, and `aria-invalid` / `aria-describedby` wiring. Verify with Vitest component tests that the English and Italian labels render, no error shows while typing for the first time, the minimum and required errors show after blur with `aria-invalid="true"`, the error text is in the input's description, and the Italian malformed-number error shows the example "3,5"

## 6. Results and announcement

- [x] 6.1 Add the browser-only `ready` signal (`afterNextRender`) and the `result` computed calling the engine, and the summary component showing payment, total interest and total repaid in EUR in the UI language, plus the "Show amortization schedule" button, all only when there is a result (design Decision 5). Verify with Vitest component tests that 100,000 / 3 / 240 monthly shows "€554.60", "€33,103.24" and "€133,103.24", that Italian shows "133.103,24 €", that switching to 40 semiannual shows "€3,342.71", and that clearing a field removes the results and the button
- [x] 6.2 Add the always-present visually hidden polite live region, updated once with the combined message about 750 ms after the last result change, cleared while there is no result, with the timer cancelled on destroy (design Decision 6). Verify with Vitest fake-timer tests that several quick changes produce a single update with the final values and that nothing is announced while the input is invalid

## 7. URL state and reset

- [x] 7.1 Write the form to the query string (`amount`, `rate`, `payments`, `frequency`; canonical numbers, malformed text as typed, empty omitted) with `replaceUrl`, skipping unchanged params; read and format the params on creation and when the `lang` param changes, marking loaded fields so their errors show; map an unknown frequency to monthly plus a group error (design Decision 7). Verify with Vitest tests for the canonical serialization of Italian input (`100.000`, `3,5` give `amount=100000&rate=3.5`), the formatting of loaded values in both languages, loaded invalid values showing errors, no navigation when params are unchanged, and `replaceUrl: true` on every write
- [x] 7.2 Add the Reset button: it empties the fields, selects monthly, clears errors, results and the live region, removes the query params and focuses the amount input (design Decision 8). Verify with a Vitest component test covering every one of those effects

## 8. Amortization dialog

- [x] 8.1 Implement the amortization dialog: native `<dialog>` opened with `showModal()` from the button, labelled by its `h2`, with a close button, full-screen on narrow screens; the table has a caption, translated column headers, row headers, amounts in EUR in the UI language, a sticky header and right-aligned tabular numbers, inside a focusable scroll region; rows render only while open; the dialog closes if the result disappears (design Decision 9). Verify with Vitest component tests that it opens and closes, that the 240-row monthly table has row 1 = 1, €554.60, €304.60, €250.00, €99,695.40 and row 240 = 240, €553.84, €552.46, €1.38, €0.00, that the Italian headers and "99.695,40 €" render, and that no table exists in the DOM while closed

## 9. End-to-end tests

- [x] 9.1 Add Playwright e2e tests in `e2e/mortgage.spec.ts` for the user flows: opening from the catalog (URL, `h1`, document title in both languages); empty first visit; typing English and Italian numbers and seeing live results; validation errors after blur and the frequency revalidation; the URL following the form, with Back leaving the page; a shared link restoring the fields and results; invalid URL values showing errors; a language switch keeping and reformatting the inputs; Reset; typing keeping focus and caret while the URL updates; the dialog opening with Enter, trapping Tab, closing with Escape and returning focus; a keyboard-only semiannual calculation using the arrow keys on the radios; and no page horizontal scroll at 320px with the table scrollable inside the dialog. Normalize non-breaking spaces when comparing Italian amounts. Verify they pass on all configured projects
- [x] 9.2 Add an e2e test that requests the shared link, checks that the server HTML contains the filled fields and no results, then after hydration checks for "€554.60" and the absence of hydration-mismatch messages in the console. Verify it passes on all configured projects
- [x] 9.3 Add AXE checks (WCAG 2.2 AA tags) on `/en/finance/mortgage` and `/it/finance/mortgage` in light and dark schemes, at 375px and 1280px, with the form empty, with validation errors, with results, and with the dialog open; also check that every focusable element shows a visible focus indicator. Verify zero violations on all configured projects

## 10. Final verification

- [x] 10.1 Run `ng test`, `ng build` (production) and the full Playwright suite against the `e2e` configuration, and confirm everything passes with no hydration warnings in the browser console; check that the production build shows "Finance > Mortgage" in the catalog and no fixture strings
- [x] 10.2 Manually check `/en/finance/mortgage` and `/it/finance/mortgage` at 320px, 768px and 1280px in both color schemes, with only the keyboard and with a screen reader (VoiceOver or NVDA): field labels, hints and errors, the single debounced results announcement, and the dialog and table navigation. Record the results in the PR description
- [x] 10.3 Run `openspec validate add-mortgage-calculator --strict` and confirm it passes

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
