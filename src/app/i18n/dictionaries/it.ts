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
  catalogEntries: catalogTextsIt,
};
