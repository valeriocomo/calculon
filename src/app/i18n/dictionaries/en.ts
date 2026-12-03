import { catalogTextsEn } from '../../catalog/content/texts';
import type { DictionaryShape } from '../keys';

/**
 * English texts: the source dictionary. Every other language must match its
 * shape exactly (see `Dictionary`).
 */
export const en = {
  home: {
    title: 'Calculon',
    intro: 'Calculators for everyday decisions, in plain language.',
  },
  notFound: {
    title: 'Page not found',
    message: 'The page you are looking for does not exist or has been moved.',
    homeLink: 'Go to the home page',
  },
  languageSwitcher: {
    label: 'Language',
  },
  theme: {
    label: 'Theme',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
  },
  calculators: {
    count: { one: '{count} calculator', other: '{count} calculators' },
  },
  shell: {
    skipLink: 'Skip to content',
    menu: 'Menu',
    closeMenu: 'Close menu',
  },
  catalog: {
    label: 'Calculators',
    empty: 'No calculators are available yet.',
  },
  footer: {
    copyright: '© 2026 Calculon - All my circuits',
    source: 'Source code on GitHub',
  },
  catalogEntries: catalogTextsEn,
} as const;

export type Dictionary = DictionaryShape<typeof en>;
