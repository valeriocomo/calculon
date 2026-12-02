# not-found-page Specification

## Purpose

Tells users, in their language and with the correct HTTP status, that the page they asked for does not exist, and gives them a way back to the home page.

## Requirements

### Requirement: Not-found response
Any URL under a supported language prefix that does not match a page SHALL be answered with HTTP status 404 and the not-found page in that language.

#### Scenario: Unknown English page
- **WHEN** the user requests `/en/does-not-exist`
- **THEN** the response status is 404 and the page is in English

#### Scenario: Unknown Italian page
- **WHEN** the user requests `/it/does-not-exist`
- **THEN** the response status is 404 and the page is in Italian

### Requirement: Not-found content
The not-found page SHALL show a single `h1` stating that the page was not found, one short explanatory sentence, and a link to the root page of the current language.

#### Scenario: Content and way back
- **WHEN** the user opens `/it/does-not-exist`
- **THEN** the page shows one `h1`, a sentence and a link to `/it`, all in Italian
- **AND** activating the link shows the Italian root page

### Requirement: Not-found accessibility
The not-found page SHALL pass AXE WCAG 2.2 AA checks in both languages.

#### Scenario: AXE on the not-found page
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en/does-not-exist` and `/it/does-not-exist`
- **THEN** no violations are reported
