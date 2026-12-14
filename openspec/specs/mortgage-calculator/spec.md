# mortgage-calculator Specification

## Purpose

Lets users simulate an Italian fixed-rate mortgage (calcolatore mutuo): they enter the loan terms and see the payment, the total interest, the total repaid and the amortization schedule, in English or Italian, on any device and with any input method.

## Requirements

### Requirement: Mortgage calculator page
The calculator SHALL be listed in the catalog as "Mortgage" ("Mutuo") in the "Finance" ("Finanza") category and SHALL be served at `/<lang>/finance/mortgage`. The page SHALL have one `h1` "Mortgage calculator" ("Calcolatore mutuo") and the document title `<h1 text> - Calculon`.

#### Scenario: Opened from the catalog
- **GIVEN** the user is on `/en`
- **WHEN** the user expands "Finance" in the catalog and follows "Mortgage"
- **THEN** the URL is `/en/finance/mortgage`, the `h1` is "Mortgage calculator" and the document title is "Mortgage calculator - Calculon"

#### Scenario: Italian page
- **WHEN** the user opens `/it/finance/mortgage`
- **THEN** the catalog link is "Mutuo" under "Finanza", the `h1` is "Calcolatore mutuo" and the document title is "Calcolatore mutuo - Calculon"

### Requirement: Mortgage form fields
The form SHALL have four labeled fields: amount (EUR), annual interest rate (TAN, %), number of payments, and payment frequency as a group of two radio options, monthly and semiannual. Each numeric field SHALL show a hint with its accepted range. The number-of-payments hint SHALL show the maximum for the selected frequency.

#### Scenario: Fields in English
- **WHEN** the user opens `/en/finance/mortgage`
- **THEN** the form shows the fields "Loan amount", "Annual interest rate (TAN)", "Number of payments" and the group "Payment frequency" with the options "Monthly" and "Semiannual"

#### Scenario: Fields in Italian
- **WHEN** the user opens `/it/finance/mortgage`
- **THEN** the form shows the fields "Importo", "Tasso d'interesse annuo (TAN)", "Numero di rate" and the group "Periodicità" with the options "Mensile" and "Semestrale"

#### Scenario: Payment hint follows the frequency
- **GIVEN** the page in English
- **WHEN** the user selects "Monthly" and then "Semiannual"
- **THEN** the number-of-payments hint shows a maximum of 480 and then 80

### Requirement: Empty initial state
When the URL has no calculator parameters, the page SHALL open with the amount, rate and number of payments empty, the frequency set to monthly, no validation errors and no results.

#### Scenario: First visit
- **WHEN** the user opens `/en/finance/mortgage` with no query string
- **THEN** the numeric fields are empty, "Monthly" is selected, no error is shown and no results or table button are shown

### Requirement: Numbers in the UI language
Numeric fields SHALL accept numbers written in the UI language: in English with `.` as decimal separator and optional `,` thousands grouping, in Italian with `,` as decimal separator and optional `.` thousands grouping. Text that is not a well-formed number in that language SHALL be invalid. Surrounding spaces SHALL be ignored.

#### Scenario: English numbers
- **GIVEN** the page in English
- **WHEN** the user types "250,000" as amount and "3.5" as rate
- **THEN** they are read as 250000 and 3.5

#### Scenario: Italian numbers
- **GIVEN** the page in Italian
- **WHEN** the user types "250.000" as amount and "3,5" as rate
- **THEN** they are read as 250000 and 3.5

#### Scenario: Malformed number
- **GIVEN** the page in Italian
- **WHEN** the user types "3.5" as rate, or "12a" as amount
- **THEN** that field reports a translated "not a valid number" error that shows an example in the UI language format (for example "3,5")

### Requirement: Input validation rules
The amount SHALL be required, between 1,000 and 10,000,000 inclusive, with at most 2 decimals. The rate SHALL be required, between 0 and 30 inclusive, with at most 3 decimals. The number of payments SHALL be a required whole number from 1 to 480 for monthly or 1 to 80 for semiannual. Each violation SHALL show its own translated message naming the limit.

#### Scenario: Out-of-range values
- **GIVEN** the page in English
- **WHEN** the user enters amount 999, rate 30.5 and 481 monthly payments
- **THEN** each field shows an error stating its limit (minimum 1,000 EUR; maximum 30 %; maximum 480 payments)

#### Scenario: Too many decimals and non-integer payments
- **WHEN** the user enters amount 1000.555, rate 3.1234 and 12.5 payments
- **THEN** each field shows its decimals or whole-number error

