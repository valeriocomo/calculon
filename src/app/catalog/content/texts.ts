import type { DictionaryShape } from '../../i18n/keys';

/**
 * Texts of the catalog entries and calculator pages, available in the
 * dictionaries under `catalogEntries`.
 *
 * E2E builds replace this file with fixtures (see `angular.json`).
 */
export const catalogTextsEn = {
  finance: {
    label: 'Finance',
    mortgage: 'Mortgage',
  },
} as const;

export const catalogTextsIt: DictionaryShape<typeof catalogTextsEn> = {
  finance: {
    label: 'Finanza',
    mortgage: 'Mutuo',
  },
};
