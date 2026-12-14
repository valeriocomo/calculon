# Spec Delta

## MODIFIED Requirements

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
