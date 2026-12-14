/** How often a payment is due. */
export type Frequency = 'monthly' | 'semiannual';

export const FREQUENCIES: readonly Frequency[] = ['monthly', 'semiannual'];

/** Payments per year of each frequency. */
export const PAYMENTS_PER_YEAR: Readonly<Record<Frequency, number>> = {
  monthly: 12,
  semiannual: 2,
};

/** Accepted input ranges, shared with the form validation. */
export const MORTGAGE_LIMITS = {
  amount: { min: 1_000, max: 10_000_000, decimals: 2 },
  rate: { min: 0, max: 30, decimals: 3 },
  payments: { min: 1, max: { monthly: 480, semiannual: 80 } satisfies Record<Frequency, number> },
} as const;

export interface MortgageInput {
  /** Loan amount in EUR. */
  readonly amount: number;
  /** Nominal annual rate (TAN) in percent, e.g. `3` for 3 %. */
  readonly annualRate: number;
  /** Number of payments. */
  readonly paymentCount: number;
  readonly frequency: Frequency;
}

/** One payment of the amortization schedule; amounts in EUR, rounded to the cent. */
export interface ScheduleRow {
  /** Payment number, from 1. */
  readonly index: number;
  readonly payment: number;
  readonly principal: number;
  readonly interest: number;
  /** Remaining balance after this payment. */
  readonly balance: number;
}

export interface MortgageResult {
  /** Constant payment of every row except possibly the last. */
  readonly payment: number;
  readonly totalInterest: number;
  /** Sum of all payments (montante). */
  readonly totalRepaid: number;
  readonly schedule: readonly ScheduleRow[];
}

/**
 * French amortization (constant payment) with the proportional periodic rate.
 *
 * Pure: computes in integer cents, rounds the payment and each row's interest
 * half away from zero, and lets the last row settle the remaining balance so it
 * ends at exactly 0. Throws a `RangeError` on non-finite or out-of-range input;
 * validation itself belongs to the caller.
 */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  assertValid(input);
  const { amount, annualRate, paymentCount: n, frequency } = input;

  const principalCents = Math.round(amount * 100);
  const i = annualRate / 100 / PAYMENTS_PER_YEAR[frequency];
  const paymentCents =
    i === 0
      ? Math.round(principalCents / n)
      : Math.round((principalCents * i) / (1 - (1 + i) ** -n));

  const schedule: ScheduleRow[] = [];
  let balance = principalCents;
  let totalInterest = 0;
  let totalRepaid = 0;
  for (let index = 1; index <= n; index++) {
    const interest = Math.round(balance * i);
    const principal = index === n ? balance : paymentCents - interest;
    const payment = principal + interest;
    balance -= principal;
    totalInterest += interest;
    totalRepaid += payment;
    schedule.push({
      index,
      payment: toEuros(payment),
      principal: toEuros(principal),
      interest: toEuros(interest),
      balance: toEuros(balance),
    });
  }

  return {
    payment: toEuros(paymentCents),
    totalInterest: toEuros(totalInterest),
    totalRepaid: toEuros(totalRepaid),
    schedule,
  };
}

function toEuros(cents: number): number {
  return cents / 100;
}

function assertValid({ amount, annualRate, paymentCount, frequency }: MortgageInput): void {
  const { amount: a, rate: r, payments: p } = MORTGAGE_LIMITS;
  if (!Object.hasOwn(PAYMENTS_PER_YEAR, frequency)) {
    throw new RangeError(`Unknown frequency: ${String(frequency)}`);
  }
  if (!Number.isFinite(amount) || amount < a.min || amount > a.max) {
    throw new RangeError(`Amount out of range: ${amount}`);
  }
  if (!Number.isFinite(annualRate) || annualRate < r.min || annualRate > r.max) {
    throw new RangeError(`Rate out of range: ${annualRate}`);
  }
  if (!Number.isInteger(paymentCount) || paymentCount < p.min || paymentCount > p.max[frequency]) {
    throw new RangeError(`Payment count out of range: ${paymentCount}`);
  }
}