#### Scenario: Zero rate is valid
- **WHEN** the user enters amount 1,000, rate 0 and 3 monthly payments
- **THEN** no error is shown and the payment amount is 333.33

#### Scenario: Changing frequency revalidates payments
- **GIVEN** 240 monthly payments and no errors
- **WHEN** the user selects "Semiannual"
- **THEN** the number-of-payments field shows the maximum-80 error and no results are shown

### Requirement: When validation errors are shown
A field's error SHALL be shown once the user has left the field, or immediately for values loaded from the URL; an error SHALL disappear as soon as the value becomes valid. An invalid field SHALL be marked invalid to assistive technologies, with its error message as part of its description.

#### Scenario: No error while typing for the first time
- **WHEN** the user types "5" in the empty amount field without leaving it
- **THEN** no error is shown for the amount

#### Scenario: Error after leaving the field
- **WHEN** the user types "5" in the amount field and moves focus to the next field
- **THEN** the amount shows the minimum error, has `aria-invalid="true"` and its description includes the error text

#### Scenario: Required error
- **WHEN** the user focuses the empty amount field and leaves it
- **THEN** the amount shows a translated "required" error

### Requirement: Live results
When all inputs are valid, the page SHALL show the payment amount, the total interest and the total repaid computed by the mortgage engine, updated on every change without a submit action. When any input is invalid or empty, no results SHALL be shown.

#### Scenario: Results appear and update
- **GIVEN** the page in English
- **WHEN** the user enters amount 100,000, rate 3 and 240 payments, monthly
- **THEN** the page shows payment amount "€554.60", total interest "€33,103.24" and total repaid "€133,103.24"
- **AND** when the user changes the frequency to semiannual and the payments to 40, the payment amount becomes "€3,342.71"

#### Scenario: Results disappear on invalid input
- **GIVEN** results are shown
- **WHEN** the user clears the rate field
- **THEN** no results and no table button are shown

### Requirement: Results announced to assistive technologies
Results SHALL be announced politely to screen readers once the inputs stop changing for a short pause (at most 1 second), with one message containing the payment amount, total interest and total repaid. Each keystroke SHALL NOT produce its own announcement.

#### Scenario: One announcement after typing
- **GIVEN** a valid form
- **WHEN** the user types "250000" in the amount field without pausing and then stops
- **THEN** the polite live region is updated once, with the new payment amount, total interest and total repaid

### Requirement: Amortization table in a dialog
When results are shown, the page SHALL show a "Show amortization schedule" button. Activating it SHALL open a modal dialog with a heading, the schedule table and a close button. The dialog SHALL keep focus inside while open, close with Escape or the close button, and return focus to the button that opened it.

#### Scenario: Open and close with the keyboard
- **GIVEN** results for amount 100,000, rate 3, 240 monthly payments
- **WHEN** the user activates "Show amortization schedule" with Enter
- **THEN** a modal dialog named "Amortization schedule" opens with focus inside it
- **AND** pressing Tab repeatedly never moves focus outside the dialog
- **AND** pressing Escape closes it and focus returns to "Show amortization schedule"

#### Scenario: Table not on the page
- **GIVEN** results are shown and the dialog is closed
- **WHEN** the page content is inspected
- **THEN** no amortization table is exposed in the page outside the dialog

### Requirement: Amortization table content
The table SHALL have a caption and the column headers "No.", "Payment", "Principal", "Interest" and "Remaining balance" ("N.", "Rata", "Quota capitale", "Quota interessi", "Debito residuo"), one row per payment in order, and amounts formatted in EUR in the UI language. When wider than the dialog, the table SHALL scroll inside a keyboard-focusable region.

#### Scenario: Monthly table
- **GIVEN** results for amount 100,000, rate 3, 240 monthly payments, page in English
- **WHEN** the dialog is open
- **THEN** the table has 240 body rows; row 1 shows 1, €554.60, €304.60, €250.00, €99,695.40 and row 240 shows 240, €553.84, €552.46, €1.38, €0.00

#### Scenario: Italian table
- **GIVEN** the same inputs on `/it/finance/mortgage`
- **WHEN** the dialog is open
- **THEN** the headers are in Italian and row 1 shows the amounts as "554,60 €", "304,60 €", "250,00 €" and "99.695,40 €"

### Requirement: Amounts formatted in the UI language
Every amount SHALL be shown in EUR with 2 decimals in the format of the UI language, and the rate in the summary or messages with the format of the UI language.

