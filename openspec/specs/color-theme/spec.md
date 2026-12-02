# color-theme Specification

## Purpose

Gives Calculon one accessible color palette in light and dark, applied according to the user's choice or the operating system, without a flash of the wrong theme, and a toggle to change it.

## Requirements

### Requirement: Accessible palette in both schemes
The UI SHALL use a palette whose text colors have a contrast ratio of at least 4.5:1, and whose focus indicators and control borders have at least 3:1, against every surface they are used on, in both the light and the dark theme.

#### Scenario: Token contrast
- **WHEN** the contrast of each text, accent, focus and control-border color is computed against each surface color, for the light and the dark theme
- **THEN** every text and accent pair is at least 4.5:1 and every focus and control-border pair is at least 3:1

#### Scenario: AXE in both themes
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en` with the light theme and with the dark theme
- **THEN** no violations are reported

### Requirement: Three-state theme preference
The user's theme preference SHALL be one of System, Light or Dark, with System as the default. With System, the active theme SHALL match the operating system's color scheme; with Light or Dark, it SHALL be that theme regardless of the operating system.

#### Scenario: Default follows the system
- **GIVEN** no saved preference and an operating system in dark mode
- **WHEN** the user opens `/en`
- **THEN** the page uses the dark theme and System is selected in the toggle

#### Scenario: Explicit choice overrides the system
- **GIVEN** an operating system in dark mode
- **WHEN** the user selects Light
- **THEN** the page uses the light theme

#### Scenario: System changes are followed live
- **GIVEN** System is selected and the page uses the light theme
- **WHEN** the operating system switches to dark mode
- **THEN** the page switches to the dark theme without a reload

### Requirement: Preference is remembered
A preference chosen with the toggle SHALL be kept in the browser and applied on later visits and page loads; when no preference can be stored or read, the preference SHALL be System.

#### Scenario: Choice survives a reload
- **GIVEN** the user selected Dark on an operating system in light mode
- **WHEN** the user reloads the page or opens `/it`
- **THEN** the page uses the dark theme and Dark is selected in the toggle

#### Scenario: Storage unavailable
- **GIVEN** the browser blocks site storage
- **WHEN** the user opens `/en` and selects Dark
- **THEN** the page uses the dark theme for the current page without errors, and a new page load falls back to System

### Requirement: No flash of the wrong theme
The first paint of every page SHALL already use the active theme. When scripts cannot run, the page SHALL use the operating system's color scheme.

#### Scenario: Dark preference on load
- **GIVEN** a saved Dark preference and an operating system in light mode
- **WHEN** the user loads `/en`
- **THEN** the first painted frame already has the dark background

#### Scenario: Scripts disabled
- **GIVEN** JavaScript is disabled and the operating system is in dark mode
- **WHEN** the user loads `/en`
- **THEN** the page uses the dark theme

### Requirement: Native elements follow the theme
Browser-drawn elements (scrollbars, form controls, autofill) SHALL use the color scheme of the active theme.

#### Scenario: Dark native controls
- **GIVEN** the dark theme is active
- **WHEN** the computed `color-scheme` of the root element is read
- **THEN** it is `dark`

### Requirement: Theme toggle
The theme toggle SHALL be a group labeled "Theme" containing three radio options with visible text "System", "Light" and "Dark", all translated in the current language, with the current preference selected. Selecting an option SHALL apply it immediately.

#### Scenario: Toggle content in Italian
- **WHEN** the user opens `/it`
- **THEN** the toggle shows a group labeled "Tema" with options "Sistema", "Chiaro" and "Scuro"

#### Scenario: Selecting applies immediately
- **GIVEN** the light theme is active
- **WHEN** the user selects "Dark"
- **THEN** the page uses the dark theme without a reload

### Requirement: Theme toggle accessibility
The toggle SHALL be operable with the keyboard alone (Tab into the group, arrow keys to change option), SHALL expose its group label and selected option to assistive technologies, and SHALL pass AXE WCAG 2.2 AA checks in both themes.

#### Scenario: Keyboard selection
- **GIVEN** System is selected
- **WHEN** the user tabs into the toggle and presses the Right arrow key
- **THEN** Light is selected and the light theme is applied

#### Scenario: AXE on the toggle
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en` and `/it` in both themes
- **THEN** no violations are reported for the toggle
