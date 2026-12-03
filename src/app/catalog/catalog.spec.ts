import { TestBed } from '@angular/core/testing';
import type { TranslationKey } from '../i18n/keys';
import { Catalog, CATALOG } from './catalog';
import type { CatalogCategory } from './catalog.model';

const key = (text: string) => text as TranslationKey;

const FINANCE: CatalogCategory = {
  id: 'finance',
  labelKey: key('finance'),
  calculators: [
    { id: 'mortgage', labelKey: key('mortgage'), path: 'finance/mortgage' },
    { id: 'compound-interest', labelKey: key('compound'), path: 'finance/compound-interest' },
  ],
};
const EMPTY: CatalogCategory = { id: 'empty', labelKey: key('empty'), calculators: [] };

describe('Catalog', () => {
  function catalog(entries: readonly CatalogCategory[]) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: CATALOG, useValue: entries }] });
    return TestBed.inject(Catalog);
  }

  it('returns categories with their calculators', () => {
    const [finance, ...others] = catalog([FINANCE]).categories;
    expect(others).toEqual([]);
    expect(finance.id).toBe('finance');
    expect(finance.calculators).toHaveLength(2);
    for (const calculator of finance.calculators) {
      expect(calculator).toEqual({
        id: expect.any(String),
        labelKey: expect.any(String),
        path: expect.any(String),
      });
    }
  });

  it('is empty for an empty catalog', () => {
    expect(catalog([]).categories).toEqual([]);
  });

  it('leaves out categories without calculators', () => {
    expect(catalog([EMPTY, FINANCE]).categories.map((c) => c.id)).toEqual(['finance']);
    expect(catalog([EMPTY]).categories).toEqual([]);
  });

  it('finds the category of a calculator path', () => {
    const service = catalog([EMPTY, FINANCE]);
    expect(service.findCategoryByPath('finance/compound-interest')?.id).toBe('finance');
    expect(service.findCategoryByPath('finance')).toBeUndefined();
    expect(service.findCategoryByPath('')).toBeUndefined();
    expect(service.findCategoryByPath('other/mortgage')).toBeUndefined();
  });
});
