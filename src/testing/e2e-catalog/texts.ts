import type { DictionaryShape } from '../../app/i18n/keys';

/** E2E fixture: replaces `src/app/catalog/content/texts.ts` in the `e2e` build. */
export const catalogTextsEn = {
  finance: {
    label: 'Finance',
    mortgage: 'Mortgage',
    compoundInterest: 'Compound interest',
  },
  health: {
    label: 'Health',
    bmi: 'Body mass index',
  },
  empty: {
    label: 'Empty category',
  },
} as const;

export const catalogTextsIt: DictionaryShape<typeof catalogTextsEn> = {
  finance: {
    label: 'Finanza',
    mortgage: 'Mutuo',
    compoundInterest: 'Interesse composto',
  },
  health: {
    label: 'Salute',
    bmi: 'Indice di massa corporea',
  },
  empty: {
    label: 'Categoria vuota',
  },
};
