# Proposal

## Why

Calculon's catalog is still empty in production: the shell, theming and i18n are in place but there is no calculator to use. The mortgage calculator ("calcolatore mutuo") is the first one, and the most requested by Italian home buyers: given the loan terms, they want to know the payment, the total interest and how the debt goes down over time. As the first real calculator it also sets the pattern later calculators will follow (stateless engine, locale-aware inputs, inputs in the URL, results computed in the browser).

## What Changes

- Add a stateless, pure mortgage engine that, given the amount, the nominal annual rate (TAN), the number of payments and the frequency (monthly or semiannual), returns the payment amount, the total interest, the total repaid (montante) and the full amortization schedule, using the French amortization method (constant payment), the proportional periodic rate (TAN / 12 or TAN / 2), integer-cent rounding per row with the last payment adjusted so the remaining debt ends at exactly 0, and a zero-rate case that splits the amount into equal payments.
- Add the mortgage calculator page at `/:lang/finance/mortgage` in the "Finance" category ("Finanza" / "Mutuo"):
  - a form with amount (EUR), annual rate (%), number of payments and frequency, with numbers typed and shown in the format of the UI language;
  - validation with translated error messages: amount 1,000 to 10,000,000 EUR with at most 2 decimals, rate 0 to 30 % with at most 3 decimals, number of payments a whole number from 1 to 480 (monthly) or 1 to 80 (semiannual);
  - a summary (payment, total interest, total repaid) that updates live while the user types and is announced to assistive technologies;
  - the amortization table shown in a modal dialog, not on the page;
  - inputs mirrored to the URL query string, so a result can be bookmarked and shared; invalid values from the URL are shown as validation errors;
  - a Reset button that clears the form, the results and the URL;
  - the page starts empty, with no results until all inputs are valid.
- Add the first real entries to the production catalog (category "Finance", calculator "Mortgage") and its lazy route.
- Add reusable locale-aware number parsing and formatting (decimal, percent, EUR) for calculator inputs and outputs.

## Capabilities

### New Capabilities

- `mortgage-engine`: the pure calculation of a French-amortization mortgage: inputs, periodic rate, payment formula, rounding, schedule and totals.
- `mortgage-calculator`: the mortgage calculator page: form, validation, live summary, amortization table dialog, URL state, reset, localization and accessibility.

### Modified Capabilities

- `app-shell`: focus no longer moves to the page heading after a navigation that only changes the query string of the current page, so mirroring the inputs in the URL while typing does not take focus away from the field.

The catalog gains its first entry, but the `calculator-catalog` requirements do not change.

## Impact

- Code: new `src/app/calculators/finance/mortgage/` feature folder (engine, page, form, summary, table dialog); new shared locale number helpers; first entries in `src/app/catalog/content/entries.ts`, `routes.ts` and `texts.ts`; new `mortgage` texts in the `en` and `it` dictionaries; the shell's focus-after-navigation handler (`src/app/layout/navigation-focus.ts`) skips query-only navigations.
- E2E: the fixture routes for `finance/mortgage` load the real page so it can be tested in the `e2e` build; the existing catalog e2e test that expects the dummy heading is updated.
- SSR: the page is rendered per request (already the case for `:lang/**`), so the form is pre-filled from the query string on the server; calculations run only in the browser.
- Dependencies: no new packages.