#### Scenario: Same result, two languages
- **GIVEN** amount 100,000, rate 3, 240 monthly payments
- **WHEN** the results are shown on `/en/finance/mortgage` and on `/it/finance/mortgage`
- **THEN** the total repaid reads "€133,103.24" in English and "133.103,24 €" in Italian

### Requirement: Inputs mirrored in the URL
Whenever an input changes, the query string SHALL be updated to `amount`, `rate`, `payments` and `frequency` (`monthly` or `semiannual`), with numbers written with `.` as decimal separator and no grouping in every language, text that is not a number written as typed, and empty fields omitted. Updates SHALL replace the current history entry instead of adding new ones.

#### Scenario: URL follows the form
- **GIVEN** the page in Italian
- **WHEN** the user enters "100.000", "3,5" and "240", monthly
- **THEN** the URL is `/it/finance/mortgage?amount=100000&rate=3.5&payments=240&frequency=monthly`
- **AND** the browser's Back button leaves the calculator instead of stepping through earlier inputs

### Requirement: Inputs restored from the URL
Opening the page with calculator parameters SHALL fill the form from them, written in the format of the UI language, and show results when all are valid. Invalid values SHALL be shown in the fields with their validation errors. An unknown `frequency` SHALL select monthly and show an error on the frequency group. Switching language SHALL keep the parameters.

#### Scenario: Shared link
- **WHEN** the user opens `/en/finance/mortgage?amount=100000&rate=3&payments=240&frequency=monthly`
- **THEN** the fields show "100,000", "3" and "240" with "Monthly" selected, and the payment amount "€554.60" is shown

#### Scenario: Invalid values in the URL
- **WHEN** the user opens `/en/finance/mortgage?amount=abc&rate=45&payments=240&frequency=weekly`
- **THEN** the amount shows "abc" with the not-a-number error, the rate shows the maximum error, the frequency group shows an error, and no results are shown

#### Scenario: Language switch keeps the inputs
- **GIVEN** the shared link above is open in English
- **WHEN** the user switches to Italiano
- **THEN** the URL is `/it/finance/mortgage?amount=100000&rate=3&payments=240&frequency=monthly` and the fields show "100.000", "3" and "240"

### Requirement: Reset
The form SHALL have a "Reset" ("Ricomincia") button that empties the numeric fields, selects monthly, clears all errors and results, removes the calculator parameters from the URL and moves focus to the amount field.

#### Scenario: Reset after a calculation
- **GIVEN** the shared link above is open with results shown
- **WHEN** the user activates "Reset"
- **THEN** the numeric fields are empty, "Monthly" is selected, no error or result is shown, the URL is `/en/finance/mortgage` and focus is on the amount field

### Requirement: Server rendering and hydration
The server SHALL render the page with the form filled from the URL and the validation errors for invalid URL values, but SHALL NOT compute results; results SHALL be computed in the browser after the page becomes interactive. Server and browser output SHALL match during hydration.

#### Scenario: Shared link rendered on the server
- **WHEN** `/en/finance/mortgage?amount=100000&rate=3&payments=240&frequency=monthly` is requested from the server
- **THEN** the HTML contains the filled fields and no results
- **AND** after hydration in the browser the payment amount "€554.60" is shown with no hydration mismatch reported in the console

### Requirement: Responsive layout
The page and the dialog SHALL be usable from 320px wide without horizontal scrolling of the page; only the table region inside the dialog MAY scroll horizontally.

#### Scenario: Narrow screen
- **GIVEN** a 320px-wide viewport and results shown
- **WHEN** the user views the page and opens the dialog
- **THEN** the page has no horizontal scroll, every field and button is fully visible, and the table can be scrolled inside the dialog

### Requirement: Mortgage calculator accessibility
The page and the dialog SHALL be fully operable with the keyboard alone, SHALL pass AXE WCAG 2.2 AA checks in light and dark color schemes, and every focusable element SHALL show a visible focus indicator.

#### Scenario: Keyboard-only calculation
- **WHEN** a keyboard user tabs through the form entering amount, rate and payments, chooses "Semiannual" with the arrow keys, tabs to "Show amortization schedule" and presses Enter
- **THEN** the dialog opens with the semiannual schedule

#### Scenario: AXE in every state
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en/finance/mortgage` and `/it/finance/mortgage` in light and dark schemes, at 375px and 1280px, with the form empty, with validation errors, with results, and with the dialog open
- **THEN** no violations are reported
