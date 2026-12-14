import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Lang } from '../../../i18n/languages';
import {
  createMortgageForm,
  EMPTY_MORTGAGE_FORM,
  fieldError,
  fieldRange,
  fromQueryParams,
  sameQueryParams,
  toQueryParams,
  toMortgageInput,
  type MortgageFormModel,
} from './mortgage-form';

const VALID: MortgageFormModel = {
  amount: '100,000',
  rate: '3',
  payments: '240',
  frequency: 'monthly',
};

const errorOf = (
  change: Partial<MortgageFormModel>,
  field: keyof MortgageFormModel,
  lang: Lang = 'en',
) => fieldError({ ...VALID, ...change }, field, lang);

describe('mortgage form rules', () => {
  it('accepts a valid form', () => {
    for (const field of ['amount', 'rate', 'payments', 'frequency'] as const) {
      expect(errorOf({}, field)).toBeNull();
    }
  });

  it.each(['amount', 'rate', 'payments'] as const)('requires %s', (field) => {
    expect(errorOf({ [field]: '' }, field)).toEqual({ kind: 'required' });
    expect(errorOf({ [field]: '   ' }, field)).toEqual({ kind: 'required' });
  });

  it.each([
    ['amount', '12a', 'en', '150,000.50'],
    ['amount', '12a', 'it', '150.000,50'],
    ['rate', '3.5', 'it', '3,5'],
    ['rate', '3,5', 'en', '3.5'],
    ['payments', 'ten', 'en', '240'],
  ] as const)(
    'rejects %s "%s" in %s as not a number, with example %s',
    (field, text, lang, example) => {
      expect(errorOf({ [field]: text }, field, lang)).toEqual({
        kind: 'notANumber',
        params: { example },
      });
    },
  );

  it('reads numbers in the UI language', () => {
    expect(toMortgageInput({ ...VALID, amount: '250,000', rate: '3.5' }, 'en')).toMatchObject({
      amount: 250_000,
      annualRate: 3.5,
    });
    expect(toMortgageInput({ ...VALID, amount: '250.000', rate: '3,5' }, 'it')).toMatchObject({
      amount: 250_000,
      annualRate: 3.5,
    });
  });

  describe('amount', () => {
    it.each([
      ['999.99', { kind: 'amountMin', params: { min: '1,000' } }],
      ['1,000', null],
      ['10,000,000', null],
      ['10,000,000.01', { kind: 'amountMax', params: { max: '10,000,000' } }],
      ['1000.55', null],
      ['1000.555', { kind: 'amountDecimals', params: { max: 2 } }],
    ])('"%s" gives %o', (amount, error) => {
      expect(errorOf({ amount }, 'amount')).toEqual(error);
    });
  });

  describe('rate', () => {
    it.each([
      ['-0.5', { kind: 'rateMin', params: { min: '0' } }],
      ['0', null],
      ['30', null],
      ['30.001', { kind: 'rateMax', params: { max: '30' } }],
      ['3.125', null],
      ['3.1234', { kind: 'rateDecimals', params: { max: 3 } }],
    ])('"%s" gives %o', (rate, error) => {
      expect(errorOf({ rate }, 'rate')).toEqual(error);
    });
  });

  describe('payments', () => {
    it.each([
      ['0', 'monthly', { kind: 'paymentsMin', params: { min: '1' } }],
      ['1', 'monthly', null],
      ['480', 'monthly', null],
      ['481', 'monthly', { kind: 'paymentsMax', params: { max: '480' } }],
      ['80', 'semiannual', null],
      ['81', 'semiannual', { kind: 'paymentsMax', params: { max: '80' } }],
      ['12.5', 'monthly', { kind: 'paymentsWhole', params: { max: 0 } }],
    ])('"%s" %s gives %o', (payments, frequency, error) => {
      expect(errorOf({ payments, frequency }, 'payments')).toEqual(error);
    });
  });

  it('rejects an unknown frequency, and applies the monthly limit meanwhile', () => {
    expect(errorOf({ frequency: 'weekly' }, 'frequency')).toEqual({ kind: 'frequency' });
    expect(errorOf({ frequency: 'weekly', payments: '480' }, 'payments')).toBeNull();
  });

  it('formats the hint ranges in the UI language, following the frequency', () => {
    expect(fieldRange('amount', 'monthly', 'en')).toEqual({ min: '1,000', max: '10,000,000' });
    expect(fieldRange('amount', 'monthly', 'it')).toEqual({ min: '1000', max: '10.000.000' });
    expect(fieldRange('payments', 'monthly', 'en')).toEqual({ min: '1', max: '480' });
    expect(fieldRange('payments', 'semiannual', 'en')).toEqual({ min: '1', max: '80' });
  });

  it('gives the engine input only when every field is valid', () => {
    expect(toMortgageInput(VALID, 'en')).toEqual({
      amount: 100_000,
      annualRate: 3,
      paymentCount: 240,
      frequency: 'monthly',
    });
    expect(toMortgageInput(EMPTY_MORTGAGE_FORM, 'en')).toBeNull();
    expect(toMortgageInput({ ...VALID, amount: '999' }, 'en')).toBeNull();
    expect(toMortgageInput({ ...VALID, rate: 'x' }, 'en')).toBeNull();
    expect(toMortgageInput({ ...VALID, payments: '481' }, 'en')).toBeNull();
    expect(toMortgageInput({ ...VALID, frequency: 'weekly' }, 'en')).toBeNull();
  });
});

