# calculator-catalog Specification

## Purpose

Organizes calculators into categories and exposes them through a hierarchical navigation, so users can find and open any calculator from every page.

## Requirements

### Requirement: Two-level catalog
The catalog SHALL organize calculators in exactly two levels: categories, each containing one or more calculators. Each category and calculator SHALL have a stable identifier and a label available in English and Italian; each calculator SHALL have a path relative to the language prefix.

#### Scenario: Catalog structure
- **GIVEN** a catalog with category "Finance" containing calculators "Mortgage" and "Compound interest"
- **WHEN** the catalog is read
- **THEN** it returns one category with two calculators, each with an identifier, a label key and a path

#### Scenario: Empty categories are not exposed
- **GIVEN** a catalog with a category that has no calculators
- **WHEN** the catalog navigation is shown
- **THEN** that category does not appear

### Requirement: Catalog navigation
The catalog SHALL be shown as a navigation landmark with an accessible name in the current language. Each category SHALL be a button that expands and collapses its list of calculator links; each link SHALL point to the calculator's path under the current language prefix.

#### Scenario: Category lists its calculators
- **GIVEN** the catalog example above and the "Finance" group expanded
- **WHEN** the user views the navigation on `/en`
- **THEN** it shows links "Mortgage" and "Compound interest" pointing to `/en/<their path>`

#### Scenario: Links keep the current language
- **GIVEN** the catalog example above
- **WHEN** the user views the navigation on `/it`
- **THEN** the labels are in Italian and the links point to `/it/<their path>`

#### Scenario: Toggling a category
- **GIVEN** a collapsed category button
- **WHEN** the user activates it with Enter, Space or a click
- **THEN** its calculator links are shown and the button reports expanded `true`
- **AND** activating it again hides the links and reports expanded `false`

### Requirement: Current location is indicated
The category containing the current calculator SHALL be expanded when the page loads, and that calculator's link SHALL be marked as the current page with an indicator that does not rely on color alone. Other categories SHALL start collapsed.

#### Scenario: Active calculator on load
- **GIVEN** the catalog example above
- **WHEN** the user opens `/en/<Mortgage path>` directly
- **THEN** "Finance" is expanded
- **AND** the "Mortgage" link has `aria-current="page"` and a non-color visual marker

#### Scenario: Server and browser agree
- **WHEN** `/en/<Mortgage path>` is rendered on the server and then hydrated in the browser
- **THEN** the expanded category and current link are the same in both, with no hydration mismatch

### Requirement: Empty catalog state
When the catalog contains no calculators, the navigation SHALL show a translated message saying that no calculators are available yet, instead of an empty list.

#### Scenario: No calculators yet
- **GIVEN** an empty catalog
- **WHEN** the user opens `/en` and then `/it`
- **THEN** the navigation shows the empty-state message in English and then in Italian

### Requirement: Catalog navigation accessibility
The catalog navigation SHALL be fully operable with the keyboard alone using Tab, Shift+Tab, Enter and Space, SHALL pass AXE WCAG 2.2 AA checks, and SHALL expose its expand/collapse state and the current page to assistive technologies.

#### Scenario: Keyboard-only use
- **GIVEN** the catalog example above, all categories collapsed
- **WHEN** a keyboard user tabs to "Finance", presses Enter, tabs to "Mortgage" and presses Enter
- **THEN** the Mortgage calculator page is shown

#### Scenario: AXE on a populated catalog
- **GIVEN** the catalog example above
- **WHEN** AXE (WCAG 2.2 AA tags) runs on a page with one category expanded and one collapsed
- **THEN** no violations are reported
