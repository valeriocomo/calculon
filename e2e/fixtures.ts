import AxeBuilder from '@axe-core/playwright';
import { test as base } from '@playwright/test';

// WCAG 2.0, 2.1 and 2.2 level A and AA rules: the project's accessibility bar.
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface Fixtures {
  /** Returns an AxeBuilder preconfigured for WCAG 2.2 AA on the current page. */
  makeAxeBuilder: () => AxeBuilder;
}

export const test = base.extend<Fixtures>({
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(WCAG_AA_TAGS));
  },
});

export { expect } from '@playwright/test';
