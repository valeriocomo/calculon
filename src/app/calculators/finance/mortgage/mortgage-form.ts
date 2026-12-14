import { computed, signal, type Signal, type WritableSignal } from '@angular/core';
import { form, validate, type FieldTree, type ValidationError } from '@angular/forms/signals';
import type { en } from '../../../i18n/dictionaries/en';
import type { TranslationKey, TranslationParams } from '../../../i18n/keys';
import type { Lang } from '../../../i18n/languages';
import { formatDecimal, parseLocaleNumber } from '../../../shared/numbers/locale-number';
import {
  FREQUENCIES,
  MORTGAGE_LIMITS,
  type Frequency,
  type MortgageInput,
} from './mortgage-engine';

/**
 * What the user typed. Numbers stay text so that the field shows exactly what
 * was typed, and `frequency` may hold an unknown value loaded from the URL.
 */
export interface MortgageFormModel {
  readonly amount: string;
  readonly rate: string;
  readonly payments: string;
  readonly frequency: string;
}

export type MortgageField = keyof MortgageFormModel;

export const EMPTY_MORTGAGE_FORM: MortgageFormModel = {
  amount: '',
  rate: '',
  payments: '',
  frequency: 'monthly',
};

export type MortgageErrorKind = keyof typeof en.mortgage.errors;

/** A validation error of the mortgage form, translated by `mortgage.errors.<kind>`. */
export interface MortgageError extends ValidationError {
  readonly kind: MortgageErrorKind;
  readonly params?: TranslationParams;
}

export function errorKey(error: ValidationError): TranslationKey {
  return `mortgage.errors.${error.kind as MortgageErrorKind}`;
}

export function isFrequency(value: string): value is Frequency {
  return (FREQUENCIES as readonly string[]).includes(value);
}

/** The frequency the payments limit and the radios follow: monthly when unknown. */
export function effectiveFrequency(value: string): Frequency {
  return isFrequency(value) ? value : 'monthly';
}

/** Accepted range of each numeric field, as shown in the hints. */
export function fieldRange(
  field: Exclude<MortgageField, 'frequency'>,
  frequency: string,
  lang: Lang,
): TranslationParams {
  const { min, max } = numberRule(field, frequency);
  return { min: formatDecimal(min, lang), max: formatDecimal(max, lang) };
}

interface NumberRule {
  readonly min: number;
  readonly max: number;
  /** Most decimals allowed; 0 for whole numbers. */
  readonly decimals: number;
  readonly errors: {
    readonly min: MortgageErrorKind;
    readonly max: MortgageErrorKind;
    readonly decimals: MortgageErrorKind;
  };
  /** A well-formed value shown in the not-a-number error. */
  readonly example: { readonly value: number; readonly decimals: number };
}

function numberRule(field: Exclude<MortgageField, 'frequency'>, frequency: string): NumberRule {
  const { amount, rate, payments } = MORTGAGE_LIMITS;
  switch (field) {
    case 'amount':
      return {
        ...amount,
        errors: { min: 'amountMin', max: 'amountMax', decimals: 'amountDecimals' },
        example: { value: 150_000.5, decimals: 2 },
      };
    case 'rate':
      return {
        ...rate,
        errors: { min: 'rateMin', max: 'rateMax', decimals: 'rateDecimals' },
        example: { value: 3.5, decimals: 1 },
      };
    case 'payments':
      return {
        min: payments.min,
        max: payments.max[effectiveFrequency(frequency)],
        decimals: 0,
        errors: { min: 'paymentsMin', max: 'paymentsMax', decimals: 'paymentsWhole' },
        example: { value: 240, decimals: 0 },
      };
  }
}

/** The value of a numeric field, or the first rule it breaks. */
function checkNumber(
  text: string,
  rule: NumberRule,
  lang: Lang,
): { ok: true; value: number } | { ok: false; error: MortgageError } {
  if (text.trim() === '') {
    return { ok: false, error: { kind: 'required' } };
  }
  const parsed = parseLocaleNumber(text, lang);
  if (!parsed.ok) {
    const { value, decimals } = rule.example;
    return {
      ok: false,
      error: { kind: 'notANumber', params: { example: formatDecimal(value, lang, decimals) } },
    };
  }
  const { value } = parsed;
  if (value < rule.min) {
    return {
      ok: false,
      error: { kind: rule.errors.min, params: { min: formatDecimal(rule.min, lang) } },
    };
  }
  if (value > rule.max) {
    return {
      ok: false,
      error: { kind: rule.errors.max, params: { max: formatDecimal(rule.max, lang) } },
    };
  }
  const tooManyDecimals =
    rule.decimals === 0 ? !Number.isInteger(value) : parsed.decimals > rule.decimals;
  if (tooManyDecimals) {
    return { ok: false, error: { kind: rule.errors.decimals, params: { max: rule.decimals } } };
  }
  return { ok: true, value };
}

/** The first error of `field`, or `null` when it is valid. Pure. */
export function fieldError(
  model: MortgageFormModel,
  field: MortgageField,
  lang: Lang,
): MortgageError | null {
  if (field === 'frequency') {
    return isFrequency(model.frequency) ? null : { kind: 'frequency' };
  }
  const result = checkNumber(model[field], numberRule(field, model.frequency), lang);
  return result.ok ? null : result.error;
}

