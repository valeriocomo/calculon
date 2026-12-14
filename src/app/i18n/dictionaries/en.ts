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
  mortgage: {
    title: 'Mortgage calculator',
    amount: {
      label: 'Loan amount',
      hint: 'In EUR, from {min} to {max}.',
    },
    rate: {
      label: 'Annual interest rate (TAN)',
      hint: 'In %, from {min} to {max}, up to 3 decimals.',
    },
    payments: {
      label: 'Number of payments',
      hint: 'A whole number from {min} to {max}.',
    },
    frequency: {
      label: 'Payment frequency',
      monthly: 'Monthly',
      semiannual: 'Semiannual',
    },
    errors: {
      required: 'Enter a value.',
      notANumber: 'Enter a number, for example {example}.',
      amountMin: 'The amount must be at least {min} EUR.',
      amountMax: 'The amount must be at most {max} EUR.',
      amountDecimals: 'The amount can have at most {max} decimals.',
      rateMin: 'The rate must be at least {min} %.',
      rateMax: 'The rate must be at most {max} %.',
      rateDecimals: 'The rate can have at most {max} decimals.',
      paymentsWhole: 'Enter a whole number of payments.',
      paymentsMin: 'There must be at least {min} payment.',
      paymentsMax: 'There can be at most {max} payments.',
      frequency: 'Choose monthly or semiannual.',
    },
    results: {
      heading: 'Results',
      payment: 'Payment amount',
      totalInterest: 'Total interest',
      totalRepaid: 'Total repaid',
      announcement:
        'Payment amount {payment}, total interest {totalInterest}, total repaid {totalRepaid}.',
    },
    reset: 'Reset',
    showSchedule: 'Show amortization schedule',
    schedule: {
      heading: 'Amortization schedule',
      close: 'Close',
      caption: 'Each payment split into principal and interest, with the debt left after it.',
      index: 'No.',
      payment: 'Payment',
      principal: 'Principal',
      interest: 'Interest',
      balance: 'Remaining balance',
    },
  },
  catalogEntries: catalogTextsEn,
} as const;

export type Dictionary = DictionaryShape<typeof en>;