describe('createMortgageForm', () => {
  function create(lang: Lang = 'en') {
    const langSignal = signal<Lang>(lang);
    const mortgageForm = TestBed.runInInjectionContext(() => createMortgageForm(langSignal));
    return { ...mortgageForm, lang: langSignal };
  }

  it('starts empty and monthly, with no error shown and no input', () => {
    const { model, validInput, shownError } = create();
    expect(model()).toEqual(EMPTY_MORTGAGE_FORM);
    expect(validInput()).toBeNull();
    expect(shownError('amount')).toBeNull();
  });

  it('exposes the field errors through Signal Forms, with their parameters', () => {
    const { model, tree } = create();
    model.set({ ...VALID, amount: '999' });
    expect(tree.amount().invalid()).toBe(true);
    expect(tree.amount().errors()[0]).toMatchObject({
      kind: 'amountMin',
      params: { min: '1,000' },
    });
    expect(tree.rate().valid()).toBe(true);
    expect(tree().valid()).toBe(false);
  });

  it('shows an error only once the field is touched or loaded from the URL', () => {
    const { model, tree, loaded, shownError } = create();
    model.set({ ...VALID, amount: '5', rate: 'x' });
    expect(shownError('amount')).toBeNull();
    tree.amount().markAsTouched();
    expect(shownError('amount')).toMatchObject({ kind: 'amountMin' });
    expect(shownError('rate')).toBeNull();
    loaded.set(new Set(['rate']));
    expect(shownError('rate')).toMatchObject({ kind: 'notANumber' });

    model.update((value) => ({ ...value, amount: '5000' }));
    expect(shownError('amount')).toBeNull();
  });

  it('revalidates the payments when the frequency changes', () => {
    const { model, tree, validInput } = create();
    model.set(VALID);
    expect(tree.payments().valid()).toBe(true);
    expect(validInput()).not.toBeNull();

    model.update((value) => ({ ...value, frequency: 'semiannual' }));
    expect(tree.payments().errors()[0]).toMatchObject({
      kind: 'paymentsMax',
      params: { max: '80' },
    });
    expect(validInput()).toBeNull();
  });

  it('revalidates when the language changes', () => {
    const { model, tree, lang, validInput } = create('en');
    model.set({ ...VALID, amount: '250000', rate: '3,5' });
    expect(tree.rate().errors()[0]).toMatchObject({ kind: 'notANumber' });
    lang.set('it');
    expect(tree.rate().valid()).toBe(true);
    expect(validInput()).toMatchObject({ annualRate: 3.5 });
  });

  it('has a null input while any field is invalid', () => {
    const { model, validInput } = create();
    model.set(VALID);
    expect(validInput()).not.toBeNull();
    for (const change of [{ amount: '' }, { rate: '31' }, { payments: '0' }, { frequency: 'x' }]) {
      model.set({ ...VALID, ...change });
      expect(validInput()).toBeNull();
    }
  });
});

