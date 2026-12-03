# home-page Specification

## Purpose

Defines the welcome page shown at the root of each language, the first content users see when they open Calculon without a specific calculator.

## Requirements

### Requirement: Welcome content
The page at a language root (`/en`, `/it`) SHALL show a single `h1` heading and one short introductory sentence about Calculon, both in the current language, inside the shell's `main` landmark.

#### Scenario: English welcome
- **WHEN** the user opens `/en`
- **THEN** `main` contains exactly one `h1` and an introductory sentence, in English

#### Scenario: Italian welcome
- **WHEN** the user opens `/it`
- **THEN** `main` contains exactly one `h1` and an introductory sentence, in Italian

### Requirement: Home page accessibility
The welcome page SHALL pass AXE WCAG 2.2 AA checks in light and dark color schemes.

#### Scenario: AXE on the home page
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en` and `/it` in light and dark color schemes
- **THEN** no violations are reported