/** The engine input when every field is valid, otherwise `null`. Pure. */
export function toMortgageInput(model: MortgageFormModel, lang: Lang): MortgageInput | null {
  const amount = checkNumber(model.amount, numberRule('amount', model.frequency), lang);
  const rate = checkNumber(model.rate, numberRule('rate', model.frequency), lang);
  const payments = checkNumber(model.payments, numberRule('payments', model.frequency), lang);
  if (!amount.ok || !rate.ok || !payments.ok || !isFrequency(model.frequency)) {
    return null;
  }
  return {
    amount: amount.value,
    annualRate: rate.value,
    paymentCount: payments.value,
    frequency: model.frequency,
  };
}

/** Form state of the mortgage calculator. */
export interface MortgageForm {
  readonly model: WritableSignal<MortgageFormModel>;
  readonly tree: FieldTree<MortgageFormModel>;
  /** Fields whose value came from the URL: their errors show without a blur. */
  readonly loaded: WritableSignal<ReadonlySet<MortgageField>>;
  /** The engine input when every field is valid, otherwise `null`. */
  readonly validInput: Signal<MortgageInput | null>;
  /** The error to show for `field`: only once it was left or loaded from the URL. */
  shownError(field: MortgageField): MortgageError | null;
}

/**
 * Signal Forms over the text model, validated in the current language.
 * Call in an injection context.
 */
export function createMortgageForm(lang: Signal<Lang>): MortgageForm {
  const model = signal<MortgageFormModel>(EMPTY_MORTGAGE_FORM);
  const loaded = signal<ReadonlySet<MortgageField>>(new Set());
  const tree = form(model, (path) => {
    for (const field of ['amount', 'rate', 'payments', 'frequency'] as const) {
      validate(path[field], ({ valueOf }) =>
        fieldError(
          {
            amount: valueOf(path.amount),
            rate: valueOf(path.rate),
            payments: valueOf(path.payments),
            frequency: valueOf(path.frequency),
          },
          field,
          lang(),
        ),
      );
    }
  });
  const validInput = computed(() => toMortgageInput(model(), lang()));

  return {
    model,
    tree,
    loaded,
    validInput,
    shownError(field) {
      const state = tree[field]();
      if (!state.touched() && !loaded().has(field)) {
        return null;
      }
      return (state.errors()[0] as MortgageError | undefined) ?? null;
    },
  };
}

/** The query parameters of the calculator, in URL order. */
export const MORTGAGE_PARAMS = ['amount', 'rate', 'payments', 'frequency'] as const;

export type MortgageQueryParams = Partial<Record<MortgageField, string>>;

/** A number as written in the URL: `.` as decimal separator, no grouping. */
const CANONICAL_NUMBER = /^-?(\d+)(?:\.(\d+))?$/;

/** Digits beyond which a number can't be shown back exactly. */
const MAX_EXACT_DIGITS = 15;

/**
 * The query string for `model`: valid numbers written canonically, anything
 * else trimmed as typed, empty fields omitted. The empty form gives no
 * parameters at all, so the default frequency alone isn't written.
 */
export function toQueryParams(model: MortgageFormModel, lang: Lang): MortgageQueryParams {
  const params: Record<string, string> = {};
  for (const field of ['amount', 'rate', 'payments'] as const) {
    const text = model[field].trim();
    if (text !== '') {
      const parsed = parseLocaleNumber(text, lang);
      params[field] = parsed.ok ? parsed.canonical : text;
    }
  }
  const frequency = model.frequency.trim();
  if (frequency !== '' && (Object.keys(params).length > 0 || frequency !== 'monthly')) {
    params['frequency'] = frequency;
  }
  return params;
}

/**
 * The form for the query parameters `get` reads, with canonical numbers
 * written in the format of `lang` and anything else as is, plus the fields
 * that got a value (their errors show at once). No frequency means monthly.
 */
export function fromQueryParams(
  get: (name: MortgageField) => string | null,
  lang: Lang,
): { model: MortgageFormModel; loaded: ReadonlySet<MortgageField> } {
  const loaded = new Set<MortgageField>();
  const text = (field: MortgageField) => {
    const value = get(field) ?? '';
    if (value !== '') {
      loaded.add(field);
    }
    return value;
  };
  const number = (field: Exclude<MortgageField, 'frequency'>) => {
    const value = text(field);
    const match = CANONICAL_NUMBER.exec(value);
    if (!match || match[1].length + (match[2]?.length ?? 0) > MAX_EXACT_DIGITS) {
      return value;
    }
    return formatDecimal(Number(value), lang, match[2]?.length ?? 0);
  };
  const model = {
    amount: number('amount'),
    rate: number('rate'),
    payments: number('payments'),
    frequency: text('frequency') || 'monthly',
  };
  return { model, loaded };
}

/** Whether the query parameters `get` reads already match `params`. */
export function sameQueryParams(
  get: (name: MortgageField) => string | null,
  params: MortgageQueryParams,
): boolean {
  return MORTGAGE_PARAMS.every((name) => (get(name) ?? undefined) === params[name]);
}
