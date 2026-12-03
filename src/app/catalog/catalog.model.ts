import type { TranslationKey } from '../i18n/keys';

/** A calculator listed in the catalog. */
export interface CatalogCalculator {
  /** Stable identifier, unique in the catalog. */
  readonly id: string;
  readonly labelKey: TranslationKey;
  /** Path relative to the language prefix, e.g. `finance/mortgage`. */
  readonly path: string;
}

/** A group of calculators. */
export interface CatalogCategory {
  /** Stable identifier, unique in the catalog. */
  readonly id: string;
  readonly labelKey: TranslationKey;
  readonly calculators: readonly CatalogCalculator[];
}
