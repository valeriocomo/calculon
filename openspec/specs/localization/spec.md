# localization Specification

## Purpose

Makes every page of Calculon available in English and Italian, with the language carried in the URL, so pages can be prerendered per language and users land on and stay in the language they understand.

## Requirements

### Requirement: Supported languages
The app SHALL support exactly the languages English (`en`, default and fallback) and Italian (`it`). Every user-facing text SHALL exist in both languages.

#### Scenario: Both languages are served
- **WHEN** the user opens `/en` and then `/it`
- **THEN** both pages are shown, the first with English text and the second with Italian text

### Requirement: Language-prefixed URLs
Every page URL SHALL start with a supported language code as its first path segment. The rest of the path SHALL be identical in every language.

#### Scenario: Same path in both languages
- **GIVEN** a page reachable at `/en/<path>`
- **WHEN** the user opens `/it/<path>`
- **THEN** the same page is shown in Italian

### Requirement: Language negotiation for unprefixed URLs
A request whose first path segment is not a supported language (including `/`) SHALL be redirected with HTTP 302 to the same path and query under a chosen language: the language saved by the user's last explicit choice, else the best supported match of the browser's preferred languages, else English.

#### Scenario: Root with Italian browser
- **GIVEN** no saved language and the request header `Accept-Language: it-IT,it;q=0.9,en;q=0.8`
- **WHEN** the user requests `/`
- **THEN** the response is a 302 redirect to `/it`

#### Scenario: Root with unsupported browser language
- **GIVEN** no saved language and `Accept-Language: de-DE,de;q=0.9`
- **WHEN** the user requests `/`
- **THEN** the response is a 302 redirect to `/en`

#### Scenario: Saved choice wins over browser language
- **GIVEN** the user previously chose English with the language switcher, and `Accept-Language: it-IT`
- **WHEN** the user requests `/`
- **THEN** the response is a 302 redirect to `/en`

#### Scenario: Missing prefix keeps the path
- **GIVEN** no saved language and `Accept-Language: it`
- **WHEN** the user requests `/some/path?x=1`
- **THEN** the response is a 302 redirect to `/it/some/path?x=1`

#### Scenario: Unsupported language code is not guessed
- **GIVEN** no saved language and no `Accept-Language` header
- **WHEN** the user requests `/fr/some/path`
- **THEN** the response is a 302 redirect to `/en/fr/some/path`, which is answered by the not-found page

### Requirement: Language prefix is case-normalized
A request whose first path segment is a supported language in a different letter case SHALL be redirected with HTTP 302 to the lower-case form, keeping the rest of the path and the query.

#### Scenario: Upper-case prefix
- **WHEN** the user requests `/IT/some/path`
- **THEN** the response is a 302 redirect to `/it/some/path`

### Requirement: Prefixed URLs are never redirected by language
A URL that starts with a supported language in lower case SHALL be served in that language regardless of the saved choice or browser language.

#### Scenario: Deep link in English with Italian browser
- **GIVEN** `Accept-Language: it-IT` and a saved choice of Italian
- **WHEN** the user requests `/en`
- **THEN** the response is 200 and the page is in English

### Requirement: Pages are complete before display
Pages SHALL be delivered with their text already in the page language, with no untranslated keys and no visible change of text when the page becomes interactive.

#### Scenario: Prerendered Italian page
- **WHEN** the HTML of `/it` is fetched without running JavaScript
- **THEN** it contains the Italian text and no translation keys

#### Scenario: No hydration mismatch
- **WHEN** the user opens `/it` in the browser
- **THEN** the browser console shows no hydration mismatch warning and the visible text does not change after load

### Requirement: Translated parameters and plurals
Translated texts SHALL support named parameters, inserted as plain text, and plural forms chosen by the plural rules of the page language.

#### Scenario: Parameter is inserted as text
- **GIVEN** a text `Hello {name}` and the parameter `name` = `<b>Ada</b>`
- **WHEN** the text is shown
- **THEN** the page displays `Hello <b>Ada</b>` literally, without rendering bold text

#### Scenario: Plural form
- **GIVEN** a text with forms `one` = `{count} calculator` and `other` = `{count} calculators` in English
- **WHEN** it is shown with `count` = 1 and then `count` = 3
- **THEN** it reads `1 calculator` and then `3 calculators`

### Requirement: Document language
The `lang` attribute of the `html` element SHALL equal the page language, both in the delivered HTML and after switching language in the browser.

#### Scenario: html lang in delivered HTML
- **WHEN** the HTML of `/it` is fetched
- **THEN** the `html` element has `lang="it"`

#### Scenario: html lang after switching
- **GIVEN** the user is on `/en`
- **WHEN** the user switches to Italian with the language switcher
- **THEN** the `html` element has `lang="it"`

### Requirement: Alternate-language links
Every page SHALL declare its versions in every supported language with `link rel="alternate"` elements carrying `hreflang="en"`, `hreflang="it"` and `hreflang="x-default"` (pointing to the English version).

#### Scenario: Alternates on the root page
- **WHEN** the HTML of `/it` is fetched
- **THEN** its head contains alternate links to `/en` (`hreflang="en"` and `hreflang="x-default"`) and to `/it` (`hreflang="it"`)

### Requirement: Language switcher
The language switcher SHALL show one link per supported language, each labeled with the language's own name ("English", "Italiano") and marked with that language. Each link SHALL point to the current page in that language; the link for the current language SHALL be marked as current.

#### Scenario: Switcher links on the Italian root
- **WHEN** the user opens `/it`
- **THEN** the switcher shows "English" linking to `/en` and "Italiano" linking to `/it`
- **AND** "Italiano" is marked as current, and each link declares its own language

#### Scenario: Switching keeps the page
- **GIVEN** the user is on `/en/<path>`
- **WHEN** the user activates "Italiano"
- **THEN** the URL becomes `/it/<path>` and the page text is in Italian without a full page reload

#### Scenario: Switching is remembered
- **GIVEN** a browser whose preferred language is Italian
- **WHEN** the user switches to English and later requests `/`
- **THEN** the response redirects to `/en`

### Requirement: Localization accessibility
Pages and the language switcher SHALL pass AXE WCAG 2.2 AA checks in both languages, and the switcher SHALL be fully operable with the keyboard.

#### Scenario: AXE on both roots
- **WHEN** AXE (WCAG 2.2 AA tags) runs on `/en` and `/it`
- **THEN** no violations are reported

#### Scenario: Keyboard switching
- **GIVEN** the user is on `/en`
- **WHEN** the user tabs to "Italiano" and presses Enter
- **THEN** the page is shown in Italian at `/it`
