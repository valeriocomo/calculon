import { calculateMortgage, type MortgageInput } from './mortgage-engine';

const MONTHLY: MortgageInput = {
  amount: 100_000,
  annualRate: 3,
  paymentCount: 240,
  frequency: 'monthly',
};
const SEMIANNUAL: MortgageInput = {
  amount: 100_000,
  annualRate: 3,
  paymentCount: 40,
  frequency: 'semiannual',
};

/** Integer cents, so sums can be compared exactly. */
const cents = (euros: number) => Math.round(euros * 100);
const sumCents = (values: readonly number[]) => values.reduce((sum, v) => sum + cents(v), 0);

describe('calculateMortgage', () => {
  it('returns the payment, the totals and one row per payment', () => {
    const result = calculateMortgage(MONTHLY);
    expect(typeof result.payment).toBe('number');
    expect(typeof result.totalInterest).toBe('number');
    expect(typeof result.totalRepaid).toBe('number');
    expect(result.schedule).toHaveLength(240);
    expect(result.schedule.map((row) => row.index)).toEqual(
      Array.from({ length: 240 }, (_, i) => i + 1),
    );
  });

  it('matches the monthly reference values', () => {
    const result = calculateMortgage(MONTHLY);
    expect(result.payment).toBe(554.6);
    expect(result.totalInterest).toBe(33_103.24);
    expect(result.totalRepaid).toBe(133_103.24);
    expect(result.schedule[0]).toEqual({
      index: 1,
      payment: 554.6,
      principal: 304.6,
      interest: 250,
      balance: 99_695.4,
    });
    expect(result.schedule[239]).toEqual({
      index: 240,
      payment: 553.84,
      principal: 552.46,
      interest: 1.38,
      balance: 0,
    });
  });

  it('matches the semiannual reference values', () => {
    const result = calculateMortgage(SEMIANNUAL);
    expect(result.payment).toBe(3_342.71);
    expect(result.totalInterest).toBe(33_708.38);
    expect(result.totalRepaid).toBe(133_708.38);
    expect(result.schedule).toHaveLength(40);
    expect(result.schedule[0].interest).toBe(1_500);
    expect(result.schedule[39]).toEqual({
      index: 40,
      payment: 3_342.69,
      principal: 3_293.29,
      interest: 49.4,
      balance: 0,
    });
  });

  it('settles a single payment', () => {
    const result = calculateMortgage({
      amount: 1_000,
      annualRate: 30,
      paymentCount: 1,
      frequency: 'monthly',
    });
    expect(result.schedule).toEqual([
      { index: 1, payment: 1_025, principal: 1_000, interest: 25, balance: 0 },
    ]);
    expect(result.payment).toBe(1_025);
  });

  it('splits the amount into equal payments at zero rate', () => {
    const result = calculateMortgage({
      amount: 1_000,
      annualRate: 0,
      paymentCount: 3,
      frequency: 'monthly',
    });
    expect(result.payment).toBe(333.33);
    expect(result.totalInterest).toBe(0);
    expect(result.totalRepaid).toBe(1_000);
    expect(result.schedule.map((row) => row.payment)).toEqual([333.33, 333.33, 333.34]);
    expect(result.schedule.every((row) => row.interest === 0)).toBe(true);
  });

  it('is cent-exact at the largest input', () => {
    const result = calculateMortgage({
      amount: 10_000_000,
      annualRate: 30,
      paymentCount: 480,
      frequency: 'monthly',
    });
    expect(result.payment).toBe(250_001.78);
    expect(result.totalInterest).toBe(110_004_302.44);
    expect(result.schedule.at(-1)?.balance).toBe(0);
  });

  it('returns deeply equal results for the same input', () => {
    const first = calculateMortgage(MONTHLY);
    calculateMortgage(SEMIANNUAL);
    expect(calculateMortgage(MONTHLY)).toEqual(first);
  });

  describe.each<MortgageInput>([
    MONTHLY,
    SEMIANNUAL,
    { amount: 1_000, annualRate: 0, paymentCount: 7, frequency: 'monthly' },
    { amount: 1_000, annualRate: 30, paymentCount: 1, frequency: 'semiannual' },
    { amount: 1_234.56, annualRate: 0.001, paymentCount: 13, frequency: 'monthly' },
    { amount: 250_000, annualRate: 3.5, paymentCount: 360, frequency: 'monthly' },
    { amount: 333_333.33, annualRate: 7.125, paymentCount: 77, frequency: 'semiannual' },
    { amount: 9_999_999.99, annualRate: 29.999, paymentCount: 480, frequency: 'monthly' },
    { amount: 10_000_000, annualRate: 0, paymentCount: 80, frequency: 'semiannual' },
  ])('properties for $amount at $annualRate% in $paymentCount $frequency payments', (input) => {
    const result = calculateMortgage(input);

    it('has rows whose parts add up to the payment', () => {
      for (const row of result.schedule) {
        expect(cents(row.principal) + cents(row.interest)).toBe(cents(row.payment));
      }
    });

    it('repays exactly the amount and ends at a zero balance', () => {
      expect(sumCents(result.schedule.map((row) => row.principal))).toBe(cents(input.amount));
      expect(result.schedule.at(-1)?.balance).toBe(0);
    });

    it('has the constant payment on every row but the last', () => {
      for (const row of result.schedule.slice(0, -1)) {
        expect(row.payment).toBe(result.payment);
      }
    });

    it('has totals that match the schedule', () => {
      const interest = sumCents(result.schedule.map((row) => row.interest));
      const repaid = sumCents(result.schedule.map((row) => row.payment));
      expect(cents(result.totalInterest)).toBe(interest);
      expect(cents(result.totalRepaid)).toBe(repaid);
      expect(cents(result.totalRepaid)).toBe(cents(input.amount) + interest);
    });
  });

  it.each<[string, Partial<MortgageInput>]>([
    ['a non-finite amount', { amount: Number.NaN }],
    ['an amount below the minimum', { amount: 999.99 }],
    ['an amount above the maximum', { amount: 10_000_000.01 }],
    ['an infinite rate', { annualRate: Number.POSITIVE_INFINITY }],
    ['a negative rate', { annualRate: -1 }],
    ['a rate above the maximum', { annualRate: 30.001 }],
    ['zero payments', { paymentCount: 0 }],
    ['a fractional payment count', { paymentCount: 12.5 }],
    ['too many monthly payments', { paymentCount: 481 }],
    ['too many semiannual payments', { paymentCount: 81, frequency: 'semiannual' }],
    ['an unknown frequency', { frequency: 'weekly' as MortgageInput['frequency'] }],
  ])('throws a RangeError on %s', (_name, change) => {
    expect(() => calculateMortgage({ ...MONTHLY, ...change })).toThrow(RangeError);
  });
});