describe('mortgage query parameters', () => {
  const reader = (params: Record<string, string>) => (name: string) => params[name] ?? null;

  it('writes Italian input canonically', () => {
    expect(
      toQueryParams(
        { amount: '100.000', rate: '3,5', payments: '240', frequency: 'monthly' },
        'it',
      ),
    ).toEqual({ amount: '100000', rate: '3.5', payments: '240', frequency: 'monthly' });
  });

  it('writes English input canonically, keeping the typed decimals', () => {
    expect(toQueryParams({ ...VALID, amount: ' 250,000.50 ' }, 'en')).toMatchObject({
      amount: '250000.50',
    });
  });

  it('writes malformed text trimmed, as typed, and omits empty fields', () => {
    expect(
      toQueryParams({ amount: ' 12a ', rate: '', payments: '3.5', frequency: 'monthly' }, 'it'),
    ).toEqual({ amount: '12a', payments: '3.5', frequency: 'monthly' });
  });

  it('writes nothing for the empty form, but a non-default frequency alone', () => {
    expect(toQueryParams(EMPTY_MORTGAGE_FORM, 'en')).toEqual({});
    expect(toQueryParams({ ...EMPTY_MORTGAGE_FORM, frequency: 'semiannual' }, 'en')).toEqual({
      frequency: 'semiannual',
    });
  });

  it.each([
    ['en', { amount: '100,000', rate: '3.5', payments: '240' }],
    ['it', { amount: '100.000', rate: '3,5', payments: '240' }],
  ] as const)('formats canonical numbers in %s', (lang, expected) => {
    const { model, loaded } = fromQueryParams(
      reader({ amount: '100000', rate: '3.5', payments: '240', frequency: 'semiannual' }),
      lang,
    );
    expect(model).toEqual({ ...expected, frequency: 'semiannual' });
    expect([...loaded]).toEqual(['amount', 'rate', 'payments', 'frequency']);
  });

  it('keeps the decimals written in the URL', () => {
    const { model } = fromQueryParams(reader({ amount: '1000.50', rate: '3.1234' }), 'it');
    expect(model.amount).toBe('1000,50');
    expect(model.rate).toBe('3,1234');
  });

  it('shows anything else as is and marks it loaded', () => {
    const { model, loaded } = fromQueryParams(
      reader({ amount: 'abc', rate: '1,5', frequency: 'weekly' }),
      'en',
    );
    expect(model).toEqual({ amount: 'abc', rate: '1,5', payments: '', frequency: 'weekly' });
    expect([...loaded]).toEqual(['amount', 'rate', 'frequency']);
  });

  it('gives the empty form, monthly, without parameters', () => {
    const { model, loaded } = fromQueryParams(reader({}), 'en');
    expect(model).toEqual(EMPTY_MORTGAGE_FORM);
    expect(loaded.size).toBe(0);
  });

  it('round-trips the URL it reads', () => {
    const url = { amount: '100000', rate: '3', payments: '240', frequency: 'monthly' };
    for (const lang of ['en', 'it'] as const) {
      const { model } = fromQueryParams(reader(url), lang);
      expect(toQueryParams(model, lang)).toEqual(url);
    }
  });

  it('compares the current parameters with the ones to write', () => {
    const current = reader({ amount: '1000', frequency: 'monthly', other: 'x' });
    expect(sameQueryParams(current, { amount: '1000', frequency: 'monthly' })).toBe(true);
    expect(sameQueryParams(current, { amount: '1000' })).toBe(false);
    expect(sameQueryParams(current, { amount: '1000', rate: '3', frequency: 'monthly' })).toBe(
      false,
    );
  });
});
