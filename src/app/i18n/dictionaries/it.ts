import { catalogTextsIt } from '../../catalog/content/texts';
import type { Dictionary } from './en';

/** Italian texts. Must have exactly the keys of the English dictionary. */
export const it: Dictionary = {
  home: {
    title: 'Calculon',
    intro: 'Calcolatori per le decisioni di tutti i giorni, in parole semplici.',
  },
  notFound: {
    title: 'Pagina non trovata',
    message: 'La pagina che cerchi non esiste o è stata spostata.',
    homeLink: 'Vai alla pagina iniziale',
  },
  languageSwitcher: {
    label: 'Lingua',
  },
  theme: {
    label: 'Tema',
    system: 'Sistema',
    light: 'Chiaro',
    dark: 'Scuro',
  },
  calculators: {
    count: { one: '{count} calcolatore', other: '{count} calcolatori' },
  },
  shell: {
    skipLink: 'Vai al contenuto',
    menu: 'Menu',
    closeMenu: 'Chiudi menu',
  },
  catalog: {
    label: 'Calcolatori',
    empty: 'Non ci sono ancora calcolatori disponibili.',
  },
  footer: {
    copyright: '© 2026 Calculon - Tutti i miei circuiti',
    source: 'Codice sorgente su GitHub',
  },
  mortgage: {
    title: 'Calcolatore mutuo',
    amount: {
      label: 'Importo',
      hint: 'In EUR, da {min} a {max}.',
    },
    rate: {
      label: "Tasso d'interesse annuo (TAN)",
      hint: 'In %, da {min} a {max}, fino a 3 decimali.',
    },
    payments: {
      label: 'Numero di rate',
      hint: 'Un numero intero da {min} a {max}.',
    },
    frequency: {
      label: 'Periodicità',
      monthly: 'Mensile',
      semiannual: 'Semestrale',
    },
    errors: {
      required: 'Inserisci un valore.',
      notANumber: 'Inserisci un numero, ad esempio {example}.',
      amountMin: "L'importo deve essere almeno {min} EUR.",
      amountMax: "L'importo può essere al massimo {max} EUR.",
      amountDecimals: "L'importo può avere al massimo {max} decimali.",
      rateMin: 'Il tasso deve essere almeno {min} %.',
      rateMax: 'Il tasso può essere al massimo {max} %.',
      rateDecimals: 'Il tasso può avere al massimo {max} decimali.',
      paymentsWhole: 'Inserisci un numero intero di rate.',
      paymentsMin: 'Serve almeno {min} rata.',
      paymentsMax: 'Le rate possono essere al massimo {max}.',
      frequency: 'Scegli mensile o semestrale.',
    },
    results: {
      heading: 'Risultati',
      payment: 'Rata',
      totalInterest: 'Interessi totali',
      totalRepaid: 'Totale rimborsato',
      announcement:
        'Rata {payment}, interessi totali {totalInterest}, totale rimborsato {totalRepaid}.',
    },
    reset: 'Ricomincia',
    showSchedule: 'Mostra il piano di ammortamento',
    schedule: {
      heading: 'Piano di ammortamento',
      close: 'Chiudi',
      caption:
        'Ogni rata divisa in quota capitale e quota interessi, con il debito che resta dopo.',
      index: 'N.',
      payment: 'Rata',
      principal: 'Quota capitale',
      interest: 'Quota interessi',
      balance: 'Debito residuo',
    },
  },
  catalogEntries: catalogTextsIt,
};
