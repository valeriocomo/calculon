# app-shell Specification

## Purpose

Defines the layout that every localized page renders inside: landmarks, header, footer, skip link, responsive catalog placement, focus management on navigation and document titles.

## Requirements

### Requirement: Shell wraps every localized page
Every page under a supported language prefix (`/en/...`, `/it/...`) SHALL render inside the shell, which provides exactly one `banner` (header), one `main` and one `contentinfo` (footer) landmark, with the page content inside `main`.

#### Scenario: Home page has the shell landmarks
- **WHEN** the user opens `/en`
- **THEN** the page has exactly one `banner`, one `main` and one `contentinfo` landmark
- **AND** the welcome heading is inside `main`

#### Scenario: Shell persists across child navigation
- **GIVEN** the user is on `/en` and a calculator page exists at `/en/<category>/<calculator>`
- **WHEN** the user follows a catalog link to that calculator
- **THEN** the header and footer remain on screen and only the content of `main` changes

### Requirement: Header content
The header SHALL show the Calculon wordmark as a link to the home page of the current language, and the language switcher. The wordmark SHALL have the accessible name "Calculon".

#### Scenario: Wordmark links to the localized home
- **GIVEN** the user is on any page under `/it`
- **WHEN** the user activates the wordmark
- **THEN** the browser navigates to `/it`

#### Scenario: Language switcher is in the header
- **WHEN** the user opens `/en` at any viewport width from 320px upwards
- **THEN** the language switcher is visible inside the `banner` landmark

### Requirement: Minimal footer
The footer SHALL show a copyright notice for Calculon and a link to the project's source repository, translated in the current language.

#### Scenario: Footer content
- **WHEN** the user opens `/en`
- **THEN** the `contentinfo` landmark contains a copyright notice and a link to the source repository

#### Scenario: Footer is translated
- **WHEN** the user opens `/it`
- **THEN** the footer text is shown in Italian

### Requirement: Skip link
The shell SHALL provide a "Skip to content" link as the first focusable element of the page. It SHALL be visually hidden until focused and SHALL move focus to `main` when activated.

#### Scenario: Skip link is the first tab stop
- **GIVEN** the user has just loaded `/en`
- **WHEN** the user presses Tab once
- **THEN** the skip link is focused and visible

#### Scenario: Skip link moves focus to the content
- **GIVEN** the skip link is focused
- **WHEN** the user presses Enter
- **THEN** focus is on the `main` landmark and the next Tab reaches the first focusable element inside it

### Requirement: Catalog as sidebar on wide viewports
At viewport widths of 1024px and above, the catalog navigation SHALL be visible next to the content without any user action, the theme toggle SHALL be in the header, and the menu button SHALL NOT be shown.

#### Scenario: Sidebar on desktop
- **GIVEN** a viewport 1280px wide
- **WHEN** the user opens `/en`
- **THEN** the catalog navigation is visible beside `main`
- **AND** the theme toggle is visible in the header
- **AND** no menu button is visible

### Requirement: Catalog as drawer on narrow viewports
Below 1024px, the catalog navigation and the theme toggle SHALL be hidden behind a menu button in the header. Activating the button SHALL open a modal drawer containing them.

#### Scenario: Drawer is closed by default
- **GIVEN** a viewport 375px wide
- **WHEN** the user opens `/en`
- **THEN** the menu button is visible in the header
- **AND** the catalog navigation and the theme toggle are not visible

#### Scenario: Opening the drawer
- **GIVEN** a viewport 375px wide on `/en`
- **WHEN** the user activates the menu button
- **THEN** a modal drawer opens showing the catalog navigation, the theme toggle and a close button
- **AND** focus moves inside the drawer

#### Scenario: No horizontal scrolling at the minimum width
- **GIVEN** a viewport 320px wide
- **WHEN** the user opens `/en`, with the drawer closed and then open
- **THEN** the page has no horizontal scrollbar

### Requirement: Drawer keyboard and focus behavior
While open, the drawer SHALL keep keyboard focus inside itself and SHALL close when the user presses Escape, activates the close button or follows a link in it. Closing without navigating SHALL return focus to the menu button.

#### Scenario: Focus stays in the open drawer
- **GIVEN** the drawer is open
- **WHEN** the user presses Tab repeatedly
- **THEN** focus never reaches an element outside the drawer

#### Scenario: Escape closes the drawer
- **GIVEN** the drawer is open
- **WHEN** the user presses Escape
- **THEN** the drawer closes and focus is on the menu button

#### Scenario: Close button closes the drawer
- **GIVEN** the drawer is open
- **WHEN** the user activates the close button
- **THEN** the drawer closes and focus is on the menu button

#### Scenario: Following a link closes the drawer
- **GIVEN** the drawer is open and the catalog contains a calculator
- **WHEN** the user activates that calculator's link
- **THEN** the drawer closes and the calculator page is shown

#### Scenario: Menu button exposes its state
- **WHEN** the drawer is opened and then closed
- **THEN** the menu button has an accessible name in the current language and reports the drawer's expanded state as `true` while open and `false` while closed

### Requirement: Focus after in-app navigation
After every navigation inside the app, focus SHALL move to the new page's main heading (`h1`), or to `main` when the page has no `h1`. The initial page load SHALL NOT move focus. A navigation that changes only the query string or fragment of the current path SHALL NOT move focus.

#### Scenario: Focus moves to the heading after navigation
- **GIVEN** the user is on `/en` and a calculator page exists
- **WHEN** the user follows a catalog link to it
- **THEN** focus is on that page's `h1`

#### Scenario: No focus move on first load
- **WHEN** the user loads `/en` directly
- **THEN** focus is on the document body and the first Tab reaches the skip link

#### Scenario: Query-only navigation keeps focus
- **GIVEN** the user is on `/en/finance/mortgage` with focus in the amount field
- **WHEN** typing in the field updates the URL to `/en/finance/mortgage?amount=100000`
- **THEN** focus stays in the amount field, with the caret where it was

### Requirement: Translated document title
Every page SHALL set the document title to `<Page title> - Calculon`, with the page title translated in the current language; the home page title SHALL be just `Calculon`. The title SHALL update when the language changes.

#### Scenario: Home title
- **WHEN** the user opens `/en`
- **THEN** the document title is `Calculon`

#### Scenario: Calculator page title
- **GIVEN** a calculator page whose title is "Mortgage" in English and "Mutuo" in Italian
- **WHEN** the user opens it under `/en` and then under `/it`
- **THEN** the document title is `Mortgage - Calculon` and then `Mutuo - Calculon`

### Requirement: Shell is translated
Every user-facing string in the shell (skip link, menu and close buttons, navigation label, footer, empty state) SHALL be shown in the current language.

#### Scenario: Italian shell strings
- **GIVEN** a viewport 375px wide
- **WHEN** the user opens `/it`
- **THEN** the skip link, the menu button's accessible name and the footer are in Italian

### Requirement: Shell accessibility
The shell SHALL pass all AXE WCAG 2.2 AA checks in light and dark color schemes, at 375px and 1280px wide, with the drawer closed and open, and every focusable element SHALL show a visible focus indicator.

#### Scenario: AXE passes in every shell state
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en` and `/it` for each combination of light and dark scheme, 375px and 1280px width, and (at 375px) drawer closed and open
- **THEN** no violations are reported

#### Scenario: Visible focus
- **WHEN** the user tabs through every focusable element of the shell
- **THEN** each element shows a visible focus indicator
